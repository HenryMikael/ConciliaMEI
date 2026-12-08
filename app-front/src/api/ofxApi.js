import { apiRequest } from "./apiClient";

export function importOFX(file, bankAccountId) {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("bankAccountId", bankAccountId);

    return apiRequest("/api/ofx/import", {
        method: "POST",
        body: formData,
    });
}


export function importCSV(file, bankAccountId) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("bankAccountId", bankAccountId);

    return apiRequest("/api/csv/import", {
        method: "POST",
        body: formData,
    });
}
