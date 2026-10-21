# Root-cause debugging

The "try a fix, rerun, another error" loop happens when fixing before understanding. Process: **Reproduce, localize, verify hypothesis, minimal patch, guard.**

## 1. Reproduce

- Read the error message and stack trace verbatim; identify file, line, and the first line belonging to project code (not a library).
- Find a stable way to make the error recur: command, input data, steps. If it cannot be reproduced, say so and ask for more info (version, OS, sample data, logs).
- Check the environment first: runtime and library versions, env vars, whether the DB is migrated, stale cache.

## 2. Localize

- Narrow by bisecting: is the fault in input, processing or output? Which layer (UI, API, DB)?
- Print or log variable values and state right before the failure; look at real values instead of guessing.
- Try shrinking to a minimal example; if the small one does not fail, the difference between the two is the clue.
- If the error appeared recently, check the latest changes (`git diff`, `git log`, `git bisect`).

## 3. Verify hypotheses

- State 1-3 hypotheses ranked by likelihood, each with a quick way to verify.
- Verify the top hypothesis **before fixing** (log, breakpoint, small command). Fixing on an unverified hypothesis is guessing.

## 4. Minimal patch

- Fix only the faulty spot. Do not rewrite or clean up broadly while at it.
- Explain briefly: what the root cause is, why the patch fixes it fully rather than masking the symptom.
- Do not "fix" by swallowing errors (empty `catch`), disabling tests, skipping checks, or loosening constraints.

## 5. Guard

- Rerun the exact reproduction scenario and confirm the error is gone; run related tests to ensure no new errors.
- Add a regression test where reasonable so the error does not return.
- If the cause was unexpected data or input, add a check at the boundary.

## When stuck

- After 2 ineffective patches: stop, list what you are assuming, find which assumption is unverified, and return to localizing.
- After 3: present to the user what was tried, what was ruled out, and ask for information or another approach.
- Never say "fixed" before rerunning the failing scenario.
