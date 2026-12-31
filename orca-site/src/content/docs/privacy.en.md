## Privacy

This site runs on as little data as it can. No tracking, no ads, no selling of data.

### What is stored on your device

Your browser keeps these in `localStorage`, on your device only:

- `orca.lang` — the language you picked.
- `orca.done.*` — the lessons and steps you finished, with `orca.progress.dirty` / `orca.progress.synced` for sync state.
- `orca.session` — your session token, if you signed in.
- `orca.beta.hide` — that you closed the beta bar.

You can clear all of it from your browser settings at any time and the site returns to a first visit.

### What is stored on the server

- **Your account**: the email and name you typed at signup. The password is stored hashed by the accounts service, and we never see it.
- **Progress**: one row per lesson and step, `{lesson, step, done}`. Its only purpose is keeping your progress with you across devices.
- **Licence requests**: what you write in the licence form (name, email, licence type, request text) so we can answer you.
- **The assistant**: the question you type, with the lesson title and lesson text you are on, is sent to the model so it can answer. There is no permanent chat log, and the question is not tied to your account.

### Who else is involved in running it

- **Cloudflare** — hosting the site, the workers and the protection layer.
- **TabShark accounts** — sign-in and tokens.
- **Cloudflare Turnstile** — the bot check on forms.
- **Cloudflare Workers AI** — the model behind the assistant.

Nothing else, and there is no analytics tool on the site.

### How long it is kept

Progress stays as long as the account exists. You can ask for the account and its progress to be deleted, and both go within 30 days.

### Children

The site is not aimed at children under 13, and we do not knowingly collect their data.

### Contact

Any privacy question or deletion request: through the [support page](/en/docs/support/) or the [licence form](/en/docs/licence/). We answer at the address you write from.
