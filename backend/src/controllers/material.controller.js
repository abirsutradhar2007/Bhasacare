import { unlink } from "node:fs/promises";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../config/firebase.js";
import { validateMaterial } from "../schema/material.js";
import { ensureUserPublicId, isPublicIdForRole } from "../services/publicId.js";
import { transcribeAudio } from "../services/transcribe.js";
import { translateToEnglish } from "../services/translation.js";
import { generateSummary } from "../services/summary.js";
import { getServiceStatus } from "../config/serviceStatus.js";
import { serviceNotConfigured } from "../config/appError.js";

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
    const status = getServiceStatus();
    if (!status.groq.configured) {
      throw serviceNotConfigured(
        "groq",
        "Groq Whisper API key is not set. Audio transcription is currently unavailable.",
      );
    }
    if (!status.deepl.configured) {
      throw serviceNotConfigured(
        "deepl",
        "DeepL API key is not set. Translation is currently unavailable.",
      );
    }
    if (!status.gemini.configured) {
      throw serviceNotConfigured(
        "gemini",
        "Gemini API key is not set. AI summary generation is currently unavailable.",
      );
    }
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

    const doctorPublicId = doctorId.trim().toUpperCase();
    if (!isPublicIdForRole(doctorPublicId, "doctor")) {
      return res.status(400).json({
        success: false,
        message: "Doctor ID must use the format BHC-D-XXXXX",
      });
    }

    const doctorMatches = await db
      .collection("users")
      .where("publicId", "==", doctorPublicId)
      .limit(2)
      .get();

    if (doctorMatches.empty) {
      return res.status(404).json({
        success: false,
        message: "Registered doctor not found",
      });
    }

    if (doctorMatches.size > 1) {
      throw new Error("Duplicate doctor public IDs were found");
    }

    const doctorDocument = doctorMatches.docs[0];
    const doctorProfile = doctorDocument.data();
    if (doctorProfile.role !== "doctor") {
      return res.status(404).json({
        success: false,
        message: "Registered doctor not found",
      });
    }
    if (doctorProfile.approved !== true) {
      return res.status(403).json({
        success: false,
        message: "Doctor profile is not approved",
      });
    }

    const patientProfile = req.userProfile?.publicId
      ? req.userProfile
      : await ensureUserPublicId(patientId);

    const transcription = await transcribeAudio(
      req.file.path,
      originalLanguage.trim(),
    );
    const translation = await translateToEnglish(transcription.originalTranscript);
    const summary = await generateSummary(translation.englishTranscript);

    const material = {
      patientId,
      doctorId: doctorDocument.id,
      patientPublicId: patientProfile.publicId,
      doctorPublicId: doctorProfile.publicId,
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
      patientPublicId: material.patientPublicId,
      doctorPublicId: material.doctorPublicId,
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

    const materials = snapshot.docs.map((document) => {
      const material = document.data();
      return {
        ...material,
        patientPublicId: material.patientPublicId ?? null,
        doctorPublicId: material.doctorPublicId ?? null,
        materialId: document.id,
      };
    });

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

  const material = snapshot.data();
  return {
    ...material,
    patientPublicId: material.patientPublicId ?? null,
    doctorPublicId: material.doctorPublicId ?? null,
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
        patientPublicId: material.patientPublicId ?? null,
        doctorPublicId: material.doctorPublicId ?? null,
        report: material.report ?? null,
      },
    });
  } catch (error) {
    return next(error);
  }
}
