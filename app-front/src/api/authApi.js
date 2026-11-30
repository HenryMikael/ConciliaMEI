import API_URL from "./apiConfig";
import { apiRequest } from "./apiClient";
import {
    setAccessToken,
    clearAccessToken,
} from "../lib/tokenStore";
import { refreshAuthSession } from "./sessionApi";

const AUTH_URL = `${API_URL}/api/auth`;

async function parseResponse(response) {
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message || "Não foi possível concluir a operação."
        );
    }

    return data;
}

// Rotas públicas (sem token): login, cadastro, esqueci/redefinir senha
async function post(path, payload) {
    let response;

    try {
        response = await fetch(`${AUTH_URL}${path}`, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(payload),
        });
    } catch {
        throw new Error("Não foi possível conectar ao servidor.");
    }

    return parseResponse(response);
}

export async function login(email, password) {
    const result = await post("/login", { email, password });
    const token = result?.data?.accessToken;

    if (!token) {
        throw new Error("O servidor não retornou um token.");
    }

    setAccessToken(token);

    return result.data;
}

export async function register(name, email, password) {
    return post("/register", { name, email, password });
}

export async function restoreSession() {
    return refreshAuthSession();
}

export async function logout() {
    try {
        await fetch(`${AUTH_URL}/logout`, {
            method: "POST",
            headers: { Accept: "application/json" },
            credentials: "include",
        });
    } finally {
        clearAccessToken();
    }
}

// ---- Recuperação de senha (rotas públicas) ----

export function forgotPassword(email) {
    return post("/forgot-password", { email });
}

export function resetPassword(token, password) {
    return post("/reset-password", { token, password });
}

// ---- Rotas autenticadas: o apiRequest já envia o Bearer e renova o token se der 401 ----

export function getCurrentUser() {
    return apiRequest("/api/auth/me");
}

export function changePassword(currentPassword, newPassword) {
    return apiRequest("/api/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword }),
    });
}

export async function deleteAccount(currentPassword) {
    const result = await apiRequest("/api/auth/delete-account", {
        method: "DELETE",
        body: JSON.stringify({ currentPassword }),
    });

    clearAccessToken();

    return result;
}