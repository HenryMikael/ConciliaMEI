import { apiRequest } from "./apiClient";

export function getTransactions(params = {}) {
  const queryParams = new URLSearchParams();

  const parametros = {
    ...params,
    type:
      params.type === "receita"
        ? "income"
        : params.type === "despesa"
          ? "expense"
          : params.type,
  };

  Object.entries(parametros).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  const query = queryParams.toString();

  return apiRequest(`/api/transactions${query ? `?${query}` : ""}`);
}

export function updateTransactionCategory(id, categoryId) {
  return apiRequest(`/api/transactions/${id}/category`, {
    method: "PATCH",
    body: JSON.stringify({ categoryId }),
  });
}

export function createTransaction(data) {
  return apiRequest("/api/transactions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}