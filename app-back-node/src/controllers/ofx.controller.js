import { importOFX } from "../services/ofx-import.service.js";

export async function importStatement(req, res, next) {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: "error",
                message: "Arquivo OFX não enviado.",
            });
        }

        const { bankAccountId } = req.body;

        if (!bankAccountId) {
            return res.status(400).json({
                status: "error",
                message: "Conta bancária não informada.",
            });
        }

        const fileContent = req.file.buffer.toString("utf8");

        const result = await importOFX(
            req.user.id,
            bankAccountId,
            fileContent
        );

        return res.status(200).json({
            status: "success",
            message: "Importação OFX concluída.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}
