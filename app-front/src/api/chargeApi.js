const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:3001/api"
).replace(/\/+$/, "");

async function request(path, options = {}) {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Sua sessão expirou. Entre novamente.");
  }

  const response = await fetch(`${API_BASE}/charges${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.message || "Não foi possível realizar a operação."
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function listCharges(filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();
  return request(query ? `?${query}` : "");
}

export function getCharge(id) {
  return request(`/${id}`);
}

export function createCharge(data) {
  return request("", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCharge(id, data) {
  return request(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function cancelCharge(id) {
  return request(`/${id}/cancel`, {
    method: "PATCH",
  });
}

export function markChargeAsPaid(id) {
  return request(`/${id}/pay`, {
    method: "PATCH",
  });
}
