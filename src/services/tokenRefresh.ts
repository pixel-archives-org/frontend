import { ACCESS_TOKEN_TTL_SECS, API_ENDPOINT } from "../config/runtimeConfig";
import { useAuthStore } from "../store/authStore";

const REFRESH_BUFFER_SECS = Math.max(5, Math.floor(ACCESS_TOKEN_TTL_SECS * 0.1));
const REFRESH_INTERVAL_MS = Math.max(
  5000,
  (ACCESS_TOKEN_TTL_SECS - REFRESH_BUFFER_SECS) * 1000,
);

let refreshTimer: ReturnType<typeof setInterval> | null = null;
let refreshPromise: Promise<void> | null = null;

export const isRefreshing = (): boolean => refreshPromise !== null;

export const refreshToken = async (): Promise<void> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshResponse = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "auth.refresh",
          params: {},
          id: Date.now(),
        }),
      });

      if (!refreshResponse.ok) {
        throw new Error(`Token refresh failed: ${refreshResponse.status}`);
      }

      const refreshPayload = await refreshResponse.json();
      if (refreshPayload.error) {
        throw new Error(refreshPayload.error.message || "Token refresh failed");
      }
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const initTokenRefresh = (): void => {
  if (refreshTimer) return;

  refreshTimer = setInterval(async () => {
    try {
      await refreshToken();
    } catch {
      useAuthStore.getState().clearAuth();
    }
  }, REFRESH_INTERVAL_MS);
};

export const cleanupTokenRefresh = (): void => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
};
