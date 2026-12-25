import {
  resolveAccessTokenTtlSeconds,
  resolveApiEndpoint,
  resolveWebSocketEndpoint,
} from "./runtimeConfigHelpers";

// Direct literal import.meta.env.VITE_* accesses are required so Vite statically
// inlines build-time environment variables in production bundles.
export const API_ENDPOINT = resolveApiEndpoint(import.meta.env.VITE_API_TARGET);

export const ACCESS_TOKEN_TTL_SECS = resolveAccessTokenTtlSeconds(
  import.meta.env.VITE_ACCESS_TOKEN_TTL_SECS,
);

export function buildCanvasWebSocketUrl(canvasId: string): string {
  return resolveWebSocketEndpoint(
    import.meta.env.VITE_WS_TARGET,
    import.meta.env.VITE_API_TARGET,
    canvasId,
    window.location.protocol,
    window.location.host,
  );
}
