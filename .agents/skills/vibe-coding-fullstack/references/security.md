# Basic security review

Apply when code touches login, permissions, payments, personal data, file upload, or before handoff. A checklist for the most common errors in fast coding, not a substitute for in-depth security review of large systems.

## Input and output

- [ ] Validate all input on the **server** (type, length, format, allowed values). UI validation is for friendliness, not security.
- [ ] DB queries parameterized or via ORM; never concatenate SQL from user data.
- [ ] Prevent XSS: escape data on display; avoid `innerHTML`, `dangerouslySetInnerHTML`, `v-html` with user data; if HTML must be rendered, sanitize with a dedicated library.
- [ ] Prevent CSRF when using session cookies: `SameSite` cookie, CSRF token for state-changing actions.
- [ ] No shell commands or `eval` with user data; if unavoidable, use an allowlist.

## Authentication and authorization

- [ ] Check permissions **on the server per resource**: user A must not read/edit B's data just by changing an id in the URL (IDOR).
- [ ] Hash passwords with a dedicated algorithm (argon2, bcrypt, scrypt) with salt; no homemade crypto, no plaintext passwords.
- [ ] Sessions/JWT expire; session cookie set `HttpOnly`, `Secure`.
- [ ] Rate limit login, forgot password, OTP sending.
- [ ] Login error messages do not reveal whether an account exists.
- [ ] Prefer a proven auth service/library over writing from scratch.

## Secrets and config

- [ ] No hardcoded passwords, API keys, connection strings in code. Use env vars (`.env`) and put `.env` in `.gitignore`.
- [ ] Have a `.env.example` containing only variable names, no real values.
- [ ] If a real key was committed or pasted into chat, tell the user to revoke it and issue a new one; purging git history is not enough.
- [ ] Do not log passwords, tokens, card numbers, personal data.
- [ ] CORS allows only needed origins; never `*` with credentials.
- [ ] Production disables debug mode and shows no stack traces to users.

## Payments, uploads, dependencies

- [ ] Payments use a dedicated provider; never process or store card numbers yourself. Verify webhook signatures; compute amounts on the server, never trust client-sent prices.
- [ ] File upload: check type and size, rename the file, store outside any code-executable folder, do not serve directly with dangerous content types.
- [ ] Run dependency vulnerability checks (`npm audit`, `pip-audit`, or equivalent) and update packages with serious vulnerabilities when reasonable.
- [ ] Use HTTPS in production.

## Reporting

List items checked, items with problems (with file/line and fix), and items not checkable. State the scope; never claim "absolutely safe".
