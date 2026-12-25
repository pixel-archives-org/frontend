const DEFAULT_ACCESS_TOKEN_TTL_SECS = 900;

interface ViteEnvRecord {
  VITE_API_TARGET?: string;
  VITE_WS_TARGET?: string;
  VITE_ACCESS_TOKEN_TTL_SECS?: string;
}

function readRuntimeEnv(): ViteEnvRecord {
  const metaRecord = import.meta as ImportMeta & { env?: ViteEnvRecord };
  return metaRecord.env ?? {};
}

export function normalizeBaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) {
    return "";
  }
  return rawUrl.trim().replace(/\/+$/, "");
}

export function resolveApiEndpoint(rawApiTarget: string | undefined): string {
  const normalizedTarget = normalizeBaseUrl(rawApiTarget);
  return normalizedTarget ? `${normalizedTarget}/api` : "/api";
}

export function deriveWebSocketOrigin(rawApiTarget: string | undefined): string {
  const normalizedTarget = normalizeBaseUrl(rawApiTarget);
  if (normalizedTarget.startsWith("https://")) {
    return `wss://${normalizedTarget.slice("https://".length)}`;
  }
  if (normalizedTarget.startsWith("http://")) {
    return `ws://${normalizedTarget.slice("http://".length)}`;
  }
  return "";
}

export function resolveWebSocketEndpoint(
  rawWsTarget: string | undefined,
  rawApiTarget: string | undefined,
  canvasId: string,
  pageProtocol: string,
  pageHost: string,
): string {
  const encodedCanvasId = encodeURIComponent(canvasId);
  const explicitOrigin = normalizeBaseUrl(rawWsTarget);
  if (explicitOrigin) {
    return `${explicitOrigin}/ws?canvas_id=${encodedCanvasId}`;
  }

  const derivedOrigin = deriveWebSocketOrigin(rawApiTarget);
  if (derivedOrigin) {
    return `${derivedOrigin}/ws?canvas_id=${encodedCanvasId}`;
  }

  const fallbackProtocol = pageProtocol === "https:" ? "wss:" : "ws:";
  return `${fallbackProtocol}//${pageHost}/ws?canvas_id=${encodedCanvasId}`;
}

export function resolveAccessTokenTtlSeconds(rawTtl: string | undefined): number {
  const parsedTtl = Number(rawTtl);
  if (!Number.isFinite(parsedTtl) || parsedTtl <= 0) {
    return DEFAULT_ACCESS_TOKEN_TTL_SECS;
  }
  return Math.floor(parsedTtl);
}

const RUNTIME_ENV = readRuntimeEnv();

export const API_ENDPOINT = resolveApiEndpoint(RUNTIME_ENV.VITE_API_TARGET);

export const ACCESS_TOKEN_TTL_SECS = resolveAccessTokenTtlSeconds(
  RUNTIME_ENV.VITE_ACCESS_TOKEN_TTL_SECS,
);

export function buildCanvasWebSocketUrl(canvasId: string): string {
  return resolveWebSocketEndpoint(
    RUNTIME_ENV.VITE_WS_TARGET,
    RUNTIME_ENV.VITE_API_TARGET,
    canvasId,
    window.location.protocol,
    window.location.host,
  );
}
