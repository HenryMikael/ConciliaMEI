import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { uploadCSV } from "../middlewares/csv-upload.middleware.js";
import { importStatementCSV } from "../controllers/csv-import.controller.js";

const router = Router();

router.use(authenticateToken);
router.post("/import", uploadCSV, importStatementCSV);

export default router;
