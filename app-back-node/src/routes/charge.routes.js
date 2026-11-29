import { Router } from "express";

import { authenticateToken } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
    createChargeSchema,
    listChargesSchema,
    updateChargeSchema,
} from "../validators/charge.validator.js";

import {
    chargeIdSchema,
} from "../validators/charge-transaction.validator.js";

import {
    create,
    list,
    getById,
    update,
    confirmPayment,
    cancel,
} from "../controllers/charge.controller.js";

const router = Router();

router.use(authenticateToken);

router.post("/", validate(createChargeSchema), create);
router.get("/", validate(listChargesSchema, "query"), list);

router.get("/:id", validate(chargeIdSchema, "params"), getById);
router.patch("/:id", validate(chargeIdSchema, "params"), validate(updateChargeSchema), update);

router.patch("/:id/pay", validate(chargeIdSchema, "params"), confirmPayment);
router.patch("/:id/cancel", validate(chargeIdSchema, "params"), cancel);

export default router;
