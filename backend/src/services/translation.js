
import * as deepl from "deepl-node";

const client = new deepl.DeepLClient(
  process.env.DEEPL_API_KEY
);

const translateToLanguage = async (text, language) => {
  try {
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("Text to translate is required");
    }

    if (
      typeof language !== "string" ||
      !/^[a-z]{2}(?:-[a-z]{2,4})?$/i.test(language.trim())
    ) {
      throw new Error("A valid target language is required");
    }

    const targetLanguage =
      language.trim().toLowerCase() === "en"
        ? "en-us"
        : language.trim().toLowerCase();
    const result = await client.translateText(
      text,
      null,
      targetLanguage
    );

    return {
      translatedText: result.text,
      detectedLanguage: result.detectedSourceLang,
    };

  } catch (error) {
    console.error("DeepL translation error:", error.message);
    throw new Error("Translation failed");
  }
};

const translateToEnglish = async (text) => {
  const result = await translateToLanguage(text, "en-us");

  return {
    englishTranscript: result.translatedText,
    detectedLanguage: result.detectedLanguage,
  };
};

export { translateToEnglish, translateToLanguage };
