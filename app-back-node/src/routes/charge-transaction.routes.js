
import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
    linkTransactionSchema,
    chargeIdSchema,
    chargeTransactionParamsSchema,
} from "../validators/charge-transaction.validator.js";

import {
    link,
    list,
    unlink,
} from "../controllers/charge-transaction.controller.js";

const router = Router();

router.use(authenticateToken);

router.post(
    "/:id/transactions",
    validate(chargeIdSchema, "params"),
    validate(linkTransactionSchema),
    link
);

router.get(
    "/:id/transactions",
    validate(chargeIdSchema, "params"),
    list
);

router.delete(
    "/:id/transactions/:linkId",
    validate(chargeTransactionParamsSchema, "params"),
    unlink
);

export default router;
