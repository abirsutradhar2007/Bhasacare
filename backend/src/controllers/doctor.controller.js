import { Timestamp } from "firebase-admin/firestore";
import { db } from "../config/firebase.js";
import { translateToLanguage } from "../services/translation.js";
import { AppError } from "../config/appError.js";
import { getServiceStatus } from "../config/serviceStatus.js";
import { serviceNotConfigured } from "../config/appError.js";

function respondWithServerError(res, operation, error) {
  console.error(
    `${operation} failed:`,
    error?.code ?? error?.name ?? "unknown error",
  );
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred",
  });
}

async function getAssignedMaterial(materialId, doctorId, res) {
  if (
    typeof materialId !== "string" ||
    !materialId ||
    materialId.includes("/")
  ) {
    res.status(404).json({
      success: false,
      message: "Material not found",
    });
    return null;
  }

  const materialRef = db.collection("materials").doc(materialId);
  const materialSnapshot = await materialRef.get();

  if (!materialSnapshot.exists) {
    res.status(404).json({
      success: false,
      message: "Material not found",
    });
    return null;
  }

  const material = materialSnapshot.data();

  if (material.doctorId !== doctorId) {
    res.status(403).json({
      success: false,
      message: "You are not authorized to access this material",
    });
    return null;
  }

  return { materialRef, material, materialId: materialSnapshot.id };
}

export async function getDoctorMaterials(req, res) {
  try {
    const snapshot = await db
      .collection("materials")
      .where("doctorId", "==", req.user.uid)
      .get();

    const materials = snapshot.docs.map((document) => {
      const {
        patientId,
        patientPublicId,
        doctorPublicId,
        originalLanguage,
        originalTranscript,
        englishTranscript,
        summary,
        report,
        createdAt,
      } = document.data();

      return {
        materialId: document.id,
        patientId,
        patientPublicId: patientPublicId ?? null,
        doctorPublicId: doctorPublicId ?? null,
        originalLanguage,
        originalTranscript,
        englishTranscript,
        summary,
        reportStatus: report ? "submitted" : "pending",
        createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      data: materials,
    });
  } catch (error) {
    return respondWithServerError(res, "Doctor material listing", error);
  }
}

export async function getDoctorMaterial(req, res) {
  try {
    const result = await getAssignedMaterial(
      req.params.materialId,
      req.user.uid,
      res,
    );

    if (!result) {
      return;
    }

    const patientSnapshot =
      typeof result.material.patientId === "string" && result.material.patientId
        ? await db.collection("users").doc(result.material.patientId).get()
        : null;

    return res.status(200).json({
      success: true,
      data: {
        ...result.material,
        patientPublicId: result.material.patientPublicId ?? null,
        doctorPublicId: result.material.doctorPublicId ?? null,
        patientPreferredLanguage: patientSnapshot?.data()?.preferredLanguage ?? null,
        materialId: result.materialId,
      },
    });
  } catch (error) {
    return respondWithServerError(res, "Doctor material lookup", error);
  }
}

export async function submitDoctorReport(req, res) {
  const englishReport = req.body?.englishReport ?? req.body?.report;

  if (typeof englishReport !== "string" || !englishReport.trim()) {
    return res.status(400).json({
      success: false,
      message: "A non-empty English report is required",
    });
  }

  try {
    if (!getServiceStatus().deepl.configured) {
      throw serviceNotConfigured(
        "deepl",
        "DeepL API key is not set. Translation is currently unavailable.",
      );
    }
    const result = await getAssignedMaterial(
      req.params.materialId,
      req.user.uid,
      res,
    );

    if (!result) {
      return;
    }

    if (typeof result.material.patientId !== "string" || !result.material.patientId) {
      return respondWithServerError(
        res,
        "Doctor report submission",
        new Error("Material is missing its patient ID"),
      );
    }

    const patientSnapshot = await db
      .collection("users")
      .doc(result.material.patientId)
      .get();
    const language = patientSnapshot.data()?.preferredLanguage;

    if (typeof language !== "string" || !language.trim()) {
      return respondWithServerError(
        res,
        "Doctor report submission",
        new Error("Patient preferred language is unavailable"),
      );
    }

    const translation = await translateToLanguage(
      englishReport.trim(),
      language,
    );

    if (
      typeof translation.translatedText !== "string" ||
      !translation.translatedText.trim()
    ) {
      return respondWithServerError(
        res,
        "Doctor report translation",
        new Error("Translation result is empty"),
      );
    }

    const submittedAt = Timestamp.now();
    const report = {
      englishReport: englishReport.trim(),
      translatedReport: translation.translatedText,
      language: language.trim(),
      submittedAt,
    };

    await result.materialRef.update({
      report,
      updatedAt: submittedAt,
    });

    return res.status(200).json({
      success: true,
      message: "Doctor report saved successfully",
      data: {
        materialId: result.materialId,
        patientPublicId: result.material.patientPublicId ?? null,
        doctorPublicId: result.material.doctorPublicId ?? null,
        report,
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.status).json(error.toResponse());
    }
    return respondWithServerError(res, "Doctor report submission", error);
  }
}
