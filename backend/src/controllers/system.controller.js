import { getServiceStatus } from "../config/serviceStatus.js";

export function getSystemStatus(req, res) {
  return res.status(200).json({
    success: true,
    message: "Service configuration retrieved successfully",
    services: getServiceStatus(),
  });
}
