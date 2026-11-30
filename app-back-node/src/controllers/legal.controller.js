import {
    getLegalStatus,
    acceptCurrentLegalDocuments,
} from "../services/legal.service.js";

export async function getStatus(req, res) {
    try {
        const legalStatus = await getLegalStatus(req.user.id);

        return res.status(200).json({
            status: "success",
            legalStatus,
        });
    } catch (error) {
        console.error("Erro ao consultar documentos legais:", error);

        return res.status(500).json({
            status: "error",
            message: "Não foi possível consultar os documentos legais.",
        });
    }
}

export async function acceptDocuments(req, res) {
    const { acceptPrivacy, acceptTerms } = req.body ?? {};

    if (acceptPrivacy !== true || acceptTerms !== true) {
        return res.status(400).json({
            status: "error",
            message: "É necessário confirmar separadamente os dois documentos.",
        });
    }

    try {
        const legalStatus = await acceptCurrentLegalDocuments(req.user.id);

        return res.status(200).json({
            status: "success",
            message: "Documentos legais registrados com sucesso.",
            legalStatus,
        });
    } catch (error) {
        console.error("Erro ao registrar aceites legais:", error);

        return res.status(500).json({
            status: "error",
            message: "Não foi possível registrar os aceites.",
        });
    }
}
