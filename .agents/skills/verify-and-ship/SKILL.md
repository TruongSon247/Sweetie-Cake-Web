---
name: verify-and-ship
description: Verify, check and hand off code work - run build/lint/test and read the real results, write tests (unit, integration, e2e, UAT scenarios), test web apps with an automated browser (Playwright), review code, safely simplify code, final checks, and deploy. Use whenever the user says "test", "kiểm thử", "UAT", "đã xong chưa", "kiểm tra lại", "review code", "dọn code", "đơn giản hóa", "refactor", "nộp bài", "bàn giao", "deploy", "đưa lên mạng", or when Claude is about to declare a feature done. Covers web apps, mobile/desktop apps and backends. Not for designing architecture or writing new features (use vibe-coding-fullstack, frontend-ui-master, app-builder-pro).
---

# Verify and Ship

Reply in the user's language (Vietnamese if the user writes Vietnamese); this file is in English only to save tokens.

Turn "it probably works" into "I ran it, here is the evidence". Use at the end of every feature and before handoff or deploy. This file is the router; details are in the `references/` folder.

## Routing

| Task | Read |
|---|---|
| Pick test types; write unit/integration/e2e tests, UAT table, edge data | `references/testing.md` |
| Test a web app in a real browser (scenarios, screenshots, console errors, multiple viewports) | `references/web-testing.md` |
| Code is green but messy, duplicated, hard to read; simplify without changing behavior | `references/simplify.md` |
| Review changes before reporting done | `references/review-checklist.md` |
| Deploy, hand off, submit | `references/deploy.md` |
| Auto-run all project checks and read the real results | `references/scripts.md` |

**Script (layer 3):** `run_checks.py` runs typecheck, lint, test, build from cheapest to costliest and reports real `PASS/FAIL/SKIP` (skip means unchecked, not passed). Usage and limits: `references/scripts.md`.

## Golden rules

1. **Never declare done without running.** "Done" means the check commands ran and showed the right result; state the command and result.
2. **Never fake green.** Don't edit tests to fit wrong code, `skip` failing tests, loosen conditions, or catch errors silently. A failing test is information to act on or report.
3. **Be honest about limits.** Anything that could not run (no device, no key, no network) must be stated, never silently counted as passed.

## Workflow

1. **Find the project's checks.** Look at `package.json` scripts, `Makefile`, `pyproject.toml`, CI config, README for build, lint, typecheck, test commands (or let `run_checks.py` detect them).
2. **Run cheapest to costliest:** typecheck/lint, unit, integration, production build, then e2e. Read real results; on failure debug per the `vibe-coding-fullstack` debugging process (reproduce, isolate, minimal patch).
3. **Add missing tests by risk,** not by count: business logic, error paths, data boundaries, permissions, payments. See `references/testing.md`.
4. **Check the main flow as a user** (e2e or manual UAT scenario). For web apps use the automated-browser scenario in `references/web-testing.md` (or skill `webapp-testing` if available).
5. **Check acceptance criteria** from the spec (if any): each item pass or not.
6. **Simplify if needed,** only when tests are green and as a separate step, never mixed with new features. See `references/simplify.md`; rerun all checks afterwards.
7. **Review the change** per `references/review-checklist.md` (scope, correctness, security, edge cases, cleanup). For high-risk changes (money, permissions, migrations, data deletion), add an independent challenge round per `vibe-coding-fullstack` (the pre-commit challenge section).
8. **If deploying,** follow `references/deploy.md`: env vars, migration, production build, post-deploy check, rollback plan.
9. **Write the verification report** using the template below.

## Verification report template

```
Ran:
- <command>  ->  <result: pass / test count / verbatim error>
Could not run: <item> because <reason>
Acceptance criteria: <item> pass / fail
Remaining risks and next steps: ...
```

Keep the report short; give error details only when there are any.
