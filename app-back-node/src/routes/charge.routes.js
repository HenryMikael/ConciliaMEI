import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { requireLegalAcceptance } from "../middlewares/legal-acceptance.middleware.js";

import {
  create,
  list,
  getById,
  update,
  cancel,
  pay,
} from "../controllers/charge.controller.js";

const router = Router();

router.use(authenticateToken, requireLegalAcceptance);

router.post("/", create);
router.get("/", list);
router.get("/:id", getById);
router.put("/:id", update);
router.patch("/:id/cancel", cancel);
router.patch("/:id/pay", pay);

export default router;
