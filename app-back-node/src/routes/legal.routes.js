import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import {
    getStatus,
    acceptDocuments,
} from "../controllers/legal.controller.js";

const router = Router();

router.use(authenticateToken);

router.get("/status", getStatus);
router.post("/accept", acceptDocuments);

export default router;
