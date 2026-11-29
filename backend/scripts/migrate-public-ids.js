import { FieldPath } from "firebase-admin/firestore";
import { db } from "../src/config/firebase.js";
import { ensureUserPublicId } from "../src/services/publicId.js";

const PAGE_SIZE = 200;

async function forEachDocument(collectionName, callback) {
  const collection = db.collection(collectionName);
  let cursor = null;

  while (true) {
    let query = collection.orderBy(FieldPath.documentId()).limit(PAGE_SIZE);
    if (cursor) {
      query = query.startAfter(cursor);
    }

    const page = await query.get();
    if (page.empty) {
      return;
    }

    for (const document of page.docs) {
      await callback(document);
    }
    cursor = page.docs[page.docs.length - 1];
  }
}

async function migrateUsers() {
  let assigned = 0;
  await forEachDocument("users", async (document) => {
    const hadPublicId = Boolean(document.data().publicId);
    await ensureUserPublicId(document.id);
    if (!hadPublicId) {
      assigned += 1;
    }
  });
  return assigned;
}

async function migrateMaterials() {
  const counts = { updated: 0, unchanged: 0, conflicts: 0 };

  await forEachDocument("materials", async (document) => {
    const material = document.data();
    if (
      typeof material.patientId !== "string" ||
      !material.patientId ||
      typeof material.doctorId !== "string" ||
      !material.doctorId
    ) {
      counts.conflicts += 1;
      return;
    }

    const [patientSnapshot, doctorSnapshot] = await Promise.all([
      db.collection("users").doc(material.patientId).get(),
      db.collection("users").doc(material.doctorId).get(),
    ]);

    if (!patientSnapshot.exists || !doctorSnapshot.exists) {
      counts.conflicts += 1;
      return;
    }

    const patient = patientSnapshot.data();
    const doctor = doctorSnapshot.data();
    if (
      patient.role !== "patient" ||
      doctor.role !== "doctor" ||
      !patient.publicId ||
      !doctor.publicId
    ) {
      counts.conflicts += 1;
      return;
    }

    const result = await db.runTransaction(async (transaction) => {
      const currentSnapshot = await transaction.get(document.ref);
      if (!currentSnapshot.exists) {
        return "conflicts";
      }

      const current = currentSnapshot.data();
      const updates = {};

      if (!current.patientPublicId) {
        updates.patientPublicId = patient.publicId;
      } else if (current.patientPublicId !== patient.publicId) {
        return "conflicts";
      }

      if (!current.doctorPublicId) {
        updates.doctorPublicId = doctor.publicId;
      } else if (current.doctorPublicId !== doctor.publicId) {
        return "conflicts";
      }

      if (Object.keys(updates).length === 0) {
        return "unchanged";
      }

      transaction.update(document.ref, updates);
      return "updated";
    });

    counts[result] += 1;
  });

  return counts;
}

try {
  const usersAssigned = await migrateUsers();
  const materials = await migrateMaterials();

  console.log(`User public IDs assigned: ${usersAssigned}`);
  console.log(`Materials updated: ${materials.updated}`);
  console.log(`Materials unchanged: ${materials.unchanged}`);
  console.log(`Materials needing manual review: ${materials.conflicts}`);
  if (materials.conflicts > 0) {
    process.exitCode = 1;
  }
} catch (error) {
  console.error(
    "Public ID migration failed:",
    error?.code ?? error?.name ?? "unknown error",
  );
  process.exitCode = 1;
} finally {
  await db.terminate();
}
