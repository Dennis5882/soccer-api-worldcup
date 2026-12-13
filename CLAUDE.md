# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Vercel-hosted demo that auto-generates a structural model via the MIDAS CAE API (Gen NX or Civil NX) and runs a structural analysis on it, themed around the 2026 FIFA World Cup. Two frontends share the same backend and client logic:

- **`index.html`** ("Standard") — soccer-ball shape only, fixed workflow.
- **`advance.html`** ("Advance") — adds a shape-picker step (soccer ball, girder bridge, streetlight, pedestrian bridge, billboard, stairs, wind turbine, solar panel) plus a live 3D preview panel and an "API usage score" gamification card.

The web app has no build step, no test suite and no linter — it is intentionally plain HTML/CSS/JS + Node serverless functions. The only npm dependencies are for the Electron desktop build (`express` at runtime, `electron`/`electron-builder` as devDependencies); the Vercel deployment does not use them.

## Commands

- **Run locally**: no dev-server script is defined in `package.json`. Serve the static root with any static file server, e.g. `npx serve -l <port> .`, then open `/index.html` or `/advance.html`. The `/api/*` routes only work when deployed to Vercel (or run via `vercel dev`) since they're serverless functions.
- **Deploy**: `vercel deploy` (per README). Push to GitHub with Vercel connected also auto-deploys.
- **Desktop app (Electron)**: `npm install`, then `npm run electron` to run, `npm run dist:win` to build the NSIS installer into `dist/`. `electron/main.js` starts `server.js` (Express) on `127.0.0.1:4173` — falling back to a free port if 4173 is taken — and opens `advance.html`. `server.js` mounts the `api/*.js` handlers unchanged and serves only `index.html`, `advance.html`, `css/`, `js/`. `.vercelignore` keeps `electron/`, `server.js`, `dist/` out of the Vercel deployment. `/api/geo` returns `null` in Electron (no Vercel header), so language falls back to `navigator.language`.
- **Version bump**: automatic. `.git/hooks/pre-commit` runs `scripts/bump-version.js`, which bumps the patch number in `APP_VERSION`/`APP_UPDATED` (in `js/app.js`) whenever a commit touches `*.html`, `css/`, `js/`, or `api/`. Don't hand-edit those two constants — let the hook do it. Add a matching entry to `CHANGELOG.md` for anything version-worthy.

## Architecture

### Script load order matters
Both HTML entry points load `js/strings.js` → `js/shapes.js` → `js/app.js` (Advance additionally loads `js/advance.js` last). `app.js` and `advance.js` assume the registries from `strings.js`/`shapes.js` already exist as globals — there's no module system.

### Shape registry pattern (client/server mirrored)
Every buildable structure is defined once in `js/shapes.js` (`SHAPES`) and mirrored in `api/generate.js` (`SHAPE_GENERATORS`). Each entry needs matching `*Verts()`/`*Edges()` geometry functions on both sides plus a registry object with `verts()`, `edges()`, `tolBasis()` (support-detection tolerance basis), `metricValue()`, `paramsSchema` (drives the dynamic parameter form), `icon`, and `nameKey`/`descKey` (i18n keys). Adding a new shape means touching both files identically — there is no shared module between client and server (Vercel functions and browser JS ship separately). `index.html`/Standard always hardcodes `currentShapeId = 'soccer'`; only Advance lets the user pick a different id.

### Advance-only features are added by wrapping, never by editing `app.js`
`js/advance.js` extends shared behavior defined in `app.js` by monkey-patching functions after they're loaded, e.g.:
```js
const _advanceGoTo = goTo;
goTo = function(step) { _advanceGoTo(step); /* advance-only side effect */ };
```
This is the established pattern for anything that should apply to Advance but not Standard (live 3D preview panel, API usage score). It guarantees zero regression risk to `index.html` since `app.js` itself is never touched. Follow this pattern for new Advance-only features rather than adding `if (isAdvance)` branches inside `app.js`.

The API-score feature specifically intercepts `window.fetch` (not `generate()`/`runAnalysis()` directly) because those functions don't expose their response data to a wrapper — interception via `res.clone().json()` is required to avoid "body already read" errors against the original caller in `app.js`.

`renderPlot(targetId='plot')` in `app.js` is parameterized so the same renderer can target either the dedicated STEP7 `#plot` div or Advance's `#livePlot` mini panel; it updates both `shape*`-prefixed and `live*`-prefixed metric elements (guarded with `if(el)` so Standard's missing `live*` elements don't throw).

### i18n
`STRINGS` in `js/strings.js` holds 6 languages (`ko`, `en`, `tc`, `ja`, `sc`, `th`) that must stay at **exact key parity** — every language block needs the same set of keys. `t(key)` in `app.js` falls back to `en` then to the raw key if missing. When adding strings, add the same key to all 6 blocks. Language selection priority: saved `localStorage` choice → visitor country via `/api/geo` (reads Vercel's `x-vercel-ip-country` header) → `navigator.language` → `en` default. `LANGS` array in `app.js` is the single place to register a new language.

### Backend (`api/`)
Plain Vercel serverless functions (no framework), each calling `setCors()` and handling `OPTIONS`/`POST` manually:
- **`connect.js`** — validates an API key via `GET {base}/mapikey/verify`. Success requires `keyVerified === true && status === 'connected'`; `status === 'disconnected'` and product-mismatch are distinguished into separate error codes (`disconnected`/`mismatch`/`http`) so the frontend can show precise messages. Note: `data.program` is unreliable when disconnected — don't use it to name the "expected" product in a disconnected-state message; use the user's actual UI selection instead.
- **`generate.js`** — builds the model: `doc/new` (clear) → unit reset → material → section → nodes → beam elements → boundary conditions (auto-detected via `tolBasis`-scaled bottom-node search, or manual node list) → load cases (self-weight or nodal loads) → sets an ISO view via `POST /view/ANGLE {HORIZONTAL:30, VERTICAL:15}`. Every step appends a `{msg, type}` log entry returned to the client; errors from individual MIDAS calls are logged but don't necessarily abort the run.
- **`analyze.js`** — sets units, runs `POST /doc/anal`, then fetches result tables (`REACTIONG`, `DISPLACEMENTG`, `BEAMFORCE`, `BEAMSTRESS`) via `POST /post/table`.
- Shared helpers live in `api/_midas.js` (underscore prefix = not a Vercel route): `MIDAS_BASE` defaults, `resolveBase()`, `setCors()`, `midasFetch()`. A `baseUrl` field from the client request overrides the default (there are no server-side MIDAS credentials/env vars), but `resolveBase()` only accepts `https://*.midasit.com` — the server forwards the user's MAPI-Key to that URL, so an open allowlist would make the public deployment an SSRF/open proxy. Rejections return `code: 'baseurl'` (connect shows the `connBadBaseUrl` string).
- `midasFetch()` throws `HTTP <status> (non-JSON response)` for non-JSON bodies and adds `error.message` to non-2xx JSON bodies, so handlers keep checking `res?.error`.
- `generate.js` rejects count params outside `COUNT_LIMITS` (`numSpans` ≤ 50, `stepCount` ≤ 100) and models over `MAX_NODES` (2000) or with non-numeric coordinates. Keep these in step with the `min`/`max` in `js/shapes.js` `paramsSchema`, which `getShapeParams()` clamps to on the client. Validation failures return `logs` so the client log box shows them.
- `analyze.js` queries results with the LC names sent at generation time (`generatedLCNames` in `app.js`), not the current UI names.

### Persistence
API key/base URL/product are saved to `localStorage` (`wizApiKey`, `wizBaseUrl`, `wizProduct`) and restored on load via `restoreSavedKey()`/cleared via `clearSavedKey()` in `js/app.js`. Language choice is saved under `wizLang`.

### Version/changelog
`APP_VERSION`/`APP_UPDATED` constants in `js/app.js` are the single source of truth for the version shown in both HTML headers (`fillTokens()` substitutes `{ver}`/`{date}` tokens). `CHANGELOG.md` tracks the human-readable history — add an entry when the version is meaningfully bumped.

### Legacy file
`midas_soccer_wizard_MULTI Front-end.html` is the pre-refactor monolithic version (before CSS/i18n/logic were split into `css/style.css` / `js/strings.js` / `js/app.js`, see `CHANGELOG.md` v2.1.0). It is not referenced by `vercel.json` or any script and is not part of the deployed app — treat it as historical reference only, not a file to edit.
