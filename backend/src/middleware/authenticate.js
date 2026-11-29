import { auth } from "../config/firebase.js";
import { AppError } from "../config/appError.js";

const invalidTokenCodes = new Set([
  "auth/argument-error",
  "auth/id-token-expired",
  "auth/id-token-revoked",
  "auth/invalid-id-token",
  "auth/user-disabled",
]);

export default async function authenticate(req, res, next) {
  const authorization = req.get("authorization");
  const bearerMatch = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!bearerMatch) {
    return res.status(401).json({
      success: false,
      message: "A Bearer token is required",
    });
  }

  try {
    req.user = await auth.verifyIdToken(bearerMatch[1]);
    return next();
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.status).json(error.toResponse());
    }
    if (invalidTokenCodes.has(error.code)) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired Bearer token",
      });
    }

    return next(error);
  }
}
