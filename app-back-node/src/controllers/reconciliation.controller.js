import {
    listReconciliationSuggestions,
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