import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";

import {
    create,
    list,
    update,
    remove,
} from "../controllers/category.controller.js";

const router = Router();

router.use(authenticateToken);

router.post("/", create);
router.get("/", list);
router.put("/:id", update);
router.delete("/:id", remove);

export default router;
