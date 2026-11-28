# Mokira platform site

The Mokira platform marketing page and the App Store preview, built with [Astro](https://astro.build) as a static site.

| Path | Page |
|---|---|
| `/` | Platform page — `src/pages/index.astro` |
| `/store/` | App Store preview — `src/pages/store/index.astro` |

## Layout

- `src/layouts/Base.astro`: shared `<head>`: meta tags, the dark theme, fonts
- `src/components/platform/`: one component per section of the platform page
- `src/components/store/`: the store's menubar and window
- `src/styles/`: each page's stylesheet
- `src/scripts/`: page behaviour: `platform.js` (menu, reveals, composer), `apeko.js` (the mouse), `store.js` (the store's data and hash routes)

## Commands

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # writes dist/
npm run preview   # serves dist/
```

## Deploying to Vercel

Import the repository in Vercel. It detects Astro and uses `npm run build` with `dist/` as the output directory, so no extra configuration is needed.
