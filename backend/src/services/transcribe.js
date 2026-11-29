import Groq from "groq-sdk";
import fs from "node:fs";
import { getServiceStatus } from "../config/serviceStatus.js";
import { AppError, serviceNotConfigured } from "../config/appError.js";

let groq;

function getGroq() {
  if (!getServiceStatus().groq.configured) {
    throw serviceNotConfigured(
      "groq",
      "Groq Whisper API key is not set. Audio transcription is currently unavailable.",
    );
  }
  groq ??= new Groq({ apiKey: process.env.GROQ_API_KEY });
  return groq;
}

const transcribeAudio = async (filePath, language) => {
  try {
    const transcription = await getGroq().audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-large-v3",
      language: language,
      response_format: "verbose_json",
      temperature: 0,
    });

    return {
      originalTranscript: transcription.text.trim(),
      detectedLanguage: transcription.language,
      duration: transcription.duration,
    };

  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Groq transcription error:", error.message);
    throw new Error("Audio transcription failed");
  }
};

export { transcribeAudio };
