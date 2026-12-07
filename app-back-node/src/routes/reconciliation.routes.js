import { Router } from "express";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
    listSuggestions,
    confirmReconciliation,
    listReconciled,
    listUnreconciled,
    undoReconciliation,
    rejectReconciliation,
} from "../controllers/reconciliation.controller.js";

import {
    confirmReconciliationSchema,
} from "../validators/reconciliation.validator.js";

const router = Router();

router.use(authenticateToken);

router.get("/suggestions", listSuggestions);
router.post(
    "/confirm",
    validate(confirmReconciliationSchema),
    confirmReconciliation
);
router.post("/reject", rejectReconciliation);
router.get("/confirmed", listReconciled);
router.get("/unreconciled", listUnreconciled);
router.delete("/:reconciliationId", undoReconciliation);

export default router;