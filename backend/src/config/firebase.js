import "dotenv/config";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getServiceStatus } from "./serviceStatus.js";
import { AppError } from "./appError.js";

let firebaseApp;

export function getFirebaseApp() {
  if (!getServiceStatus().firebaseAdmin.configured) {
    throw new AppError(
      "Firebase Admin configuration is missing. This operation is currently unavailable.",
      {
        code: "BACKEND_SERVICE_NOT_CONFIGURED",
        service: "firebaseAdmin",
        status: 503,
      },
    );
  }

  if (!firebaseApp) {
    firebaseApp =
      getApps()[0] ??
      initializeApp({
        credential:
          process.env.FIREBASE_PROJECT_ID &&
          process.env.FIREBASE_CLIENT_EMAIL &&
          process.env.FIREBASE_PRIVATE_KEY
            ? cert({
                projectId: process.env.FIREBASE_PROJECT_ID,
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
              })
            : applicationDefault(),
      });
  }
  return firebaseApp;
}

export const auth = {
  verifyIdToken(token) {
    return getAuth(getFirebaseApp()).verifyIdToken(token);
  },
};

export const db = new Proxy({}, {
  get(_target, property) {
    const firestore = getFirestore(getFirebaseApp());
    const value = firestore[property];
    return typeof value === "function" ? value.bind(firestore) : value;
  },
});

export { firebaseApp };
