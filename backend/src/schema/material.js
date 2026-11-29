
const validateMaterial = (data) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid material");
  }

  const {
    patientId,
    doctorId,
    patientPublicId,
    doctorPublicId,
    originalLanguage,
    originalTranscript,
    englishTranscript,
    summary,
  } = data;

  // Check required fields
  if (
    typeof patientId !== "string" ||
    !patientId.trim() ||
    typeof doctorId !== "string" ||
    !doctorId.trim() ||
    typeof patientPublicId !== "string" ||
    !/^BHC-P-\d{5}$/.test(patientPublicId) ||
    typeof doctorPublicId !== "string" ||
    !/^BHC-D-\d{5}$/.test(doctorPublicId) ||
    typeof originalLanguage !== "string" ||
    !originalLanguage.trim() ||
    typeof originalTranscript !== "string" ||
    !originalTranscript.trim() ||
    typeof englishTranscript !== "string" ||
    !englishTranscript.trim() ||
    !summary
  ) {
    throw new Error("Missing required material fields");
  }

  // Validate summary structure
  if (
    typeof summary !== "object" ||
    typeof summary.chiefComplaint !== "string" ||
    !Array.isArray(summary.symptoms) ||
    summary.symptoms.some((symptom) => typeof symptom !== "string") ||
    typeof summary.duration !== "string" ||
    typeof summary.additionalInformation !== "string"
  ) {
    throw new Error("Invalid material summary structure");
  }

  return true;
};

export { validateMaterial };

// {
//   patientId: "patient-firebase-uid",
//   doctorId: "doctor-firebase-uid",
//   patientPublicId: "BHC-P-10482",
//   doctorPublicId: "BHC-D-20841",
//   originalLanguage: "bn",
//   originalTranscript: "...",
//   englishTranscript: "...",
//   summary: {
//     chiefComplaint: "...",
//     symptoms: [],
//     duration: "...",
//     additionalInformation: "..."
//   },
//   report: null,
//   createdAt: Timestamp,
//   updatedAt: Timestamp
// }
