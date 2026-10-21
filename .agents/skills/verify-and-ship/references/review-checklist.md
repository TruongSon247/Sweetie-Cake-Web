# Pre-completion review checklist

Review your own change like a strict reviewer. Tick each item; skip those that don't apply.

## Meets requirements and scope
- [ ] Did exactly what the user asked, nothing missing, nothing extra.
- [ ] No spillover edits to unrelated files; diff is small.
- [ ] Did not delete or rename existing functions, variables, libraries without being asked.
- [ ] All callers of functions with changed signatures are updated.
- [ ] Did not mix simplify/refactor with new features in one change.

## Correct behavior
- [ ] Main flow works end to end.
- [ ] Edge cases: empty, bad format, duplicate, too large, simultaneous operations.
- [ ] Error paths handled: clear message, no silently swallowed errors, no half-done data state.
- [ ] No leftover `console.log`, debug `print`, forgotten `TODO`, commented-out code, fake data.
- [ ] Library/framework APIs used correctly for the installed version (checked against docs, not memory).

## Code quality
- [ ] Clear names, following project conventions.
- [ ] No giant function holding query, business logic and display.
- [ ] No significant duplication; no premature abstraction.
- [ ] New dependencies truly needed, recorded in the package manifest, license suitable.
- [ ] Types/typecheck and lint clean.

## Security (condensed from vibe-coding-fullstack's security checklist)
- [ ] Input validated on the server; parameterized queries.
- [ ] Authorization checked on the server per resource.
- [ ] No keys/passwords in code or logs; `.env` in `.gitignore`.
- [ ] User data escaped when rendered.

## UI (if any)
- [ ] Loading, empty, error states present.
- [ ] Displays correctly on small and large screens; keyboard operable.
- [ ] No default `alert()`/`confirm()` left.
- [ ] Checked against frontend-ui-master's UI checklist (focus, labels, sized images, motion).

## Basic performance
- [ ] No N+1 queries, no loading a whole table when one page is needed.
- [ ] Long lists paginated or virtualized.
- [ ] Heavy work not on the UI thread.

## High risk
- [ ] Changes touching money, access control, migrations or data deletion were independently challenged (or the reason not is stated) and the user confirmed.

## Docs and handoff
- [ ] README or notes explain install, configuration, run, test.
- [ ] `.env.example` lists the required env vars.
- [ ] Assumptions, known limits and next steps stated.
