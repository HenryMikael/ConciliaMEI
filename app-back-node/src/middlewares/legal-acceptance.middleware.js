import { getLegalStatus } from "../services/legal.service.js";

export async function requireLegalAcceptance(req, res, next) {
    try {
        const legalStatus = await getLegalStatus(req.user.id);

        if (!legalStatus.allAccepted) {
            return res.status(403).json({
                status: "error",
                code: "LEGAL_ACCEPTANCE_REQUIRED",
                message: "É necessário aceitar os documentos legais atuais para continuar.",
                legalStatus,
            });
        }

        return next();
    } catch (error) {
        console.error("Erro ao verificar aceites legais:", error);

        return res.status(500).json({
            status: "error",
            message: "Não foi possível verificar os documentos legais.",
        });
    }
}
