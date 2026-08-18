import { QWEN_CODE_SETUP_CONTRACT } from "../constants/contract.js";
import type { GonkagateModel } from "./gonkagate-client.js";

export const MANAGED_PROVIDER_DESCRIPTION =
  "Managed by @gonkagate/qwen-code-setup";

export interface ManagedOpenAiProviderEntry {
  readonly id: string;
  readonly name: string;
  readonly baseUrl: string;
  readonly description: string;
  readonly envKey: string;
  readonly generationConfig?: unknown;
}

/**
 * Builds the managed `modelProviders.openai[]` catalog from exactly what the
 * authenticated `/v1/models` response returned for this run.
 *
 * Only `id` is guaranteed. A missing display `name` falls back to the model id,
 * and a missing model `description` leaves the ownership marker alone, so a
 * gateway that returns id-only entries produces byte-identical writes to the
 * ones this installer has always made.
 */
export function createManagedProviderEntries(
  models: readonly GonkagateModel[],
): ManagedOpenAiProviderEntry[] {
  return models.map((model) => ({
    id: model.id,
    name: `${model.name ?? model.id} via GonkaGate`,
    baseUrl: QWEN_CODE_SETUP_CONTRACT.canonicalBaseUrl,
    description: managedProviderDescription(model),
    envKey: QWEN_CODE_SETUP_CONTRACT.qwenEnvKey,
  }));
}

/**
 * The ownership marker must survive verbatim inside every managed description,
 * because `isManagedProviderEntry` is what lets reruns replace installer-owned
 * entries instead of clobbering a user's own provider.
 */
function managedProviderDescription(model: GonkagateModel): string {
  return model.description === undefined
    ? MANAGED_PROVIDER_DESCRIPTION
    : `${model.description} (${MANAGED_PROVIDER_DESCRIPTION})`;
}

export function isManagedProviderEntry(value: unknown): boolean {
  const entry = toRecord(value);

  return (
    entry.baseUrl === QWEN_CODE_SETUP_CONTRACT.canonicalBaseUrl &&
    entry.envKey === QWEN_CODE_SETUP_CONTRACT.qwenEnvKey &&
    typeof entry.description === "string" &&
    entry.description.includes(MANAGED_PROVIDER_DESCRIPTION)
  );
}

export function hasProviderConflict(
  existing: unknown,
  managed: ManagedOpenAiProviderEntry,
): boolean {
  const entry = toRecord(existing);

  if (entry.id !== managed.id) {
    return false;
  }

  if (isManagedProviderEntry(entry)) {
    return false;
  }

  return (
    entry.baseUrl !== managed.baseUrl ||
    entry.envKey !== managed.envKey ||
    entry.description !== managed.description
  );
}

function toRecord(value: unknown): Record<string, unknown> {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}
