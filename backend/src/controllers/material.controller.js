import { unlink } from "node:fs/promises";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../config/firebase.js";
import { validateMaterial } from "../schema/material.js";
import { transcribeAudio } from "../services/transcribe.js";
import { translateToEnglish } from "../services/translation.js";
import { generateSummary } from "../services/summary.js";

export async function generatePatientMaterial(req, res, next) {
  const patientId = req.user?.uid;
  const { doctorId, originalLanguage } = req.body ?? {};

  if (!patientId) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "An audio file is required",
    });
  }

  let result;
  let processingError;

  try {
    if (typeof doctorId !== "string" || !doctorId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Doctor ID is required",
      });
    }

    if (typeof originalLanguage !== "string" || !originalLanguage.trim()) {
      return res.status(400).json({
        success: false,
        message: "Original language is required",
      });
    }

    const doctorSnapshot = await db.collection("users").doc(doctorId.trim()).get();

    if (!doctorSnapshot.exists || doctorSnapshot.data()?.role !== "doctor") {
      return res.status(404).json({
        success: false,
        message: "Registered doctor not found",
      });
    }

    const transcription = await transcribeAudio(
      req.file.path,
      originalLanguage.trim(),
    );
    const translation = await translateToEnglish(transcription.originalTranscript);
    const summary = await generateSummary(translation.englishTranscript);

    const material = {
      patientId,
      doctorId: doctorId.trim(),
      originalLanguage: originalLanguage.trim(),
      originalTranscript: transcription.originalTranscript,
      englishTranscript: translation.englishTranscript,
      summary,
    };

    validateMaterial(material);

    const timestamp = FieldValue.serverTimestamp();
    const materialDocument = {
      ...material,
      report: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const materialRef = await db.collection("materials").add(materialDocument);

    result = {
      materialId: materialRef.id,
      originalLanguage: material.originalLanguage,
      originalTranscript: material.originalTranscript,
      englishTranscript: material.englishTranscript,
      summary: material.summary,
    };
  } catch (error) {
    processingError = error;
  } finally {
    try {
      await unlink(req.file.path);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Failed to delete uploaded audio:", error);
        processingError = processingError ?? error;
      }
    }
  }

  if (processingError) {
    return next(processingError);
  }

  return res.status(201).json({
    success: true,
    message: "Material generated successfully",
    data: result,
  });
}

export async function getPatientMaterials(req, res, next) {
  try {
    const snapshot = await db
      .collection("materials")
      .where("patientId", "==", req.user.uid)
      .orderBy("createdAt", "desc")
      .get();

    const materials = snapshot.docs.map((document) => ({
      ...document.data(),
      materialId: document.id,
    }));

    return res.status(200).json({
      success: true,
      data: materials,
    });
  } catch (error) {
    return next(error);
  }
}

async function findPatientMaterial(materialId, patientId) {
  if (typeof materialId !== "string" || !materialId || materialId.includes("/")) {
    return null;
  }

  const snapshot = await db.collection("materials").doc(materialId).get();

  if (!snapshot.exists || snapshot.data()?.patientId !== patientId) {
    return null;
  }

  return {
    ...snapshot.data(),
    materialId: snapshot.id,
  };
}

export async function getPatientMaterial(req, res, next) {
  try {
    const material = await findPatientMaterial(
      req.params.materialId,
      req.user.uid,
    );

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Material not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: material,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPatientMaterialReport(req, res, next) {
  try {
    const material = await findPatientMaterial(
      req.params.materialId,
      req.user.uid,
    );

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Material not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        materialId: material.materialId,
        report: material.report ?? null,
      },
    });
  } catch (error) {
    return next(error);
  }
}
