import { unlink } from "node:fs/promises";
import { transcribeAudio } from "../services/transcribe.js";
import { translateToEnglish } from "../services/translation.js";

export async function getTranslate(req, res, next) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "An audio file is required",
    });
  }

  let result;
  let processingError;

  try {
    const { originalLanguage } = req.body ?? {};

    if (
      originalLanguage !== undefined &&
      (typeof originalLanguage !== "string" || !originalLanguage.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Original language must be a non-empty string",
      });
    }

    const transcription = await transcribeAudio(
      req.file.path,
      originalLanguage?.trim() || undefined,
    );
    const translation = await translateToEnglish(transcription.originalTranscript);

    result = {
      originalTranscript: transcription.originalTranscript,
      englishTranscript: translation.englishTranscript,
      detectedLanguage: translation.detectedLanguage ?? transcription.detectedLanguage,
      duration: transcription.duration,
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

  return res.status(200).json({
    success: true,
    message: "Audio translated successfully",
    data: result,
  });
}
