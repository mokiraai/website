# Model map data schema

One JSON file per lab in `data/labs/<lab-id>.json`. The site is generated from these files; nothing else is hand-edited.

## Principles

1. **Facts only.** Every model entry carries a `source` URL (official announcement, model card, docs page, or paper). If no source could be confirmed, set `"source": null` and `"verified": false`. Never invent a URL.
2. **Lineage only when declared.** `derived_from` is used only when the lab itself (or the model card / paper) states the base model: fine-tunes, distillations, merges, declared initialisations. Suspected or rumoured lineage is never recorded.
3. **One entry per publicly named model.** Named tiers count (Pro, Mini, Flash, Haiku, Turbo…). Dated API snapshots, quantisations and parameter-size variants of one release do not: list sizes in `variants`.

## Lab file

```json
{
  "id": "zhipu",                      // kebab-case, unique, matches filename
  "name": "Zhipu AI (Z.ai)",
  "country": "CN",                    // ISO 3166-1 alpha-2 of headquarters
  "founded": 2019,                    // year, or null
  "kind": "company",                  // company | academic | nonprofit | government | community
  "parent": null,                     // parent organisation name, or null (e.g. "Alphabet")
  "url": "https://z.ai",
  "families": [ Family, ... ]
}
```

## Family

A named product line or research series (GPT, Claude, Gemini, Llama, Imagen, Whisper…). A one-off model is a family with one model.

```json
{
  "id": "glm",                        // kebab-case, unique within the lab
  "name": "GLM",
  "modality": "language",             // see list below
  "models": [ Model, ... ]            // oldest first
}
```

`modality` (by primary output / purpose):
`language` (LLMs, including multimodal-input chat models) · `code` · `image` · `video` · `audio` (speech, TTS, STT, music) · `embedding` (embeddings, rerankers) · `vision` (perception: CLIP, SAM, detection) · `3d` · `world` (world models, robotics, VLA, agents/RL) · `science` (protein, weather, materials, maths)

## Model

```json
{
  "id": "glm-4-5",                    // kebab-case, unique within the lab
  "name": "GLM-4.5",
  "released": "2025-07-28",           // YYYY-MM-DD, YYYY-MM or YYYY; first public release/announcement/paper
  "status": "legacy",                 // see list below
  "open_weights": true,               // weights publicly downloadable
  "variants": ["GLM-4.5-Air"],        // optional: sizes / minor variants folded into this entry
  "notes": "One plain sentence: what it is or why it matters.",
  "source": "https://…",              // or null
  "verified": true,                   // true only if the source was actually seen and supports name + date
  "derived_from": [                   // optional; declared lineage only
    {
      "lab": "Meta",                  // lab name as commonly written
      "name": "Llama 3.1 8B",         // base model name
      "relation": "fine-tune",        // fine-tune | distillation | merge | initialised-from | architecture
      "source": "https://…"           // where the lab declares it
    }
  ]
}
```

### Optional model facts

All optional. Leave a field out when it is not stated by the lab; never estimate.

```json
{
  "license": "apache-2.0",            // SPDX id where one exists, else the licence's own name; open-weight models only
  "parameters": "7.24B",              // total parameters of the main release, as the lab or model card states it
  "context_window": 200000,           // maximum input context in tokens (language and code models)
  "inputs": ["text", "image"],        // what the model accepts: text | image | audio | video | 3d | action | other
  "outputs": ["text"],                // what it produces: text | image | audio | video | 3d | embedding | action | other
  "access": [                         // where it can be obtained today; omit for retired and research-only models
    { "kind": "weights", "label": "Hugging Face", "url": "https://…" }   // kind: api | weights | app
  ],
  "retired_on": "2024-07-21",         // date it was shut down or withdrawn; retired models only
  "facts_source": "https://…"         // page these facts came from, when it is not `source`
}
```

`status`:
- `active`: current, available today
- `preview`: announced or in limited preview, not generally available
- `legacy`: superseded but still obtainable (API or weights)
- `retired`: shut down, withdrawn or no longer served
- `research`: described in a paper or demo, never released as a product or weights

Successor order inside a family is implied by `released`; do not use `derived_from` for plain version succession.
