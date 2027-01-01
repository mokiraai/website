# Model map data

The source for `/learn/model-map/`: a sourced catalog of AI labs and the models they have released.

- `data/labs/<lab-id>.json`: one file per lab. Format and rules are in `SCHEMA.md`.
- `data/ranking.json`: the editorial order of prominence behind the map's World view and "Top N" control.
- `build.mjs`: checks every entry, links declared lineage, and writes `public/model-map/data.json` and `public/model-map/poster.svg`.

The page itself is `src/pages/learn/model-map/index.astro`; its script and styles are in `public/model-map/`.

## Updating

1. Edit or add a file in `data/labs/`.
2. Run `npm run model-map`. It prints counts, warnings and errors.
3. Commit the data file together with the regenerated `public/model-map/data.json` and `poster.svg`.

## Rules

- Every model needs a `source` URL. Set `"verified": false` when the source has not been opened and checked.
- `derived_from` is only for lineage the lab itself declares. Rumoured distillation is never recorded.
- One entry per publicly named model; sizes and snapshots go in `variants`.
