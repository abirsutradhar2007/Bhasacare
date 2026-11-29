import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import doctorRoutes from "./routes/doctor.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import { getSystemStatus } from "./controllers/system.controller.js";
import { AppError } from "./config/appError.js";
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/v1/doctor", doctorRoutes);
app.use("/api/v1/patient", patientRoutes);
app.get("/api/v1/system/status", getSystemStatus);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "BhasaCare server is running",
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  if (error instanceof AppError) {
    return res.status(error.status).json(error.toResponse());
  }
  console.error("Unhandled API error:", error?.code ?? error?.name ?? "unknown error");
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred",
  });
});

export default app;