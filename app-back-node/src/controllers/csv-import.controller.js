import { importCSV } from "../services/csv-import.service.js";

export async function importStatementCSV(req, res, next) {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: "error",
                message: "Arquivo CSV não enviado.",
            });
        }

        const { bankAccountId } = req.body;
        if (!bankAccountId) {
            return res.status(400).json({
                status: "error",
                message: "Conta bancária não informada.",
            });
        }

        const result = await importCSV(
            req.user.id,
            bankAccountId,
            req.file.buffer.toString("utf8")
        );

        return res.status(200).json({
            status: "success",
            message: "Importação CSV concluída.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}
