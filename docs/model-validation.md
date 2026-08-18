# Model Validation

This document records the live model discovery rule for
`@gonkagate/qwen-code-setup`.

## Source Of Truth

The installer has no checked-in user-facing GonkaGate model id list. After
collecting the GonkaGate API key, it must make authenticated
`GET https://api.gonkagate.com/v1/models` with Bearer auth.

The OpenAI-compatible response shape is expected to contain at least:

```json
{
  "data": [{ "id": "provider/model" }]
}
```

The installer deduplicates returned ids, rejects malformed or empty responses
with `validated_models_unavailable`, and uses the remaining live models for:

- the interactive picker
- `--model` validation
- the `--yes` default, which is the first fetched model
- `modelProviders.openai[]` writes
- `model.name`
- install-state managed model metadata

## Optional Catalog Metadata

`id` is the only field the installer requires. A gateway may also return
display metadata:

```json
{
  "data": [
    {
      "id": "provider/model",
      "object": "model",
      "created": 1753920000,
      "owned_by": "gonka",
      "name": "Provider Model",
      "description": "What this model is good at.",
      "context_length": 400000
    }
  ]
}
```

Each of those extra fields may be missing on a gateway that does not publish
them yet, or `null` when the gateway does not know the value. The installer
degrades per field, never per response:

- `name` missing or `null` falls back to the model id, which is what the
  picker and `modelProviders.openai[]` entries have always used.
- `description` missing or `null` is omitted, and the managed provider
  `description` stays exactly the `Managed by @gonkagate/qwen-code-setup`
  ownership marker. When present it is prefixed to that marker, which the
  managed-entry check still matches.
- `context_length` missing or `null` is omitted. It is shown in the picker
  label when present and dropped when not. The installer never substitutes
  `0`, `null`, or a guessed context window, and never writes a context window
  into Qwen Code settings, because the audited `modelProviders.openai[]` entry
  schema has no field for one.
- `context_length` is also read from a camelCase `contextLength`. Any value
  that is not a positive, finite, integral number is treated as absent.
- `object`, `created`, and `owned_by` are ignored.

An id-only response and a fully enriched response therefore install the same
model, against the same provider, with the same transport and the same secret
binding. The two are not byte-identical: `name` and `description` are display
fields that are persisted into `modelProviders.openai[]`, so an enriched
response writes `"DeepSeek V4 Flash 0731 via GonkaGate"` where an id-only one
writes `"deepseek-ai/deepseek-v4-flash-0731 via GonkaGate"`, and prefixes the
catalog description ahead of the ownership marker. Nothing that affects which
model is used or how it is reached differs.

## Default Model

The non-interactive default is `models[0]`: the first entry of the live
response, in response order.

The installer does not rank, sort, score, or prefer models, and carries no
checked-in default model id. GonkaGate changes the default by changing what it
returns first.

## Runtime Rule

Only models returned by authenticated `/v1/models` for the user's key should
appear in the picker or be accepted by `--model`.

The Qwen Code provider catalog under `modelProviders.openai[]` must include the
live fetched model ids for that run, not a static subset. The selected
model controls `model.name`.

Adding or removing a model in the GonkaGate network must not require a
repository change. No checked-in GonkaGate model id list may become the runtime
source of truth.
