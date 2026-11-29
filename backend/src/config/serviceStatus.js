function configuredEnv(name) {
  return typeof process.env[name] === "string" && process.env[name].trim().length > 0;
}

export function getServiceStatus() {
  const groqConfigured = configuredEnv("GROQ_API_KEY");
  const deeplConfigured = configuredEnv("DEEPL_API_KEY");
  const geminiConfigured = configuredEnv("GEMINI_API_KEY");
  const firebaseConfigured =
    (configuredEnv("FIREBASE_PROJECT_ID") &&
      configuredEnv("FIREBASE_CLIENT_EMAIL") &&
      configuredEnv("FIREBASE_PRIVATE_KEY")) ||
    configuredEnv("GOOGLE_APPLICATION_CREDENTIALS");

  return {
    groq: {
      name: "Groq Whisper",
      configured: groqConfigured,
      status: groqConfigured ? "configured" : "missing",
    },
    deepl: {
      name: "DeepL",
      configured: deeplConfigured,
      status: deeplConfigured ? "configured" : "missing",
    },
    gemini: {
      name: "Gemini",
      configured: geminiConfigured,
      status: geminiConfigured ? "configured" : "missing",
    },
    firebaseAdmin: {
      name: "Firebase Admin",
      configured: firebaseConfigured,
      status: firebaseConfigured ? "configured" : "missing",
    },
  };
}

