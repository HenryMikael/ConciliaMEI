import { Router } from "express";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
    listSuggestions,
    confirmReconciliation,
    listReconciled,
    listUnreconciled,
    undoReconciliation,
} from "../controllers/reconciliation.controller.js";

import {
    confirmReconciliationSchema,
    reconciliationIdSchema,
} from "../validators/reconciliation.validator.js";

const router = Router();

router.use(authenticateToken);

router.get("/suggestions", listSuggestions);
router.post(
    "/confirm",
    validate(confirmReconciliationSchema),
    confirmReconciliation
);
router.get("/confirmed", listReconciled);
router.get("/unreconciled", listUnreconciled);
router.delete(
    "/:id",
    validate(reconciliationIdSchema, "params"),
    undoReconciliation
);

export default router;