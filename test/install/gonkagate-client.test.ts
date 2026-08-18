import assert from "node:assert/strict";
import test from "node:test";
import type { HttpRequest } from "../../src/install/deps.js";
import {
  extractModelsFromModelsResponse,
  fetchGonkagateModels,
} from "../../src/install/gonkagate-client.js";
import {
  enrichedModelsResponseBody,
  legacyModelsResponseBody,
} from "./model-fixtures.js";
import { createFakeInstallDependencies } from "./test-deps.js";

test("GonkaGate models client sends authenticated GET request through HTTP adapter", async () => {
  const requests: HttpRequest[] = [];
  const result = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async (request) => {
          requests.push(request);
          return {
            status: 200,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              data: [{ id: "qwen/qwen3-235b-a22b-instruct-2507-fp8" }],
            }),
          };
        },
      },
    }),
    "gp-client-secret",
  );

  assert.equal(result.ok, true);
  assert.equal(requests[0]?.method, "GET");
  assert.equal(requests[0]?.url, "https://api.gonkagate.com/v1/models");
  assert.equal(requests[0]?.headers?.Authorization, "Bearer gp-client-secret");
  assert.equal(requests[0]?.timeoutMs, 10_000);
});

test("GonkaGate models client returns redacted typed errors", async () => {
  const nonOk = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async () => ({
          status: 401,
          headers: {},
          body: '{"error":"gp-body-secret"}',
        }),
      },
    }),
    "gp-client-secret",
  );
  const network = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async () => {
          throw new Error("Authorization: Bearer gp-network-secret");
        },
      },
    }),
    "gp-client-secret",
  );

  assert.equal(nonOk.ok, false);
  assert.equal(network.ok, false);

  if (!nonOk.ok && !network.ok) {
    assert.equal(nonOk.error.code, "validated_models_unavailable");
    assert.equal(network.error.code, "validated_models_unavailable");
    assert.doesNotMatch(nonOk.error.message, /gp-body-secret/);
    assert.doesNotMatch(network.error.message, /gp-network-secret/);
    assert.match(network.error.message, /Bearer \[REDACTED\]/);
  }
});

test("GonkaGate models client rejects invalid, oversized, and malformed responses", async () => {
  const invalidJson = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async () => ({ status: 200, headers: {}, body: "not json" }),
      },
    }),
    "gp-client-secret",
  );
  const invalidSchema = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async () => ({
          status: 200,
          headers: {},
          body: JSON.stringify({ data: [{ id: "" }] }),
        }),
      },
    }),
    "gp-client-secret",
  );
  const empty = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async () => ({
          status: 200,
          headers: {},
          body: JSON.stringify({ data: [] }),
        }),
      },
    }),
    "gp-client-secret",
  );
  const oversized = await fetchGonkagateModels(
    createFakeInstallDependencies({
      http: {
        request: async () => ({
          status: 200,
          headers: {},
          body: "x".repeat(1024 * 1024 + 1),
        }),
      },
    }),
    "gp-client-secret",
  );

  assert.equal(invalidJson.ok, false);
  assert.equal(invalidSchema.ok, false);
  assert.equal(empty.ok, false);
  assert.equal(oversized.ok, false);
});

test("models response parser extracts ids and ignores extra object fields", () => {
  assert.deepEqual(
    extractModelsFromModelsResponse(
      JSON.stringify({
        data: [
          { id: "model-a", name: "Model A", owned_by: "gonkagate" },
          { id: "model-a", name: "Duplicate Model A" },
        ],
      }),
    ),
    [{ id: "model-a", name: "Model A" }],
  );
});

test("id-only gateway responses parse without inventing catalog metadata", () => {
  const models = extractModelsFromModelsResponse(
    legacyModelsResponseBody([{ id: "vendor-a/model-one" }]),
  );

  assert.deepEqual(models, [{ id: "vendor-a/model-one" }]);
  assert.equal(Object.hasOwn(models[0] ?? {}, "name"), false);
  assert.equal(Object.hasOwn(models[0] ?? {}, "description"), false);
  assert.equal(Object.hasOwn(models[0] ?? {}, "contextLength"), false);
});

test("enriched gateway responses carry metadata and drop null metadata", () => {
  const models = extractModelsFromModelsResponse(enrichedModelsResponseBody());

  assert.deepEqual(models, [
    {
      id: "vendor-a/model-one",
      name: "Vendor A Model One",
      description: "Long-context flash model.",
      contextLength: 400000,
    },
    { id: "vendor-b/model-two" },
  ]);
});

test("context window is read from snake_case or camelCase and never faked", () => {
  const contextLengths = (body: unknown): (number | undefined)[] =>
    extractModelsFromModelsResponse(JSON.stringify(body)).map(
      (model) => model.contextLength,
    );

  assert.deepEqual(
    contextLengths({
      data: [
        { id: "snake", context_length: 240000 },
        { id: "camel", contextLength: 180000 },
        { id: "both-prefers-snake", context_length: 400000, contextLength: 1 },
      ],
    }),
    [240000, 180000, 400000],
  );

  assert.deepEqual(
    contextLengths({
      data: [
        { id: "null-value", context_length: null },
        { id: "absent" },
        { id: "zero", context_length: 0 },
        { id: "negative", context_length: -1 },
        { id: "fractional", context_length: 1.5 },
        { id: "stringified", context_length: "400000" },
      ],
    }),
    [undefined, undefined, undefined, undefined, undefined, undefined],
  );
});
