import { API_ENDPOINT } from "../config/runtimeConfig";
import { useAuthStore } from "../store/authStore";
import { devLog } from "../utils/safeError";
import { isRefreshing, refreshToken } from "./tokenRefresh";

interface RpcResponse<T> {
  jsonrpc: "2.0";
  result?: T;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
  id: number | string;
}

const REFRESHABLE_AUTH_ERROR_CODES = new Set([-32020, -32021]);

function shouldAttemptTokenRefresh(
  errorCode: number,
  method: string,
  isRetry: boolean,
): boolean {
  return (
    REFRESHABLE_AUTH_ERROR_CODES.has(errorCode) &&
    !method.startsWith("auth.") &&
    !isRetry &&
    !isRefreshing()
  );
}

function buildRpcError(
  errorCode: number,
  errorMessage: string | undefined,
  errorDetails: unknown,
): Error & { code?: number; data?: unknown } {
  const rpcError: Error & { code?: number; data?: unknown } = new Error(
    errorMessage || "RPC Error",
  );
  rpcError.code = errorCode;
  rpcError.data = errorDetails;
  return rpcError;
}

export const rpc = async <T>(
  method: string,
  params: Record<string, unknown> = {},
  isRetry = false,
): Promise<T> => {
  const requestPayload = {
    jsonrpc: "2.0",
    method,
    params,
    id: Date.now(),
  };

  try {
    const httpResponse = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(requestPayload),
    });

    if (!httpResponse.ok) {
      if (httpResponse.status === 429) {
        throw new Error("Too many requests. Please wait a moment and try again.");
      }
      throw new Error(`HTTP Error: ${httpResponse.status}`);
    }

    const rpcPayload: RpcResponse<T> = await httpResponse.json();
    if (!rpcPayload.error) {
      return rpcPayload.result as T;
    }

    if (shouldAttemptTokenRefresh(rpcPayload.error.code, method, isRetry)) {
      try {
        await refreshToken();
        return rpc<T>(method, params, true);
      } catch {
        useAuthStore.getState().clearAuth();
      }
    }

    throw buildRpcError(
      rpcPayload.error.code,
      rpcPayload.error.message,
      rpcPayload.error.data,
    );
  } catch (caughtError: unknown) {
    devLog.error("RPC Call Failed:", caughtError);
    throw caughtError;
  }
};
