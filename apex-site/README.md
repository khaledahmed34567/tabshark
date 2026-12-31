# Apex site

The code behind **apex.tabshark.cv**: the Apex API, the site pages, the docs and the console.

Everything runs as one Cloudflare Worker. There is no build server, no database server and no framework: the Worker answers every request itself and talks to Turso over HTTPS.

## Files

| File | What it is |
| --- | --- |
| `worker.mjs` | The Worker: API routes under `/v1`, the Apex site pages, the signed file links, the certificate check. |
| `apex-pages.mjs` | Generated. The Apex pages (home, docs, console, privacy, terms, sign-in, verify) as HTML strings. |
| `docs.mjs` | Generated. The older docs routes kept for `api.orca.tabshark.cv`. |
| `assets.mjs` | Generated. The logo, favicons and the font files as base64, served from `/assets/apex/...`. |
| `schema.sql` | The Turso schema: accounts, projects, keys, rows, files, certificates, TOTP. Run it once on a fresh database. |
| `build/` | The scripts that generate `docs.mjs` and `apex-pages.mjs` from the content files. |
| `test/harness.mjs` | The API test harness. |

Generated files are committed so the Worker can be deployed without running the build.

## Secrets

**No secret is stored in this repository.** The Worker reads everything it needs from its own environment:

`DB`, `TURSO_URL`, `TURSO_TOKEN`, `ACCOUNTS_URL`, `ELEVATE_KEY`, `CERT_ADMIN`, `CONFIG`, `PAID_PLANS`, `BOOTSTRAP`

`BOOTSTRAP` is only needed for the first schema run and is deleted afterwards. The rest are set once as Worker secrets.

## Deploy

You need a Cloudflare API token with **Workers Scripts: Edit** on the account, and the Worker already created (here: `orca-api`).

```bash
ACCOUNT=<cloudflare account id>
TOKEN=<cloudflare api token>

# metadata: the environment variables and the KV binding, without secrets
cat > /tmp/meta.json <<'JSON'
{
  "main_module": "worker.mjs",
  "compatibility_date": "2026-01-01",
  "bindings": [
    { "type": "plain_text", "name": "ACCOUNTS_URL", "text": "https://accounts.example" },
    { "type": "plain_text", "name": "PAID_PLANS", "text": "on" },
    { "type": "kv_namespace", "name": "CONFIG", "namespace_id": "<kv namespace id>" }
  ]
}
JSON

curl -X PUT \
  -H "Authorization: Bearer $TOKEN" \
  -F "metadata=@/tmp/meta.json;type=application/json" \
  -F "worker.mjs=@worker.mjs;type=application/javascript+module" \
  -F "docs.mjs=@docs.mjs;type=application/javascript+module" \
  -F "assets.mjs=@assets.mjs;type=application/javascript+module" \
  -F "apex-pages.mjs=@apex-pages.mjs;type=application/javascript+module" \
  "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/workers/scripts/orca-api"
```

With Wrangler the same thing is a `wrangler.toml` with `main = "worker.mjs"`, the extra modules listed under `rules`, and `wrangler deploy`.

Secrets are set once and survive a deploy:

```bash
echo "<value>" | npx wrangler secret put TURSO_TOKEN --name orca-api
```

The domain is attached as a Worker Custom Domain (`apex.tabshark.cv`), not a route:

```bash
curl -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/workers/domains" \
  -d '{"environment":"production","hostname":"apex.tabshark.cv","service":"orca-api","zone_id":"<zone id>"}'
```

## Rebuild the pages

```bash
python3 build/build.py      # docs.mjs  (fetches the page shell from the live site)
python3 build/apex_site.py  # apex-pages.mjs
node --check docs.mjs apex-pages.mjs
```

Then deploy again with the command above.

## Database

```bash
turso db shell <database> < schema.sql
```

## Notes

- `assets.mjs` embeds the Diodrum Arabic webfonts. Check the font licence covers web use before publishing this repo or the site.
- The site blocks text and image selection and the context menu, but leaves code blocks copyable. That is deliberate.
- Code blocks are always `dir="ltr"` with `text-align: left`, even inside the Arabic pages.
