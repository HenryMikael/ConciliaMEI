import {
    createTransaction,
    listTransactions,
    updateTransactionCategory,
    deleteAllTransactions,
} from "../services/transaction.service.js";

export async function create(req, res, next) {
    try {
        const transaction = await createTransaction(
            req.user.id,
            req.body
        );

        return res.status(201).json({
            status: "success",
            data: transaction,
        });
    } catch (error) {
        next(error);
    }
}

export async function list(req, res, next) {
    try {
        const result = await listTransactions(
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            status: "success",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function updateCategory(req, res, next) {
    try {
        const { categoryId } = req.body;

        const transaction = await updateTransactionCategory(
            req.user.id,
            req.params.id,
            categoryId
        );

        return res.status(200).json({
            status: "success",
            data: transaction,
        });
    } catch (error) {
        next(error);
    }
}

export async function clearAll(req, res, next) {
    try {
        const result = await deleteAllTransactions(req.user.id);

        return res.status(200).json({
            status: "success",
            message: "Todas as movimentações foram excluídas.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}