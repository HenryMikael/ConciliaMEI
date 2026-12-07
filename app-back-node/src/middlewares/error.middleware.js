import { ZodError } from "zod";
import multer from "multer";

export function errorHandler(error, req, res, next) {

    if (error.code === "CHARGE_AMOUNT_BELOW_LINKED") {
        return res.status(400).json({
            status: "error",
            message: "Charge amount cannot be lower than its linked amount.",
        });
    }

    // Erros de validação do Zod
    if (error instanceof ZodError) {
        return res.status(400).json({
            status: "error",
            message: "Validation failed.",
            errors: error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
    }

    // Erros personalizados do trigger do PostgreSQL
    if (error.code === "P0001") {
        if (error.message === "Transaction is already linked to this charge.") {
            return res.status(409).json({
                status: "error",
                message: "This transaction is already linked to this charge.",
            });
        }

        const messages = {
            "Charge does not belong to this user.": "Charge not found.",
            "Transaction does not belong to this user.": "Transaction not found.",
            "Cannot link a cancelled charge.": "Cannot link a cancelled charge.",
            "Only income transactions can be linked.": "Only income transactions can be linked.",
            "Linked amount exceeds charge amount.": "Linked amount exceeds the remaining charge amount.",
            "Linked amount exceeds transaction amount.": "Linked amount exceeds the remaining transaction amount.",
        };

        return res.status(400).json({
            status: "error",
            message: messages[error.message] || "Invalid transaction link.",
        });
    }

    // Violação de registro único
    if (error.code === "23505") {
        if (error.constraint === "unique_charge_transaction") {
            return res.status(409).json({
                status: "error",
                message: "This transaction is already linked to this charge.",
            });
        }

        return res.status(409).json({
            status: "error",
            message: "A record with this information already exists.",
        });
    }

    // Erros de upload do Multer
    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({
                status: "error",
                message: "O arquivo enviado excede o limite de 5 MB.",
            });
        }

        return res.status(400).json({
            status: "error",
            message: "Erro ao enviar arquivo.",
        });
    }

    // Arquivo com extensão inválida
    if (error.message === "Apenas arquivos OFX são permitidos." || error.message === "Apenas arquivos CSV são permitidos.") {
        return res.status(400).json({
            status: "error",
            message: error.message,
        });
    }

    // Erros personalizados da aplicação
    if (error.statusCode) {
        return res.status(error.statusCode).json({
            status: "error",
            message: error.message,
        });
    }

    console.error(error);

    return res.status(500).json({
        status: "error",
        message: "Internal server error.",
    });
}