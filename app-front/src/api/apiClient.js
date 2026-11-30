import API_URL from "./apiConfig";
import {
    getAccessToken,
    clearAccessToken,
} from "../lib/tokenStore";
import { refreshAuthSession } from "./sessionApi";

async function sendRequest(path, options = {}, token = getAccessToken()) {
    const headers = {
        Accept: "application/json",
        ...options.headers,
    };

    if (options.body && !(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_URL}${path}`, {
        ...options,
        headers,
        credentials: "include",
    });
}

async function parseResponse(response) {
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message || `Request failed (${response.status}).`
        );
    }

    return data;
}

export async function apiRequest(path, options = {}) {
    let response;

    try {
        response = await sendRequest(path, options);
    } catch {
        throw new Error("Não foi possível conectar ao servidor.");
    }

    // Tenta renovar somente se a requisição autenticada falhar por 401.
    if (response.status === 401 && getAccessToken()) {
        const session = await refreshAuthSession();
        const newToken = session?.accessToken;

        if (newToken) {
            try {
                response = await sendRequest(path, options, newToken);
            } catch {
                throw new Error("Não foi possível conectar ao servidor.");
            }
        } else {
            clearAccessToken();
            window.dispatchEvent(new Event("session-expired"));
            throw new Error("Sua sessão expirou. Faça login novamente.");
        }
    }

    return parseResponse(response);
}