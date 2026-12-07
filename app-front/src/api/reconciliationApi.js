import { apiRequest } from "./apiClient";

export function getReconciliationSuggestions() {
    return apiRequest("/api/reconciliation/suggestions");
}

export function confirmReconciliation(manualTransactionId, bankTransactionId) {
    return apiRequest("/api/reconciliation/confirm", {
        method: "POST",
        body: JSON.stringify({
            manualTransactionId,
            bankTransactionId,
        }),
    });
}

export function getReconciledTransactions() {
    return apiRequest("/api/reconciliation/confirmed");
}

export function getUnreconciledTransactions() {
    return apiRequest("/api/reconciliation/unreconciled");
}

export function undoReconciliation(reconciliationId) {
    return apiRequest(`/api/reconciliation/${reconciliationId}`, {
        method: "DELETE",
    });
}

export function rejectReconciliation(manualTransactionId, bankTransactionId) {
    return apiRequest("/api/reconciliation/reject", {
        method: "POST",
        body: JSON.stringify({
            manualTransactionId,
            bankTransactionId,
        }),
    });
}