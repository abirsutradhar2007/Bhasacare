import { db } from "../config/firebase.js";
import { createUserProfile, ensureUserPublicId } from "../services/publicId.js";

const userRoles = new Set(["patient", "doctor"]);

function getAuthenticatedUid(req, res) {
  const uid = req.user?.uid;

  if (!uid) {
    res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
    return null;
  }

  return uid;
}

export async function createProfile(req, res, next) {
  const uid = getAuthenticatedUid(req, res);
  if (!uid) return;

  const body = req.body;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const role = body?.role;
  const preferredLanguage =
    typeof body?.preferredLanguage === "string"
      ? body.preferredLanguage.trim()
      : "";

  if (!name || !userRoles.has(role) || !preferredLanguage) {
    return res.status(400).json({
      success: false,
      message: "Name, a valid role, and preferred language are required",
    });
  }

  const profile = { name, role, preferredLanguage };
  if (role === "doctor") {
    profile.approved = false;
  }

  try {
    const result = await createUserProfile(uid, profile);
    if (!result.created) {
      return res.status(409).json({
        success: false,
        message: "A user profile already exists",
      });
    }

    return res.status(201).json({
      success: true,
      user: { uid, ...result.profile },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyProfile(req, res, next) {
  const uid = getAuthenticatedUid(req, res);
  if (!uid) return;

  try {
    const profileSnapshot = await db.collection("users").doc(uid).get();

    if (!profileSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    const profile = await ensureUserPublicId(uid);

    return res.json({
      success: true,
      user: { ...profile, uid },
    });
  } catch (error) {
    return next(error);
  }
}
