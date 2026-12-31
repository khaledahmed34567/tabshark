# orca-site

Source of the Orca site and its edge worker, served at **https://orca.tabshark.cv** (Arabic and English).

This folder is the site only. The language itself — the engine, the CLI and the language docs — lives in its own repo.

## What is here

| Path | What it is |
| --- | --- |
| `src/` | The generator: `layout.mjs`, one file per page in `pages/`, the lessons in `content/`. |
| `site/assets/` | CSS, JavaScript and images, written by hand and committed. The HTML beside it is generated and is not. |
| `engine/orca-lang.js` | The language, copied from its own repository. `site/assets/js/orca-lang.js` is the same file. |
| `examples/` | The programs the tests run. |
| `tools/bundle.mjs` | The edge worker: `/api/exam`, `/api/cert`, `/api/verify`, `/api/share`, `/api/plan`. |
| `tools/*-tests.mjs` | One test file per subject. |

## Three commands

```bash
npm run build     # the pages
npm test          # every test, a few at a time
npm run ship      # build, bundle and publish; needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
```

Signing in, passwords and lesson progress are answered by the account service at `api.tabshark.cv`. A provider sign-in leaves
with `return=orca` and comes back to `/<lang>/auth/#ticket=...`, where `site/assets/js/ticket.js` finishes it.

## Configuration

Nothing secret is in this folder. Fill these from your environment (see `.env.example`):

- `CF_API_TOKEN` — Cloudflare token that can upload workers and edit the KV namespace.
- `__CF_ZONE_ID__` — the zone the site is served from.
- `__KV_NAMESPACE_ID__` — the KV namespace the worker keeps exam results, certificates and shares in.
- `__TURNSTILE_SITEKEY__` — the public Turnstile site key used on the sign-in and account forms.
- `__SECURITY_INBOX__` — where the security page tells people to report a vulnerability.

The account service (`api.tabshark.cv`) is the identity provider for exams and certificates; the worker verifies every caller against it.
