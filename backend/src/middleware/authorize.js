import { db } from "../config/firebase.js";
import {
  ensureUserPublicId,
  isPublicIdForRole,
} from "../services/publicId.js";

const allowedRoles = new Set(["patient", "doctor"]);

export default function authorize(requiredRoles) {
  const rolesList = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];

  if (rolesList.length === 0 || rolesList.some((role) => !allowedRoles.has(role))) {
    throw new Error(`Unsupported authorization role(s): ${JSON.stringify(requiredRoles)}`);
  }

  const permittedRoles = new Set(rolesList);

  return async function authorizeUser(req, res, next) {
    const uid = req.user?.uid;

    if (!uid) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    try {
      const profileSnapshot = await db.collection("users").doc(uid).get();

      if (!profileSnapshot.exists) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this resource",
        });
      }

      const profile = profileSnapshot.data();

      if (!permittedRoles.has(profile.role)) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this resource",
        });
      }

      if (profile.role === "doctor" && profile.approved !== true) {
        return res.status(403).json({
          success: false,
          message: "Doctor profile is not approved",
        });
      }

      const profileWithPublicId = isPublicIdForRole(profile.publicId, profile.role)
        ? profile
        : await ensureUserPublicId(uid);
      if (
        !permittedRoles.has(profileWithPublicId.role) ||
        (profileWithPublicId.role === "doctor" && profileWithPublicId.approved !== true)
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this resource",
        });
      }

      req.userProfile = profileWithPublicId;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}