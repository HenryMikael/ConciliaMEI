import { Router } from "express";
import { authLimiter } from "../middlewares/rate-limit.middleware.js";

import {
    register,
    login,
    getCurrentUser,
    refresh,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
    deleteAccount,
} from "../controllers/auth.controller.js";

import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);

router.put("/change-password", authenticateToken, changePassword);
router.delete("/delete-account", authenticateToken, deleteAccount);

router.get("/me", authenticateToken, getCurrentUser);

export default router;