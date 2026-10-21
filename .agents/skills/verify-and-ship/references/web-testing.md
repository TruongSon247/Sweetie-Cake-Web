# Web app testing with an automated browser (Playwright)

Use to prove the web UI works as a user would operate it: click, type, navigate, check displayed results, catch console errors. If the environment has the `webapp-testing` skill (Anthropic), use it alongside: it ships a server-lifecycle script (supports several servers at once, e.g. backend and frontend); run it with `--help` first and treat it as a black box. This file suffices alone. The sample below is Python (sync Playwright); JavaScript projects can use `@playwright/test` with the same principles.

## Principle: recon, then act

1. **Recon:** open the page, wait for load, screenshot and list real elements (buttons, links, inputs). Don't guess selectors.
2. **Act:** write the scenario with durable selectors taken from recon.
3. **Verify:** use `expect()` to wait and compare results by condition; no fixed `sleep`.
4. **Watch errors:** listen to `console` (type `error`) and `pageerror`; the scenario passes only with none.

Use `wait_for_load_state("networkidle")` only in recon on dynamic pages; in the scenario wait on elements or results (`expect`), because "network idle" doesn't prove the UI is ready.

## Durable selectors (preferred top to bottom)

| Way | Example |
|---|---|
| Role + name | `page.get_by_role("button", name="Sign in")` |
| Input label | `page.get_by_label("Email")` |
| Visible text | `page.get_by_text("Hello")` |
| `data-testid` (when the above aren't enough) | `page.get_by_test_id("cart-total")` |

Avoid CSS classes or long DOM paths; a UI change breaks them.

## Two special cases

- **Static HTML, no server:** open the absolute `file://` URL directly; read the HTML first to get selectors, treat as dynamic only if selectors don't match.
- **Backend and frontend as two servers:** start both (one port each, wait for each port) before running the scenario; the sample below handles one server, extend by repeating the port wait per server.

## Runnable sample

The sample starts the server itself if `SERVER_CMD` is set, waits for the port, runs at two viewports (phone, desktop), saves screenshots to `screenshots/`, and cleans up the server at the end. Replace the `scenario` function with the project's real flow, and replace the sample UI labels (e.g. "Sign in") with the real project's labels.

Full code is in `scripts/web_smoke_test.py`.

Run:

```
pip install playwright
playwright install chromium
SERVER_CMD="npm run dev" PORT=5173 python3 web_smoke_test.py
```

If the server is already running, omit `SERVER_CMD`. If the environment already has Chromium (set `PLAYWRIGHT_BROWSERS_PATH`), skip `playwright install`. For a different port set `PORT` or `BASE_URL`.

## What a scenario should include

- A success flow and at least one error flow (e.g. submit an empty form).
- Phone and desktop viewports; add dark mode if the project has it.
- Keyboard operation for the main flow (Tab, Enter).
- Screenshots before and after key actions; look at the real images rather than trusting the run finished.

## Common mistakes

- Waiting with `sleep`: use `expect()` or wait for an element.
- Server not ready when the scenario runs: wait for the port as in the sample.
- Forgetting to stop the background server, leaving hung processes: the sample kills the whole process group.
- Testing on real data: use test accounts and a test DB.
- Ambiguous selector (several buttons with the same name): narrow with `.filter(...)` or a container, or add `data-testid`.
- "Pass" only because nothing was checked: each key step needs an `expect()`.

## Report

State which viewports ran, which flows passed, whether there were console errors, screenshot paths, and what is unchecked (other browsers, real devices).
