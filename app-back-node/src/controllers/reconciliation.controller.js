import {
    listReconciliationSuggestions,
    confirmReconciliation as confirmReconciliationService,
    listReconciledTransactions,
    listUnreconciledTransactions,
    undoReconciliation as undoReconciliationService,
    rejectReconciliation as rejectReconciliationService,
} from "../services/reconciliation.service.js";

export async function listSuggestions(req, res, next) {
    try {
        const suggestions = await listReconciliationSuggestions(
            req.user.id
        );

        return res.status(200).json({
            status: "success",
            data: suggestions,
        });
    } catch (error) {
        next(error);
    }
}

export async function confirmReconciliation(req, res, next) {
    try {
        const { manualTransactionId, bankTransactionId } = req.body;

        const reconciliation = await confirmReconciliationService(
            req.user.id,
            manualTransactionId,
            bankTransactionId
        );

        return res.status(201).json({
            status: "success",
            data: reconciliation,
        });
    } catch (error) {
        next(error);
    }
}

export async function listReconciled(req, res, next) {
    try {
        const reconciliations = await listReconciledTransactions(
            req.user.id
        );

        return res.status(200).json({
            status: "success",
            data: reconciliations,
        });
    } catch (error) {
        next(error);
    }
}

export async function listUnreconciled(req, res, next) {
    try {
        const transactions = await listUnreconciledTransactions(
            req.user.id
        );

        return res.status(200).json({
            status: "success",
            data: transactions,
        });
    } catch (error) {
        next(error);
    }
}

export async function undoReconciliation(req, res, next) {
    try {
        const { reconciliationId } = req.params;

        await undoReconciliationService(
            req.user.id,
            reconciliationId
        );

        return res.status(200).json({
            status: "success",
            message: "Conciliação desfeita com sucesso.",
        });
    } catch (error) {
        next(error);
    }
}

export async function rejectReconciliation(req, res, next) {
    try {
        const { manualTransactionId, bankTransactionId } = req.body;

        await rejectReconciliationService(
            req.user.id,
            manualTransactionId,
            bankTransactionId
        );

        return res.status(200).json({
            status: "success",
            message: "Sugestão rejeitada com sucesso.",
        });
    } catch (error) {
        next(error);
    }
}