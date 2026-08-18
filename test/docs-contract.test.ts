import test from "node:test";
import { PRD_INSTALL_BLOCKER_CODES } from "../src/install/contracts/blockers.js";
import {
  assertMatchesAll,
  assertMatchesNone,
  readText,
} from "./contract-helpers.js";

test("README states the intended package and honest shipped runtime status", () => {
  const readme = readText("README.md");

  assertMatchesAll(readme, [
    /@gonkagate\/qwen-code-setup/,
    /npx @gonkagate\/qwen-code-setup/,
    /runtime is implemented/i,
    /managed Qwen Code settings/i,
    /Qwen Code/i,
    /modelProviders\.openai\[\]/,
    /\/v1\/models/,
    /security\.auth\.selectedType = "openai"/,
    /model\.name/,
    /settings\.env\.GONKAGATE_API_KEY/,
    /GONKAGATE_API_KEY/,
    /--api-key-stdin/,
  ]);
});

test("AGENTS captures current repository truth and validation command", () => {
  const agents = readText("AGENTS.md");

  assertMatchesAll(agents, [
    /qwen-code-setup/,
    /@gonkagate\/qwen-code-setup/,
    /Qwen Code installer runtime is implemented/,
    /@qwen-code\/qwen-code`\s+`0\.18\.0/,
    /settings\.env\.GONKAGATE_API_KEY/,
    /modelProviders` is currently marked with `replace` merge semantics/,
    /\.agents\/skills\//,
    /\.claude\/skills\//,
    /npm run ci/,
  ]);
});

test("product spec preserves Qwen-specific runtime contract", () => {
  const spec = readText("docs/specs/qwen-code-setup-prd/spec.md");

  assertMatchesAll(spec, [
    /Product contract for the first real/,
    /settings\.env\.GONKAGATE_API_KEY/,
    /GET https:\/\/api\.gonkagate\.com\/v1\/models/,
    /Project Scope/,
    /Durable Verification/,
    /Current-Session Verification/,
    /--verify-live/,
    /modelProviders\.openai\[\]/,
    /security\.auth\.selectedType = "openai"/,
    /envKey/,
    /`qwen auth` has been removed/,
    /live GonkaGate model catalog/,
    /validated_models_unavailable/,
    /stable version `0\.18\.0`/,
    /QWEN_CODE_SYSTEM_DEFAULTS_PATH/,
    /project `modelProviders` would hide/,
    /This PRD declares no fixed set of required GonkaGate model ids/,
    /the v1 default model is `models\[0\]` in live response order/,
    /Optional Catalog Metadata/,
    /`context_length` is also accepted as camelCase `contextLength`/,
  ]);

  assertMatchesNone(spec, [
    /The v1 required GonkaGate models are/,
    /The v1 supported model set is exactly/,
    /Curated Model Policy/,
  ]);
});

test("compatibility audit notes record current Qwen drift and implications", () => {
  const audit = readText("docs/qwen-compatibility-audit.md");

  assertMatchesAll(audit, [
    /^`CONCERNS`/m,
    /@qwen-code\/qwen-code`\s+`0\.18\.0`/,
    /tag commit: `a7b8a3655c73c14dde99ab7138a566885e31c68f`/,
    /modelProviders`.*`replace` merge semantics/,
    /settings\.env` is loaded into `process\.env` only as the lowest-priority/,
    /No GonkaGate API key, raw `\.env`, raw settings secret, bearer header/,
    /Project-scope writes must not write `modelProviders` or secrets into\s+repository files/,
  ]);
});

test("security docs forbid unsafe secret paths", () => {
  const security = readText("docs/security.md");

  assertMatchesAll(security, [
    /never print the GonkaGate `gp-\.\.\.` key/,
    /never accept secrets through a plain `--api-key` flag/,
    /never store the secret in repository-local files/,
    /GONKAGATE_API_KEY/,
    /--api-key-stdin/,
    /Qwen Code Secret Storage/,
    /settings\.env\.GONKAGATE_API_KEY/,
  ]);
});

test("model validation docs require authenticated live model discovery", () => {
  const modelValidation = readText("docs/model-validation.md");

  assertMatchesAll(modelValidation, [
    /authenticated\s+`GET https:\/\/api\.gonkagate\.com\/v1\/models`/,
    /https:\/\/api\.gonkagate\.com\/v1\/models/,
    /validated_models_unavailable/,
    /modelProviders\.openai\[\]/,
    /first fetched model/,
    /No checked-in GonkaGate model id list/,
    /`--model`/,
    /`id` is the only field the installer requires/,
    /`name` missing or `null` falls back to the model id/,
    /`description` missing or `null` is omitted/,
    /`context_length` missing or `null` is omitted/,
    /camelCase `contextLength`/,
    /never substitutes\s+`0`, `null`, or a guessed context window/,
    /The non-interactive default is `models\[0\]`/,
  ]);
});

test("AGENTS pins the live-catalog invariants the installer depends on", () => {
  const agents = readText("AGENTS.md");

  assertMatchesAll(agents, [
    /no checked-in GonkaGate model id list may become the runtime source of truth/,
    /no checked-in default, recommended, or required model id may exist/,
    /`models\[0\]` in live response order/,
    /must not rank, sort, or prefer models client-side/,
    /`id` is the only `\/v1\/models` field the installer may require/,
    /no context window may be written into Qwen Code settings/,
  ]);
});

test("troubleshooting docs cover every stable PRD blocker code", () => {
  const troubleshooting = readText("docs/troubleshooting.md");

  for (const code of PRD_INSTALL_BLOCKER_CODES) {
    assertMatchesAll(troubleshooting, [new RegExp(`\`${code}\``)]);
  }
});
