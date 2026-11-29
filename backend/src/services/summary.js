
import { GoogleGenAI } from "@google/genai";
import { getServiceStatus } from "../config/serviceStatus.js";
import { AppError, serviceNotConfigured } from "../config/appError.js";

let ai;

function getAi() {
  if (!getServiceStatus().gemini.configured) {
    throw serviceNotConfigured(
      "gemini",
      "Gemini API key is not set. AI summary generation is currently unavailable.",
    );
  }
  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return ai;
}

const generateSummary = async (englishTranscript) => {
  try {
    if (
      !englishTranscript ||
      typeof englishTranscript !== "string" ||
      !englishTranscript.trim()
    ) {
      throw new Error("English transcript is required");
    }

    const prompt = `
You are a medical documentation assistant for BhasaCare.

Your task is to organize the patient's statements into a
structured summary.

IMPORTANT RULES:
1. Only include information explicitly mentioned by the patient.
2. Never diagnose any disease or medical condition.
3. Never invent symptoms, durations, medications, or facts.
4. Do not provide treatment recommendations.
5. Keep the language simple, clear, and concise.
6. If information is not mentioned, write "Not mentioned".
7. Preserve the patient's original meaning.

PATIENT TRANSCRIPT:
${englishTranscript}

Return ONLY valid JSON in exactly this structure:

{
  "chiefComplaint": "Main reason for reporting the problem",
  "symptoms": ["Symptom 1", "Symptom 2"],
  "duration": "How long the patient has experienced the problem",
  "additionalInformation": "Other relevant information mentioned by the patient, including medication history if available"
}
`;

    const response = await getAi().models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const summary = JSON.parse(response.text);

    // Basic response validation
    if (
      typeof summary.chiefComplaint !== "string" ||
      !Array.isArray(summary.symptoms) ||
      typeof summary.duration !== "string" ||
      typeof summary.additionalInformation !== "string"
    ) {
      throw new Error("Gemini returned an invalid summary structure");
    }

    return summary;

  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Gemini summary error:", error.message);
    throw new Error("Failed to generate medical summary");
  }
};

export { generateSummary };
