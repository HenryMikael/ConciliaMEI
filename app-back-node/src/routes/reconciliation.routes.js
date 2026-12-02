import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";

import {
    listSuggestions,
} from "../controllers/reconciliation.controller.js";

const router = Router();

router.use(authenticateToken);

router.get("/suggestions", listSuggestions);

export default router;