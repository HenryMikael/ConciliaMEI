import { apiRequest } from "./apiClient";

export function getBankAccounts() {
    return apiRequest("/api/bank-accounts");
}

export function createBankAccount(data) {
    return apiRequest("/api/bank-accounts", {
        method: "POST",
        body: JSON.stringify(data),
    });
}
