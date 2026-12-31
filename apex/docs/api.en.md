# Apex API

Made from `apex-api/definition.mjs` by `npm run build`. Do not edit by hand.

For students who hold the TabShark student pass. Powered by TabShark.

Address: https://apex.tabshark.cv

## Rows

The heart of Apex. A table is made by the first row you put in it.

### Add a row

`POST /v1/rows`

Puts one JSON object in a table and gives it an id. The table is made if it is new.

It needs: Your key

In the body:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.
- `row` (object, required): Your fields. Up to 8 KB as JSON with the student pass.

```bash
curl -X POST "https://apex.tabshark.cv/v1/rows" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"table":"notes","row":{"title":"first note","done":false}}'
```

201:

```json
{
  "ok": true,
  "id": "row_1f9c2a7b4d8e3a6c0b",
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": false,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_table`, `row_too_large`, `table_full`, `table_limit`, `storage_full`

### A table as a CSV file

`GET /v1/rows/{table}.csv`

The whole table as a file that opens in Excel and Google Sheets. It counts as one read.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.

```bash
curl "https://apex.tabshark.cv/v1/rows/notes.csv" \
  -H "x-api-key: YOUR_KEY"
```

200:

```csv
title,done,_id,_created,_updated
first note,false,row_1f9c2a7b4d8e3a6c0b,2026-12-31T10:13:20.000Z,2026-12-31T10:13:20.000Z
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`

### Read a table

`GET /v1/rows/{table}`

Rows of one table, in pages. When next is not null, send it back as after for the next page.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.

After the ?:

- `limit` (number): Rows in one page, 200 unless you say, up to 1000.
- `after` (text): The next you got from the page before.

```bash
curl "https://apex.tabshark.cv/v1/rows/notes" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "rows": [
    {
      "_id": "row_1f9c2a7b4d8e3a6c0b",
      "title": "first note",
      "done": false,
      "_created": 1798700000000,
      "_updated": 1798700000000
    }
  ],
  "next": null
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`

### Find rows

`POST /v1/rows/{table}:where`

Rows where every field you send is equal to its value. limit and after work here too.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.

After the ?:

- `limit` (number): Rows in one page.
- `after` (text): The next you got from the page before.

In the body:

- `match` (object, required): Field and value pairs: texts, numbers, true, false or null.

```bash
curl -X POST "https://apex.tabshark.cv/v1/rows/notes:where" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"match":{"done":false}}'
```

200:

```json
{
  "ok": true,
  "rows": [
    {
      "_id": "row_1f9c2a7b4d8e3a6c0b",
      "title": "first note",
      "done": false,
      "_created": 1798700000000,
      "_updated": 1798700000000
    }
  ],
  "next": null
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_table`, `bad_field`

### Count rows

`GET /v1/rows/{table}:count`

How many rows the table holds.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.

```bash
curl "https://apex.tabshark.cv/v1/rows/notes:count" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "table": "notes",
  "count": 12
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`

### Read one row

`GET /v1/rows/{table}/{id}`

One row by its id.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.
- `id` (text, required): The row's id, row_...

```bash
curl "https://apex.tabshark.cv/v1/rows/notes/row_1f9c2a7b4d8e3a6c0b" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": false,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`, `not_found`

### Change a row

`PATCH /v1/rows/{table}/{id}`

Changes the fields you send and keeps the rest.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.
- `id` (text, required): The row's id.

In the body:

- `patch` (object, required): The fields to change.

```bash
curl -X PATCH "https://apex.tabshark.cv/v1/rows/notes/row_1f9c2a7b4d8e3a6c0b" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"patch":{"done":true}}'
```

200:

```json
{
  "ok": true,
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": true,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_table`, `not_found`, `row_too_large`, `storage_full`

### Delete a row

`DELETE /v1/rows/{table}/{id}`

Removes the row and gives its storage back. There is no undo.

It needs: Your key

In the address:

- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.
- `id` (text, required): The row's id.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/rows/notes/row_1f9c2a7b4d8e3a6c0b" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`, `not_found`

## Images

png, jpeg, webp or gif, up to 512 KB each. The bytes travel as base64 inside JSON.

### Upload an image

`POST /v1/files`

The type is checked against the image's own first bytes, so a renamed file is refused.

It needs: Your key

In the body:

- `name` (text): A file name, up to 80 letters.
- `mime` (text, required): image/png, image/jpeg, image/webp or image/gif.
- `data` (text, required): The image as base64.

```bash
curl -X POST "https://apex.tabshark.cv/v1/files" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"name":"logo.png","mime":"image/png","data":"iVBORw0KGgo..."}'
```

201:

```json
{
  "ok": true,
  "file": {
    "id": "file_5b1d0c9e7a42",
    "name": "logo.png",
    "mime": "image/png",
    "bytes": 20480,
    "created_at": 1798700000000
  }
}
```

Errors: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_type`, `bad_image`, `image_too_large`, `storage_full`

### List images

`GET /v1/files`

The newest 200 images of the project.

It needs: Your key

```bash
curl "https://apex.tabshark.cv/v1/files" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "files": [
    {
      "id": "file_5b1d0c9e7a42",
      "name": "logo.png",
      "mime": "image/png",
      "bytes": 20480,
      "created_at": 1798700000000
    }
  ],
  "limit_bytes": 524288
}
```

Errors: `unauthorized`, `rate_limited`

### One image's details

`GET /v1/files/{id}`

Its name, type, size and date. Not the picture itself.

It needs: Your key

In the address:

- `id` (text, required): The image's id, file_...

```bash
curl "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "file": {
    "id": "file_5b1d0c9e7a42",
    "name": "logo.png",
    "mime": "image/png",
    "bytes": 20480,
    "created_at": 1798700000000
  }
}
```

Errors: `unauthorized`, `rate_limited`, `not_found`

### Get a link to show it

`POST /v1/files/{id}:link`

A signed link that works for 15 minutes without a key. Put it in an img tag. Whoever holds it sees the image until it ends.

It needs: Your key

In the address:

- `id` (text, required): The image's id.

```bash
curl -X POST "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42:link" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "url": "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42/raw?exp=1798700900&sig=...",
  "expires_at": 1798700900000
}
```

Errors: `unauthorized`, `rate_limited`, `not_found`

### Delete an image

`DELETE /v1/files/{id}`

Removes it and gives its storage back.

It needs: Your key

In the address:

- `id` (text, required): The image's id.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

Errors: `unauthorized`, `rate_limited`, `not_found`

## Your key

What the key opens and how much of the day is left.

### Who is this key

`GET /v1/me`

The project, the key's name and the limits that really apply to it.

It needs: Your key

```bash
curl "https://apex.tabshark.cv/v1/me" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "key": {
    "id": "key_77b0",
    "name": "default",
    "prefix": "apex_live_3k9x0a"
  },
  "plan": "plus",
  "tier": "plus",
  "limits": {
    "per_minute": 300,
    "reads_per_day": 50000,
    "writes_per_day": 10000,
    "row_bytes": 8192,
    "rows_per_table": 20000,
    "tables_per_project": 50,
    "projects_per_account": 10,
    "keys_per_project": 10,
    "storage_bytes_per_account": 52428800
  }
}
```

Errors: `unauthorized`, `rate_limited`

### Today's usage

`GET /v1/usage`

Reads, writes and storage so far. The day turns at midnight UTC.

It needs: Your key

```bash
curl "https://apex.tabshark.cv/v1/usage" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "day": "2027-01-01",
  "reads_today": 120,
  "writes_today": 14,
  "reads_limit": 50000,
  "writes_limit": 10000,
  "storage_used_bytes": 20480,
  "storage_limit_bytes": 52428800,
  "plan": "plus",
  "tier": "plus",
  "tables": 3,
  "rows": 210
}
```

Errors: `unauthorized`, `rate_limited`

## Open to everyone

No key and no sign-in.

### The limits

`GET /v1/plans`

The numbers of the student pass, and the ones that stay after it ends.

It needs: Nothing

```bash
curl "https://apex.tabshark.cv/v1/plans"
```

200:

```json
{
  "ok": true,
  "plans": [
    {
      "id": "student",
      "name": "Student pass",
      "for": "students",
      "limits": {
        "per_minute": 300,
        "reads_per_day": 50000,
        "writes_per_day": 10000,
        "row_bytes": 8192,
        "rows_per_table": 20000,
        "tables_per_project": 50,
        "projects_per_account": 10,
        "keys_per_project": 10,
        "storage_bytes_per_account": 52428800
      }
    }
  ],
  "note": "..."
}
```

### Check a certificate

`GET /v1/certificates/{id}`

The name, the course, the date and whether it still stands.

It needs: Nothing

In the address:

- `id` (text, required): The number printed on the certificate.

```bash
curl "https://apex.tabshark.cv/v1/certificates/ORCA-2026-XXXXXXXX"
```

200:

```json
{
  "ok": true,
  "certificate": {
    "name": "Student Name",
    "course": "Orca",
    "issued_on": "2026-06-18",
    "status": "valid",
    "issuer": "Orca — TabShark"
  }
}
```

Errors: `not_found`, `rate_limited`

### Is it up

`GET /health`

Answers when the service answers.

It needs: Nothing

```bash
curl "https://apex.tabshark.cv/health"
```

200:

```json
{
  "ok": true,
  "version": "2.0.0"
}
```

## Signing in

What the sign-in page calls. The session is your TabShark sign-in, sent as Authorization: Bearer.

### Finish a sign-in

`POST /v1/signin`

Trades the one-time ticket that GitHub, Google, LinkedIn or Discord brought back for a session. There is no password on Apex.

It needs: Nothing

In the body:

- `ticket` (text, required): The ticket from the address. It works once, for two minutes.
- `device` (text): A name your browser made for itself, 16 to 64 letters or digits. The answer then carries its device_token.
- `proof` (text): Only for a ticket the TabShark app made: the secret it was made for.

```bash
curl -X POST "https://apex.tabshark.cv/v1/signin" \
  -H "content-type: application/json" \
  -d '{"ticket":"..."}'
```

200:

```json
{
  "ok": true,
  "session": {
    "idToken": "...",
    "refreshToken": "...",
    "expires_in": 3600,
    "email": "student@example.com",
    "name": "Student",
    "device_token": "..."
  },
  "elevated": "...",
  "scope": "signin",
  "expires_in": 600
}
```

Errors: `bad_request`, `bad_json`, `too_large`, `signin_expired`, `rate_limited`, `accounts_unavailable`

### Where this account stands

`GET /v1/session`

Whether the student pass is live, the terms are accepted and two-factor is on.

It needs: Your session

```bash
curl "https://apex.tabshark.cv/v1/session" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "email": "student@example.com",
  "student": true,
  "student_until": "2027-05-01T00:00:00.000Z",
  "plan_unavailable": false,
  "terms_accepted": true,
  "terms_version": "2027-01-01",
  "two_factor": true,
  "scope": "view",
  "projects": 2,
  "limits": {
    "per_minute": 300,
    "reads_per_day": 50000,
    "writes_per_day": 10000,
    "row_bytes": 8192,
    "rows_per_table": 20000,
    "tables_per_project": 50,
    "projects_per_account": 10,
    "keys_per_project": 10,
    "storage_bytes_per_account": 52428800
  }
}
```

Errors: `unauthorized`, `accounts_unavailable`

### The terms

`GET /v1/terms`

Whether this account accepted them, and when.

It needs: Your session

```bash
curl "https://apex.tabshark.cv/v1/terms" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "terms_version": "2027-01-01",
  "accepted": true,
  "accepted_at": 1798700000000
}
```

Errors: `unauthorized`, `accounts_unavailable`

### Accept the terms

`POST /v1/terms`

Records the account, the version and the time.

It needs: Your session

In the body:

- `accept` (true, required): Must be true.

```bash
curl -X POST "https://apex.tabshark.cv/v1/terms" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"accept":true}'
```

200:

```json
{
  "ok": true,
  "terms_version": "2027-01-01",
  "accepted": true,
  "accepted_at": 1798700000000
}
```

Errors: `unauthorized`, `accounts_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_accepted`

### Two-factor state

`GET /v1/totp`

Whether it is on, and how many recovery codes are left.

It needs: Your session

```bash
curl "https://apex.tabshark.cv/v1/totp" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "enrolled": true,
  "recovery_codes_left": 9
}
```

Errors: `unauthorized`, `accounts_unavailable`

### Pair an authenticator

`POST /v1/totp:start`

A new secret for the authenticator app. Needs a sign-in from the last ten minutes.

It needs: Your session

```bash
curl -X POST "https://apex.tabshark.cv/v1/totp:start" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "secret": "JBSWY3DPEHPK3PXP",
  "otpauth_uri": "otpauth://totp/...",
  "digits": 6,
  "period": 30,
  "algorithm": "SHA1"
}
```

Errors: `unauthorized`, `accounts_unavailable`, `terms_required`, `signin_required`, `already_enrolled`

### Turn it on

`POST /v1/totp:confirm`

The first six digits turn it on. The recovery codes are shown this once.

It needs: Your session

In the body:

- `code` (text, required): The six digits.

```bash
curl -X POST "https://apex.tabshark.cv/v1/totp:confirm" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"code":"123456"}'
```

200:

```json
{
  "ok": true,
  "recovery_codes": [
    "ABCD-EFGH"
  ],
  "elevated": "...",
  "scope": "full",
  "expires_in": 600,
  "expires_at": 1798700600000,
  "view": "...",
  "view_expires_in": 43200
}
```

Errors: `unauthorized`, `accounts_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_started`, `already_enrolled`, `signin_required`, `code_not_accepted`, `otp_locked`

### Open the dashboard

`POST /v1/totp:verify`

Opens the dashboard for twelve hours, and keys and deletes for ten minutes.

It needs: Your session

In the body:

- `code` (text): The six digits.
- `recovery_code` (text): Or a recovery code. Each works once.

```bash
curl -X POST "https://apex.tabshark.cv/v1/totp:verify" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"code":"123456"}'
```

200:

```json
{
  "ok": true,
  "recovery_codes_left": 9,
  "elevated": "...",
  "scope": "full",
  "expires_in": 600,
  "expires_at": 1798700600000,
  "view": "...",
  "view_expires_in": 43200
}
```

Errors: `unauthorized`, `accounts_unavailable`, `bad_request`, `bad_json`, `too_large`, `terms_required`, `totp_not_set_up`, `code_not_accepted`, `otp_locked`

## Projects and keys

The dashboard's own calls. Making and deleting ask for a fresh authenticator code.

### Your projects

`GET /v1/projects`

Each project with its keys, tables, rows and bytes.

It needs: Your session, dashboard open

```bash
curl "https://apex.tabshark.cv/v1/projects" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "projects": [
    {
      "id": "prj_9a1c",
      "name": "my-project",
      "created_at": 1798700000000,
      "storage_bytes": 2048,
      "keys": 1,
      "tables": 2,
      "rows": 40
    }
  ],
  "storage_used_bytes": 2048,
  "storage_limit_bytes": 52428800
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`

### Make a project

`POST /v1/projects`

Comes with its first key. The key is shown once.

It needs: Your session and a fresh code, and a live student pass

In the body:

- `name` (text, required): A letter, then letters, digits, spaces, _ or -, up to 40.

```bash
curl -X POST "https://apex.tabshark.cv/v1/projects" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"name":"my-project"}'
```

201:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project",
    "created_at": 1798700000000,
    "storage_bytes": 0
  },
  "key": {
    "id": "key_77b0",
    "key": "apex_live_...",
    "prefix": "apex_live_3k9x0a",
    "name": "default",
    "created_at": 1798700000000
  },
  "note": "The key is shown once. Save it now; only its prefix is kept."
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `project_limit`, `name_taken`

### Delete a project

`DELETE /v1/projects/{id}`

Its rows, images and keys go with it. There is no undo.

It needs: Your session and a fresh code

In the address:

- `id` (text, required): The project's id, prj_...

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/projects/prj_9a1c" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "deleted": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  }
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### Your keys

`GET /v1/keys`

Only the first letters of a key are kept, with its dates.

It needs: Your session, dashboard open

After the ?:

- `project` (text): Only this project's keys.

```bash
curl "https://apex.tabshark.cv/v1/keys" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "keys": [
    {
      "id": "key_77b0",
      "name": "default",
      "prefix": "apex_live_3k9x0a",
      "created_at": 1798700000000,
      "last_used_at": null,
      "revoked_at": null,
      "project_id": "prj_9a1c",
      "project_name": "my-project"
    }
  ]
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`

### Make a key

`POST /v1/keys`

Another key for the same project: one for each place that uses it.

It needs: Your session and a fresh code, and a live student pass

In the body:

- `project` (text): The project's id. Your first project if you leave it out.
- `name` (text): Where the key lives, like laptop.

```bash
curl -X POST "https://apex.tabshark.cv/v1/keys" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","name":"laptop"}'
```

201:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "key": {
    "id": "key_78c1",
    "key": "apex_live_...",
    "prefix": "apex_live_8d2k1m",
    "name": "laptop",
    "created_at": 1798700000000
  },
  "note": "The key is shown once. Save it now; only its prefix is kept."
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `no_project`, `key_limit`

### Stop a key

`DELETE /v1/keys/{id}`

It stops on the next call. The rows stay.

It needs: Your session and a fresh code

In the address:

- `id` (text, required): The key's id, key_...

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/keys/key_77b0" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "revoked": true,
  "already": false,
  "key": {
    "id": "key_77b0",
    "name": "default",
    "project_id": "prj_9a1c"
  }
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`

## Dashboard data

The same rows and images, seen by the signed-in student who owns them.

### Everything at a glance

`GET /v1/console`

Projects, tables, storage, and fourteen days of reads and writes.

It needs: Your session, dashboard open

```bash
curl "https://apex.tabshark.cv/v1/console" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "email": "student@example.com",
  "student": true,
  "limits": {
    "per_minute": 300,
    "reads_per_day": 50000,
    "writes_per_day": 10000,
    "row_bytes": 8192,
    "rows_per_table": 20000,
    "tables_per_project": 50,
    "projects_per_account": 10,
    "keys_per_project": 10,
    "storage_bytes_per_account": 52428800
  },
  "plan": "plus",
  "days": [
    "2027-01-01"
  ],
  "storage": {
    "used": 2048,
    "limit": 52428800
  },
  "projects": [
    {
      "id": "prj_9a1c",
      "name": "my-project",
      "storage_bytes": 2048,
      "created_at": 1798700000000,
      "keys": 1,
      "last_used_at": null,
      "files": 0,
      "tables": [
        {
          "name": "notes",
          "rows": 40,
          "bytes": 2048,
          "updated_at": 1798700000000
        }
      ],
      "reads": [
        120
      ],
      "writes": [
        14
      ]
    }
  ]
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`

### Look through a table

`GET /v1/console/rows`

Newest first, with a text search across the row.

It needs: Your session, dashboard open

After the ?:

- `project` (text, required): The project's id.
- `table` (text, required): The table's name.
- `q` (text): Text to look for.
- `order` (text): newest or oldest.
- `limit` (number): Up to 200, 50 unless you say.
- `offset` (number): How many to skip.

```bash
curl "https://apex.tabshark.cv/v1/console/rows?project=prj_9a1c&table=notes" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "table": "notes",
  "total": 40,
  "limit": 50,
  "offset": 0,
  "rows": [
    {
      "_id": "row_1f9c2a7b4d8e3a6c0b",
      "title": "first note",
      "done": false,
      "_created": 1798700000000,
      "_updated": 1798700000000
    }
  ]
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`, `bad_table`

### Add rows

`POST /v1/console/rows`

One to a hundred rows at once. This is how a CSV file goes in.

It needs: Your session, dashboard open, and a live student pass

In the body:

- `project` (text, required): The project's id.
- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.
- `rows` (list, required): 1 to 100 objects.

```bash
curl -X POST "https://apex.tabshark.cv/v1/console/rows" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","table":"notes","rows":[{"title":"one"},{"title":"two"}]}'
```

201:

```json
{
  "ok": true,
  "added": 2,
  "ids": [
    "row_1f9c2a7b4d8e3a6c0b",
    "row_2a0d3b8c5e9f4b7d1c"
  ]
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `bad_table`, `row_too_large`, `table_full`, `table_limit`, `storage_full`, `quota_reached`

### Edit a row

`PATCH /v1/console/rows/{id}`

The same as changing a row with a key.

It needs: Your session, dashboard open, and a live student pass

In the address:

- `id` (text, required): The row's id.

In the body:

- `project` (text, required): The project's id.
- `table` (text, required): The table's name: a lowercase letter, then letters, digits or _, up to 40.
- `patch` (object, required): The fields to change.

```bash
curl -X PATCH "https://apex.tabshark.cv/v1/console/rows/row_1f9c2a7b4d8e3a6c0b" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","table":"notes","patch":{"done":true}}'
```

200:

```json
{
  "ok": true,
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": true,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `row_too_large`, `storage_full`, `quota_reached`

### Delete a row

`DELETE /v1/console/rows/{id}`

Removes one row.

It needs: Your session, dashboard open

In the address:

- `id` (text, required): The row's id.

After the ?:

- `project` (text, required): The project's id.
- `table` (text, required): The table's name.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/console/rows/row_1f9c2a7b4d8e3a6c0b?project=prj_9a1c&table=notes" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`, `quota_reached`

### The shape of the data

`GET /v1/console/columns`

The fields and types of every table, read from its newest rows, and which field points at another table.

It needs: Your session, dashboard open

After the ?:

- `project` (text, required): The project's id.

```bash
curl "https://apex.tabshark.cv/v1/console/columns?project=prj_9a1c" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "tables": [
    {
      "name": "notes",
      "sampled": 40,
      "columns": [
        {
          "name": "title",
          "types": [
            "text"
          ],
          "filled": 40,
          "example": "first note"
        }
      ]
    }
  ]
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### The project's images

`GET /v1/console/files`

The newest 200.

It needs: Your session, dashboard open

After the ?:

- `project` (text, required): The project's id.

```bash
curl "https://apex.tabshark.cv/v1/console/files?project=prj_9a1c" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "files": [
    {
      "id": "file_5b1d0c9e7a42",
      "name": "logo.png",
      "mime": "image/png",
      "bytes": 20480,
      "created_at": 1798700000000
    }
  ],
  "limit_bytes": 524288
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### Upload an image

`POST /v1/console/files`

The same checks as uploading with a key.

It needs: Your session, dashboard open, and a live student pass

In the body:

- `project` (text, required): The project's id.
- `name` (text): A file name.
- `mime` (text, required): The image type.
- `data` (text, required): The image as base64.

```bash
curl -X POST "https://apex.tabshark.cv/v1/console/files" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","name":"logo.png","mime":"image/png","data":"iVBORw0KGgo..."}'
```

201:

```json
{
  "ok": true,
  "file": {
    "id": "file_5b1d0c9e7a42",
    "name": "logo.png",
    "mime": "image/png",
    "bytes": 20480,
    "created_at": 1798700000000
  }
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `bad_type`, `bad_image`, `image_too_large`, `storage_full`, `quota_reached`

### Get a link to show it

`POST /v1/console/files/{id}:link`

Works for 15 minutes.

It needs: Your session, dashboard open

In the address:

- `id` (text, required): The image's id.

```bash
curl -X POST "https://apex.tabshark.cv/v1/console/files/file_5b1d0c9e7a42:link" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "url": "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42/raw?exp=1798700900&sig=...",
  "expires_at": 1798700900000
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### Delete an image

`DELETE /v1/console/files/{id}`

Removes it and gives its storage back.

It needs: Your session, dashboard open

In the address:

- `id` (text, required): The image's id.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/console/files/file_5b1d0c9e7a42" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

Errors: `unauthorized`, `terms_required`, `totp_required`, `not_found`

## Errors

| Status | error | Meaning |
|---|---|---|
| 401 | `unauthorized` | The key or the session is missing, wrong or stopped. |
| 401 | `signin_expired` | The sign-in ticket was used or ran out. Start the sign-in again. |
| 403 | `student_only` | This needs a live TabShark student pass. |
| 403 | `terms_required` | Accept the terms first. |
| 403 | `signin_required` | Sign in again: pairing an authenticator needs a sign-in from the last ten minutes. |
| 403 | `totp_required` | Enter a code from your authenticator app. |
| 403 | `totp_not_set_up` | Two-factor is not set up on this account yet. |
| 403 | `project_limit` | The account holds as many projects as it can. |
| 403 | `key_limit` | The project holds as many live keys as it can. |
| 403 | `table_limit` | The project holds as many tables as it can. |
| 403 | `table_full` | The table holds as many rows as it can. |
| 403 | `storage_full` | The account's storage is full. Delete something first. |
| 400 | `bad_request` | A field is missing or has the wrong shape. detail says which. |
| 400 | `bad_json` | The body is not a JSON object. |
| 400 | `bad_table` | The table's name is not allowed. |
| 400 | `bad_field` | A field name or value cannot be searched. |
| 400 | `bad_image` | The image is empty or is not base64. |
| 400 | `not_accepted` | accept must be true. |
| 400 | `not_started` | Start pairing before confirming it. |
| 400 | `code_not_accepted` | The code is wrong, old or already used. |
| 404 | `not_found` | Nothing here with that id, or it is not yours. |
| 404 | `no_project` | Make a project first. |
| 405 | `method` | The address is right, the method is not. The allow header lists the right ones. |
| 409 | `name_taken` | You already have a project with that name. |
| 409 | `already_enrolled` | Two-factor is already on. |
| 413 | `too_large` | The request body is too big: 64 KB, more for images. |
| 413 | `row_too_large` | One row is over its size. |
| 413 | `image_too_large` | One image is over 512 KB. |
| 415 | `bad_type` | Not a png, jpeg, webp or gif, or not the type you said. |
| 429 | `rate_limited` | Too many requests in one minute. Wait for the next one. |
| 429 | `quota_reached` | The day's reads or writes are used up. They start again at midnight UTC. |
| 429 | `otp_locked` | Too many wrong codes. Wait a few minutes. |
| 500 | `server_error` | Something went wrong on our side. Try again. |
| 503 | `storage_unavailable` | The database did not answer. Try again in a moment. |
| 503 | `accounts_unavailable` | The account service did not answer. Try again in a moment. |
| 503 | `plan_unavailable` | Your plan could not be read just now. Try again in a minute. |

## Limits

| | Student pass | With Pro | After it ends |
|---|---|---|---|
| Requests a minute, for a key | 300 | 600 | 120 |
| Reads a day, for a project | 50,000 | 200,000 | 10,000 |
| Writes a day, for a project | 10,000 | 40,000 | 2,000 |
| One row, in bytes | 8,192 | 16,384 | 4,096 |
| Rows in a table | 20,000 | 50,000 | 5,000 |
| Tables in a project | 50 | 100 | 20 |
| Projects | 10 | 20 | 5 |
| Live keys in a project | 10 | 20 | 5 |
| Storage for the account, in bytes | 52,428,800 | 209,715,200 | 5,242,880 |
