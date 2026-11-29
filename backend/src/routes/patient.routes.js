import { Router } from "express";
import {
  generatePatientMaterial,
  getPatientMaterial,
  getPatientMaterialReport,
  getPatientMaterials,
} from "../controllers/material.controller.js";
import { getTranslate } from "../controllers/patient.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";
import upload from "../middleware/upload.js";

const router = Router();

router.use(authenticate, authorize("patient"));

function uploadAudio(req, res, next) {
  upload.single("audio")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "Audio file exceeds the 15 MB size limit",
      });
    }

    if (error.code === "LIMIT_UNEXPECTED_FILE" || error.message?.startsWith("Only supported audio")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  });
}

router.post(
  "/materials/generate",
  uploadAudio,
  generatePatientMaterial,
);
router.post("/getTranscript", uploadAudio, getTranslate);
router.post("/getTranslate", uploadAudio, getTranslate);
router.get("/materials", getPatientMaterials);
router.get("/materials/:materialId/report", getPatientMaterialReport);
router.get("/materials/:materialId", getPatientMaterial);

export default router;
