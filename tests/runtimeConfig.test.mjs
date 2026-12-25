import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveAccessTokenTtlSeconds,
  resolveApiEndpoint,
  resolveWebSocketEndpoint,
} from "../src/config/runtimeConfigHelpers.ts";

test("should_strip_trailing_slashes_when_resolving_api_endpoint", () => {
  assert.equal(
    resolveApiEndpoint("https://pixel-archives-api.run.app/// "),
    "https://pixel-archives-api.run.app/api",
  );
  assert.equal(resolveApiEndpoint(undefined), "/api");
});

test("should_derive_wss_endpoint_from_api_target_when_ws_target_omitted", () => {
  assert.equal(
    resolveWebSocketEndpoint(
      undefined,
      "https://pixel-archives-api.run.app/",
      "canvas-123",
      "https:",
      "pixel-archives.vercel.app",
    ),
    "wss://pixel-archives-api.run.app/ws?canvas_id=canvas-123",
  );
});

test("should_prefer_normalized_ws_target_when_configured", () => {
  assert.equal(
    resolveWebSocketEndpoint(
      "wss://pixel-archives-api.run.app/",
      "https://ignored.example.com",
      "canvas 456",
      "https:",
      "pixel-archives.vercel.app",
    ),
    "wss://pixel-archives-api.run.app/ws?canvas_id=canvas%20456",
  );
});

test("should_default_access_token_ttl_to_900_seconds_when_unset_or_invalid", () => {
  assert.equal(resolveAccessTokenTtlSeconds(undefined), 900);
  assert.equal(resolveAccessTokenTtlSeconds("0"), 900);
  assert.equal(resolveAccessTokenTtlSeconds("not-a-number"), 900);
  assert.equal(resolveAccessTokenTtlSeconds("1800"), 1800);
});
