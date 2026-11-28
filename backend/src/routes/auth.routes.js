import { Router } from "express";
import { createProfile, getMyProfile } from "../controllers/auth.controller.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();

router.use(authenticate);
router.post("/profile", createProfile);
router.get("/me", getMyProfile);

export default router;
