
import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
    createTransactionSchema,
    listTransactionsSchema,
} from "../validators/transaction.validator.js";

import {
    create,
    list,
} from "../controllers/transaction.controller.js";

const router = Router();

router.use(authenticateToken);

router.post("/", validate(createTransactionSchema), create);
router.get("/", validate(listTransactionsSchema, "query"), list);

export default router;
