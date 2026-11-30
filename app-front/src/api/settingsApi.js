const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:3001/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE}/settings`;

async function tratarResposta(response) {
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message || "Não foi possível realizar a operação."
        );
    }

    return data;
}

function getHeaders() {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error("Sua sessão expirou. Entre novamente.");
    }

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };
}

export async function getPreferences() {
    const response = await fetch(`${API_URL}/preferences`, {
        method: "GET",
        headers: getHeaders(),
    });

    return tratarResposta(response);
}

export async function savePreferences(preferences) {
    const response = await fetch(`${API_URL}/preferences`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(preferences),
    });

    return tratarResposta(response);
}
