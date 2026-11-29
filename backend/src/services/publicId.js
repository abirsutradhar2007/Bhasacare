import { randomInt } from "node:crypto";
import { db } from "../config/firebase.js";

const MAX_PUBLIC_ID_ATTEMPTS = 40;
const roleCodes = {
  patient: "P",
  doctor: "D",
};

class PublicIdTakenError extends Error {}

function roleCode(role) {
  const code = Object.prototype.hasOwnProperty.call(roleCodes, role)
    ? roleCodes[role]
    : null;
  if (!code) {
    throw new Error("Cannot assign a public ID to an unsupported user role");
  }
  return code;
}

function generatePublicId(role) {
  return `BHC-${roleCode(role)}-${randomInt(10000, 100000)}`;
}

export function isPublicIdForRole(publicId, role) {
  const code = Object.prototype.hasOwnProperty.call(roleCodes, role)
    ? roleCodes[role]
    : null;
  return Boolean(
    code &&
    typeof publicId === "string" &&
    new RegExp(`^BHC-${code}-\\d{5}$`).test(publicId),
  );
}

async function reservePublicId(transaction, uid, role, publicId, retryOnConflict) {
  if (!isPublicIdForRole(publicId, role)) {
    throw new Error("An existing user has an invalid public ID");
  }

  const reservationRef = db.collection("publicIds").doc(publicId);
  const reservationSnapshot = await transaction.get(reservationRef);
  const matchingUsers = await transaction.get(
    db.collection("users").where("publicId", "==", publicId).limit(2),
  );
  const anotherUserHasId = matchingUsers.docs.some((document) => document.id !== uid);
  const reservation = reservationSnapshot.data();
  const anotherUserReservedId =
    reservationSnapshot.exists &&
    (reservation.uid !== uid || reservation.role !== role);

  if (anotherUserHasId || anotherUserReservedId) {
    if (retryOnConflict) {
      throw new PublicIdTakenError();
    }
    throw new Error("An existing public ID is assigned to another user");
  }

  if (!reservationSnapshot.exists) {
    transaction.create(reservationRef, { uid, role });
  }
}

export async function ensureUserPublicId(uid) {
  if (typeof uid !== "string" || !uid) {
    throw new Error("A Firebase UID is required to assign a public ID");
  }

  const userRef = db.collection("users").doc(uid);

  for (let attempt = 0; attempt < MAX_PUBLIC_ID_ATTEMPTS; attempt += 1) {
    const initialSnapshot = await userRef.get();
    if (!initialSnapshot.exists) {
      throw new Error("Cannot assign a public ID to a missing user profile");
    }

    const initialProfile = initialSnapshot.data();
    const role = initialProfile.role;
    roleCode(role);
    const initialPublicId = initialProfile.publicId;

    if (
      initialPublicId !== undefined &&
      initialPublicId !== null &&
      initialPublicId !== "" &&
      typeof initialPublicId !== "string"
    ) {
      throw new Error("An existing user has an invalid public ID");
    }

    const candidate = typeof initialPublicId === "string" && initialPublicId
      ? initialPublicId
      : generatePublicId(role);

    try {
      return await db.runTransaction(async (transaction) => {
        const userSnapshot = await transaction.get(userRef);
        if (!userSnapshot.exists) {
          throw new Error("Cannot assign a public ID to a missing user profile");
        }

        const profile = userSnapshot.data();
        if (profile.role !== role) {
          throw new Error("A user's role changed while assigning a public ID");
        }

        const existingPublicId =
          typeof profile.publicId === "string" && profile.publicId
            ? profile.publicId
            : null;
        const publicId = existingPublicId || candidate;

        await reservePublicId(
          transaction,
          uid,
          role,
          publicId,
          !existingPublicId,
        );

        if (!existingPublicId) {
          transaction.update(userRef, { publicId });
        }

        return { ...profile, publicId };
      });
    } catch (error) {
      if (error instanceof PublicIdTakenError) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Could not allocate a unique public ID after multiple attempts");
}

export async function createUserProfile(uid, profile) {
  const userRef = db.collection("users").doc(uid);
  const role = profile.role;
  roleCode(role);

  for (let attempt = 0; attempt < MAX_PUBLIC_ID_ATTEMPTS; attempt += 1) {
    const publicId = generatePublicId(role);

    try {
      const createdProfile = await db.runTransaction(async (transaction) => {
        const userSnapshot = await transaction.get(userRef);
        if (userSnapshot.exists) {
          return null;
        }

        await reservePublicId(transaction, uid, role, publicId, true);
        const userProfile = { ...profile, publicId };
        transaction.create(userRef, userProfile);
        return userProfile;
      });

      if (createdProfile) {
        return { created: true, profile: createdProfile };
      }

      return {
        created: false,
        profile: await ensureUserPublicId(uid),
      };
    } catch (error) {
      if (error instanceof PublicIdTakenError) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Could not allocate a unique public ID after multiple attempts");
}
