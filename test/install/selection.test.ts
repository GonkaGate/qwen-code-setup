import assert from "node:assert/strict";
import test from "node:test";
import { redactedJsonStringify } from "../../src/install/redact.js";
import { selectSetupModel } from "../../src/install/selection.js";
import {
  LIVE_MODELS_WITH_UNKNOWN,
  UNKNOWN_LIVE_MODEL,
} from "./model-fixtures.js";
import { createFakeInstallDependencies } from "./test-deps.js";

const LIVE_MODEL_CATALOG = {
  models: LIVE_MODELS_WITH_UNKNOWN,
  modelIds: LIVE_MODELS_WITH_UNKNOWN.map((model) => model.id),
};

test("--yes selects the first live model after availability", async () => {
  const result = await selectSetupModel(
    { yes: true },
    createFakeInstallDependencies(),
    LIVE_MODEL_CATALOG,
  );

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.selectedModelId, LIVE_MODEL_CATALOG.models[0]?.id);
    assert.equal(result.pickerRendered, false);
  }
});

test("--yes default follows live response order, not a checked-in preference", async () => {
  const reversedModels = [...LIVE_MODELS_WITH_UNKNOWN].reverse();
  const reversed = await selectSetupModel(
    { yes: true },
    createFakeInstallDependencies(),
    {
      models: reversedModels,
      modelIds: reversedModels.map((model) => model.id),
    },
  );

  assert.equal(reversed.ok, true);
  if (reversed.ok) {
    assert.equal(reversed.selectedModelId, reversedModels[0]?.id);
    assert.notEqual(reversed.selectedModelId, LIVE_MODEL_CATALOG.models[0]?.id);
  }
});

test("explicit live model id selects that model after availability", async () => {
  const result = await selectSetupModel(
    { yes: false, modelKey: UNKNOWN_LIVE_MODEL.id },
    createFakeInstallDependencies(),
    LIVE_MODEL_CATALOG,
  );

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.selectedModelId, UNKNOWN_LIVE_MODEL.id);
  }
});

test("interactive picker shows live names and ids", async () => {
  let pickerCalls = 0;
  let renderedChoices: readonly string[] = [];
  const available = await selectSetupModel(
    { yes: false },
    createFakeInstallDependencies({
      prompts: {
        secret: async () => "gp-secret",
        select: async (_message, choices) => {
          pickerCalls += 1;
          renderedChoices = choices;
          return choices[choices.length - 1];
        },
      },
    }),
    LIVE_MODEL_CATALOG,
  );

  assert.equal(available.ok, true);
  assert.equal(pickerCalls, 1);
  assert.ok(
    renderedChoices.includes("Future Network Model (future/network-model)"),
  );
  if (available.ok) {
    assert.equal(available.pickerRendered, true);
    assert.equal(available.selectedModelId, UNKNOWN_LIVE_MODEL.id);
  }
});

test("picker labels use live metadata only when the gateway returned it", async () => {
  const models = [
    {
      id: "vendor-a/model-one",
      name: "Vendor A Model One",
      description: "Long-context flash model.",
      contextLength: 400000,
    },
    { id: "vendor-b/model-two", name: "Vendor B Model Two" },
    { id: "vendor-c/model-three" },
  ];
  let renderedChoices: readonly string[] = [];
  const selected = await selectSetupModel(
    { yes: false },
    createFakeInstallDependencies({
      prompts: {
        secret: async () => "gp-secret",
        select: async (_message, choices) => {
          renderedChoices = choices;
          return choices[0];
        },
      },
    }),
    { models, modelIds: models.map((model) => model.id) },
  );

  assert.deepEqual(renderedChoices, [
    "Vendor A Model One (vendor-a/model-one) - 400,000 token context",
    "Vendor B Model Two (vendor-b/model-two)",
    "vendor-c/model-three",
  ]);
  assert.equal(selected.ok, true);
  if (selected.ok) {
    assert.equal(selected.selectedModelId, "vendor-a/model-one");
  }
});

test("selection rejects unavailable live ids and redacts JSON summaries", async () => {
  const invalid = await selectSetupModel(
    { yes: false, modelKey: "raw/model-id" },
    createFakeInstallDependencies(),
    LIVE_MODEL_CATALOG,
  );
  const selected = await selectSetupModel(
    { yes: false, modelKey: UNKNOWN_LIVE_MODEL.id },
    createFakeInstallDependencies(),
    LIVE_MODEL_CATALOG,
  );

  assert.equal(invalid.ok, false);
  assert.equal(selected.ok, true);

  if (!invalid.ok && selected.ok) {
    assert.equal(invalid.blocker.code, "validated_models_unavailable");
    assert.doesNotMatch(redactedJsonStringify(selected.summary), /gp-/);
    assert.deepEqual(
      selected.summary.availableModels,
      LIVE_MODEL_CATALOG.modelIds,
    );
  }
});
