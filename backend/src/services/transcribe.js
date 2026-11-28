import Groq from "groq-sdk";
import fs from "node:fs";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const transcribeAudio = async (filePath, language) => {
  try {
    const transcription = await groq.audio.transcriptions.create({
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
    console.error("Groq transcription error:", error.message);
    throw new Error("Audio transcription failed");
  }
};

export { transcribeAudio };
