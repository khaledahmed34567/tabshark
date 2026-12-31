# orca-site

Source of the Orca site and its edge worker, served at **https://orca.tabshark.cv** (Arabic and English).

This folder is the site only. The language itself — the engine, the CLI and the language docs — lives in its own repo.

## What is here

| Path | What it is |
| --- | --- |
| `src/` | The static site generator: pages, layout, per-language copy, lesson rendering. |
| `src/build.mjs` | Builds every page into `site/`. |
| `site/assets/` | CSS, JavaScript and images the pages load. |
| `engine/orca-lang.js` | The language engine the site runs in the browser (playground, lessons, exams). Copy of the engine build. |
| `tools/deploy.mjs` | One command: lessons, book PDFs, build, and upload to Cloudflare. |
| `tools/bundle.mjs` | Bundles the site's edge worker (`/api/exam`, `/api/cert`, `/api/verify`, `/api/share`). |
| `tools/*-tests.mjs` | Engine, exam, formatting and content tests. Run them before a deploy. |

## Build

```bash
node src/build.mjs          # writes the pages into site/
```

The generated HTML is not committed; the build writes it. `site/assets/` is committed because it is hand-written, not generated.

## Deploy

```bash
CF_API_TOKEN=... node tools/deploy.mjs \
  --ar lessons.ar.json --en lessons.en.json \
  --ar-pdf Orca-Complete-Guide-AR.pdf --en-pdf Orca-Complete-Guide-EN.pdf
```

The command renders the lessons, copies the two book PDFs, builds the pages, uploads the worker and the static assets, and prints the number of files it shipped.

## Configuration

Nothing secret is in this folder. Fill these from your environment (see `.env.example`):

- `CF_API_TOKEN` — Cloudflare token that can upload workers and edit the KV namespace.
- `__CF_ZONE_ID__` — the zone the site is served from.
- `__KV_NAMESPACE_ID__` — the KV namespace the worker keeps exam results, certificates and shares in.
- `__TURNSTILE_SITEKEY__` — the public Turnstile site key used on the sign-in and account forms.
- `__SECURITY_INBOX__` — where the security page tells people to report a vulnerability.

The account service (`api.tabshark.cv`) is the identity provider for exams and certificates; the worker verifies every caller against it.

## Tests

```bash
node tools/lang-tests.mjs
node tools/errors-tests.mjs
node tools/exam-tests.mjs
node tools/check-engine.mjs
```
