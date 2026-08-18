import type { GonkagateModel } from "../../src/install/gonkagate-client.js";

/**
 * Arbitrary stand-ins for whatever the authenticated `/v1/models` response
 * happens to return. These are test doubles, not a checked-in GonkaGate model
 * catalog: no runtime code may depend on these ids, their order, or their
 * count.
 */
export const LIVE_MODELS = [
  { id: "qwen/qwen3-235b-a22b-instruct-2507-fp8", name: "Qwen3 235B" },
  { id: "moonshotai/Kimi-K2.6", name: "Kimi K2.6" },
  { id: "minimaxai/minimax-m2.7", name: "MiniMax M2.7" },
] satisfies readonly GonkagateModel[];

export const UNKNOWN_LIVE_MODEL = {
  id: "future/network-model",
  name: "Future Network Model",
} satisfies GonkagateModel;

export const LIVE_MODELS_WITH_UNKNOWN = [
  ...LIVE_MODELS,
  UNKNOWN_LIVE_MODEL,
] satisfies readonly GonkagateModel[];

export function modelsResponse(
  models: readonly GonkagateModel[] = LIVE_MODELS,
): string {
  return JSON.stringify({ data: models });
}

/**
 * The wire shape a gateway that has not shipped the enriched model catalog
 * still returns today: id, object, created, owned_by and nothing else.
 */
export function legacyModelsResponseBody(
  models: readonly GonkagateModel[] = LIVE_MODELS,
): string {
  return JSON.stringify({
    object: "list",
    data: models.map((model) => ({
      id: model.id,
      object: "model",
      created: 0,
      owned_by: "gonka",
    })),
  });
}

/**
 * The enriched wire shape, including the `null` metadata a gateway is allowed
 * to send when it does not know a display name, description, or context
 * window.
 */
export function enrichedModelsResponseBody(): string {
  return JSON.stringify({
    object: "list",
    data: [
      {
        id: "vendor-a/model-one",
        object: "model",
        created: 1753920000,
        owned_by: "gonka",
        name: "Vendor A Model One",
        description: "Long-context flash model.",
        context_length: 400000,
      },
      {
        id: "vendor-b/model-two",
        object: "model",
        created: 0,
        owned_by: "gonka",
        name: null,
        description: null,
        context_length: null,
      },
    ],
  });
}
