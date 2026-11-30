
import {
    getUserPreferences,
    saveUserPreferences,
} from "../services/settings.service.js";

function handleError(res, error) {
    console.error("Erro nas configurações:", error);

    return res.status(error.statusCode || 500).json({
        status: "error",
        message: error.statusCode
            ? error.message
            : "Não foi possível concluir a operação.",
    });
}

export async function getPreferences(req, res) {
    try {
        const preferences = await getUserPreferences(req.user.id);

        return res.status(200).json({
            status: "success",
            preferences,
        });
    } catch (error) {
        return handleError(res, error);
    }
}

export async function putPreferences(req, res) {
    try {
        const preferences = await saveUserPreferences(
            req.user.id,
            req.body
        );

        return res.status(200).json({
            status: "success",
            message: "Preferências salvas com sucesso.",
            preferences,
        });
    } catch (error) {
        return handleError(res, error);
    }
}
