import { apiRequest } from "./apiClient";

// Lista as categorias do usuário
export function getCategories() {
    return apiRequest("/api/categories");
}

// Cria uma categoria
export function createCategory(data) {
    return apiRequest("/api/categories", {
        method: "POST",
        body: JSON.stringify(data),
    });
}

// Atualiza o nome de uma categoria
export function updateCategory(id, data) {
    return apiRequest(`/api/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });
}

// Exclui uma categoria
export function deleteCategory(id) {
    return apiRequest(`/api/categories/${id}`, {
        method: "DELETE",
    });
}
