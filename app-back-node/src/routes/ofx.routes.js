import { Router } from "express";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import { uploadOFX } from "../middlewares/ofx-upload.middleware.js";
import { importStatement } from "../controllers/ofx.controller.js";

const router = Router();

router.use(authenticateToken);

router.post("/import", uploadOFX, importStatement);

export default router;
