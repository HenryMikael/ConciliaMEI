import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { requireLegalAcceptance } from "../middlewares/legal-acceptance.middleware.js";
import {
    getPreferences,
    putPreferences,
} from "../controllers/settings.controller.js";

const router = Router();

router.use(authenticateToken, requireLegalAcceptance);

router.get("/preferences", getPreferences);
router.put("/preferences", putPreferences);

export default router;
