
import API_URL from "./apiConfig";
import { setAccessToken, clearAccessToken } from "../lib/tokenStore";

let refreshPromise = null;

export function refreshAuthSession() {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            try {
                const response = await fetch(`${API_URL}/api/auth/refresh`, {
                    method: "POST",
                    headers: { Accept: "application/json" },
                    credentials: "include",
                });

                if (!response.ok) {
                    clearAccessToken();
                    return null;
                }

                const result = await response.json();
                const session = result?.data;

                if (!session?.accessToken) {
                    clearAccessToken();
                    return null;
                }

                setAccessToken(session.accessToken);

                return session;
            } catch {
                clearAccessToken();
                return null;
            } finally {
                refreshPromise = null;
            }
        })();
    }

    return refreshPromise;
}
