import { Router } from "express";
import {
  getDoctorMaterial,
  getDoctorMaterials,
  submitDoctorReport,
} from "../controllers/doctor.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

const router = Router();

router.use(authenticate, authorize("doctor"));

router.get("/materials", getDoctorMaterials);
router.get("/materials/:materialId", getDoctorMaterial);
router.post("/materials/:materialId/report", submitDoctorReport);

router.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error(
    "Doctor API middleware failed:",
    error?.code ?? error?.name ?? "unknown error",
  );
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred",
  });
});

export default router;
