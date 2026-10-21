# Automated check scripts (layer 3)

Whatever a machine can determine, let a script run and report real results instead of memory or guesses. Needs Python 3. If it can't run, do the steps manually per this skill's main workflow. Commands below run from where the file is, or use the full path.

## run_checks.py: run the project's checks from cheapest to costliest

- **Use when:** before declaring done, after a bug fix, after simplifying code, before deploying.
- **Run:** `python3 run_checks.py [project_dir] [--dry-run] [--only lint,test] [--skip build] [--timeout 900]`
- **What it does:** detects the project (Node with npm/pnpm/yarn/bun, Python with pytest/ruff/mypy, Maven, Gradle, Go, Rust) then runs typecheck, lint, test, build in order using the project's own commands. Does not deploy or edit files; it only runs the project's existing commands, so use `--dry-run` first if you don't trust the project.
- **Output:** one line per step: `PASS` / `FAIL` / `SKIP` (plus the log tail of failed steps) and a summary line. Exit code: 0 = every step that ran passed; 1 = a step failed; 2 = no step detected; 3 = steps detected but none could run.
- **Limits:** a SKIP step (missing tool, uninstalled dependencies) is unchecked, not passed: say so in the report. Only detects standard declared commands; if the project runs differently, ask the user. Passing these steps does not prove the user flow works: still need e2e/UAT.

Full code is in `scripts/run_checks.py`.

## web_smoke_test.py: automated-browser scenario (Playwright)

Sample recon-then-act script, runs at two viewports (phone, desktop), catches console errors, takes screenshots. Usage and full code are in `references/web-testing.md`.
