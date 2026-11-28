
const validateMaterial = (data) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid material");
  }

  const {
    patientId,
    doctorId,
    originalLanguage,
    originalTranscript,
    englishTranscript,
    summary,
  } = data;

  // Check required fields
  if (
    !patientId ||
    !doctorId ||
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

// example material

// {
//   userId: "firebase-user-id",
//   doctorId: "doctor-id",
//   originalLanguage: "bn",
//   transcription: "...",
//   generatedContent: {
//     summary: "...",
//     notes: [],
//     keyPoints: [],
//     observations: []
//   },
//   audioUrl: null,
//   status: "completed",
//   createdAt: Timestamp,
//   updatedAt: Timestamp
// }
