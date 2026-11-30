import {
    registerUser,
    loginUser,
    findUserById,
    refreshUserSession,
    revokeRefreshToken,
    changeUserPassword,
    requestPasswordReset,
    resetPasswordWithToken,
    deleteUserAccount,
} from "../services/auth.service.js";

import {
    registerSchema,
    loginSchema,
    changePasswordSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    deleteAccountSchema,
    refreshTokenSchema,
} from "../validators/auth.validator.js";

function validationError(res, validation) {
    return res.status(400).json({
        status: "error",
        message: "Dados inválidos.",
        errors: validation.error.issues.map(issue => ({
            field: issue.path.join("."),
            message: issue.message,
        })),
    });
}

function handleError(res, error, fallback) {
    console.error(fallback, error);
    return res.status(error.statusCode || 500).json({
        status: "error",
        message: error.statusCode ? error.message : fallback,
    });
}

export async function register(req, res) {
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    try {
        const result = await registerUser(validation.data);
        return res.status(201).json({
            status: "success",
            message: "Usuário cadastrado com sucesso.",
            ...result,
        });
    } catch (error) {
        return handleError(res, error, "Erro ao cadastrar usuário.");
    }
}

export async function login(req, res) {
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    try {
        const result = await loginUser(validation.data);
        return res.status(200).json({
            status: "success",
            message: "Login realizado com sucesso.",
            ...result,
        });
    } catch (error) {
        return handleError(res, error, "Erro ao realizar login.");
    }
}

export async function getCurrentUser(req, res) {
    try {
        const user = await findUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Usuário não encontrado.",
            });
        }

        return res.status(200).json({ status: "success", user });
    } catch (error) {
        return handleError(res, error, "Erro ao consultar usuário.");
    }
}

export async function refresh(req, res) {
    const validation = refreshTokenSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    try {
        const result = await refreshUserSession(validation.data.refreshToken);

        if (!result) {
            return res.status(401).json({
                status: "error",
                message: "Sessão inválida ou expirada.",
            });
        }

        return res.status(200).json({ status: "success", ...result });
    } catch (error) {
        return handleError(res, error, "Erro ao renovar sessão.");
    }
}

export async function logout(req, res) {
    const validation = refreshTokenSchema.safeParse(req.body);

    if (validation.success) {
        try {
            await revokeRefreshToken(validation.data.refreshToken);
        } catch (error) {
            return handleError(res, error, "Erro ao encerrar sessão.");
        }
    }

    return res.status(200).json({
        status: "success",
        message: "Sessão encerrada.",
    });
}

export async function changePassword(req, res) {
    const validation = changePasswordSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    try {
        await changeUserPassword(req.user.id, validation.data);
        return res.status(200).json({
            status: "success",
            message: "Senha alterada com sucesso.",
        });
    } catch (error) {
        return handleError(res, error, "Não foi possível alterar sua senha.");
    }
}

export async function forgotPassword(req, res) {
    const validation = forgotPasswordSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    // Resposta neutra para não revelar se o e-mail está cadastrado.
    res.status(200).json({
        status: "success",
        message: "Se o e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
    });

    try {
        await requestPasswordReset(validation.data);
    } catch (error) {
        console.error("Erro no pedido de recuperação:", error);
    }
}

export async function resetPassword(req, res) {
    const validation = resetPasswordSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    try {
        await resetPasswordWithToken(validation.data);
        return res.status(200).json({
            status: "success",
            message: "Senha redefinida com sucesso.",
        });
    } catch (error) {
        return handleError(res, error, "Não foi possível redefinir sua senha.");
    }
}

export async function deleteAccount(req, res) {
    const validation = deleteAccountSchema.safeParse(req.body);
    if (!validation.success) return validationError(res, validation);

    try {
        await deleteUserAccount(req.user.id, validation.data);
        return res.status(200).json({
            status: "success",
            message: "Sua conta foi excluída com sucesso.",
        });
    } catch (error) {
        return handleError(res, error, "Não foi possível excluir sua conta.");
    }
}
