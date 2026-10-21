# Build in small slices

Why: when one turn generates thousands of lines, bugs hide everywhere and nobody knows which part is right. Small runnable slices show exactly what broke.

## Vertical slices, not horizontal layers

Split by user-visible function; each slice cuts through the layers at the thinnest level:

```
Slice 1: "Sign up"
  users table -> create-user function -> POST /register endpoint -> minimal form -> run it
Slice 2: "Log in"
  ...
```

Avoid finishing the whole DB, then the whole API, then the whole UI, since nothing can be run until the end.

## Each slice

1. State what the slice does and its done criteria (from the spec if any).
2. If the slice uses an uncertain API, check the docs for the exact version first (see `references/docs-first.md`).
3. Write the minimum code to meet those criteria.
4. Really run it: start the app, call the endpoint, run tests or use the UI.
5. Report the real result (pass/fail, verbatim error) before the next slice.
6. If the project uses git, suggest a small commit per slice.

If a slice fails twice in a row, stop guessing and switch to `references/debugging.md`.

## Editing or adding to an existing project

- **Compute the blast radius before editing.** Find callers of the function/class/variable about to change (grep the name, check imports). List affected files.
- **Keep function signatures.** If a change is unavoidable, update all callers in the same turn and say so.
- **Do not delete or rename** existing functions, variables, libraries unless asked. Code that looks unused may be used elsewhere.
- **Separate concerns.** Do not mix refactor or cleanup with a new feature in one turn; if needed, propose doing it separately after the feature is green (skill `verify-and-ship` has safe cleanup guidance).
- **Keep the project's style**: naming, formatting, error handling, folder organization.
- **Change only what needs changing.** Do not rewrite a whole file to edit a few lines.

## Example order for a web app with login

1. Init the project, get a blank page running, set up `.env` and `.gitignore`.
2. DB connection + first migration.
3. "Sign up" and "log in" slices (with password hashing, session/JWT). This is a high-risk decision: see `references/doubt.md` and `references/security.md`.
4. First main-feature slice (one complete CRUD entity).
5. Further slices, one feature each.
6. Polish slice: loading/empty/error states, permissions, pagination.
7. Switch to skill `verify-and-ship`.
