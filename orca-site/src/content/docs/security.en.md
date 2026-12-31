## Security

### How the sensitive parts are built

- **No keys in the browser**: the assistant calls Workers AI from the site's own worker through a binding, so no key ever reaches the browser.
- **Passwords**: stored hashed by the accounts service, and never pass through our servers as text.
- **Sessions**: the session token is kept on your device and sent to the API in a header only.
- **Forms**: protected by Turnstile, and requests are checked on the server, not in the browser.
- **Encryption**: the whole site is HTTPS, and so are the API calls.

### Known limits

- The site is beta, and no outside security review has been done.
- The assistant takes the lesson text from the page you are on. Do not put personal data or secrets in your question.
- There is no formal bug bounty yet.

### If you find a hole

Send the details through the [support page](/en/docs/support/) with the steps to reproduce, without testing on other people's accounts or taking the service down. We answer as fast as we can, and credit you if you want.
