import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema, deleteAccountSchema } from "../validators/auth.validator.js";
import { changeUserPassword, createPasswordResetToken, invalidatePasswordResetToken, resetUserPassword, deleteUserAccount } from "../services/account-security.service.js";
import { sendPasswordResetEmail } from "../services/mail.service.js";
import { 
    registerUser, 
    loginUser, 
    refreshUserSession, 
    hashRefreshToken, 
 } from "../services/auth.service.js";
import authConfig from "../config/auth.js";
import pool from "../config/database.js";

export async function register(req, res, next) {
    try {
        const validation = registerSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Invalid registration data.",
                errors: validation.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
        }

        const user = await registerUser(validation.data);

        return res.status(201).json({
            status: "success",
            message: "User registered successfully.",
            data: { user },
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                status: "error",
                message: error.message,
            });
        }
        next(error);
    }
}

export async function login(req, res, next) {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Invalid login data.",
            });
        }

        const result = await loginUser(validation.data);

        const isProduction = process.env.NODE_ENV === "production";

        res.cookie("refreshToken", result.refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
            path: "/api/auth",
            maxAge:
                authConfig.refreshTokenExpiresDays *
                24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
            status: "success",
            message: "Login successful.",
            data: {
                user: result.user,
                accessToken: result.accessToken,
            },
        });
    } catch (error) {
        if (error.message === "Invalid email or password.") {
            return res.status(401).json({
                status: "error",
                message: "Invalid email or password.",
            });
        }

        next(error);
    }
}

export async function getCurrentUser(req, res, next) {
    try {
        const { rows } = await pool.query(
            `SELECT id, name, email
             FROM users
             WHERE id = $1
             LIMIT 1`,
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                status: "error",
                message: "User not found.",
            });
        }

        return res.status(200).json({
            status: "success",
            data: {
                user: rows[0],
            },
        });
    } catch (error) {
        next(error);
    }
}

export async function refresh(req, res, next) {
    try {
        const token = req.cookies?.refreshToken;

        if (!token) {
            return res.status(401).json({
                status: "error",
                message: "Refresh token required.",
            });
        }

        const result = await refreshUserSession(token);

        if (!result) {
            res.clearCookie("refreshToken", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production"
                    ? "none"
                    : "lax",
                path: "/api/auth",
            });

            return res.status(401).json({
                status: "error",
                message: "Invalid or expired session.",
            });
        }

        const isProduction = process.env.NODE_ENV === "production";

        res.cookie("refreshToken", result.refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
            path: "/api/auth",
            maxAge: authConfig.refreshTokenExpiresDays * 86400000,
        });

        return res.status(200).json({
            status: "success",
            data: {
                user: result.user,
                accessToken: result.accessToken,
            },
        });
    } catch (error) {
        next(error);
    }
}

export async function logout(req, res, next) {
    try {
        const token = req.cookies?.refreshToken;

        if (token) {
            await pool.query(
                `UPDATE refresh_tokens
                 SET revoked_at = CURRENT_TIMESTAMP
                 WHERE token_hash = $1
                   AND revoked_at IS NULL`,
                [hashRefreshToken(token)]
            );
        }

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
            path: "/api/auth",
        });

        return res.status(200).json({
            status: "success",
            message: "Logout successful.",
        });
    } catch (error) {
        next(error);
    }
}


export async function forgotPassword(req, res, next) {
    try {
        const validation = forgotPasswordSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Informe um e-mail válido.",
            });
        }

        const result = await createPasswordResetToken(validation.data.email);

        // A mesma resposta é usada para e-mails cadastrados e não cadastrados.
        if (result) {
            try {
                await sendPasswordResetEmail({
                    to: result.user.email,
                    name: result.user.name,
                    token: result.token,
                });
            } catch (emailError) {
                await invalidatePasswordResetToken(result.token);
                // A resposta pública continua neutra para não revelar se o e-mail existe.
                console.error("Não foi possível enviar o link de recuperação:", emailError.message);
            }
        }

        return res.status(200).json({
            status: "success",
            message: "Se o e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
        });
    } catch (error) {
        next(error);
    }
}

export async function resetPassword(req, res, next) {
    try {
        const validation = resetPasswordSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Informe um token válido e uma senha com pelo menos 8 caracteres.",
            });
        }

        await resetUserPassword(validation.data.token, validation.data.password);

        return res.status(200).json({
            status: "success",
            message: "Senha redefinida com sucesso. Entre novamente na sua conta.",
        });
    } catch (error) {
        next(error);
    }
}

export async function changePassword(req, res, next) {
    try {
        const validation = changePasswordSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Informe a senha atual e uma nova senha com pelo menos 8 caracteres.",
            });
        }

        const result = await changeUserPassword(
            req.user.id,
            validation.data.currentPassword,
            validation.data.newPassword,
            req.cookies?.refreshToken
        );

        return res.status(200).json({
            status: "success",
            message: result.message,
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteAccount(req, res, next) {
    try {
        const validation = deleteAccountSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Informe sua senha atual para confirmar a exclusão.",
            });
        }

        await deleteUserAccount(req.user.id, validation.data.currentPassword);

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            path: "/api/auth",
        });

        return res.status(200).json({
            status: "success",
            message: "Conta excluída com sucesso.",
        });
    } catch (error) {
        next(error);
    }
}
