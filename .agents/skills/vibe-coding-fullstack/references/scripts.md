# Automated check scripts (layer 3)

If a machine can determine it, run a script instead of making the model read and reason again: faster, repeatable, no context cost. Both scripts only read files, change nothing, need no network, only Python 3. Output is facts for further judgment, not a verdict. If they cannot run (no Python or no permission to run commands), do it manually per `references/docs-first.md` and `references/security.md`. Commands below run from where the files are, or use full paths.

## detect_stack.py: technologies and versions

- **Use when:** starting work in an existing project, or before using a framework/library API (the version-detection step of `references/docs-first.md`).
- **Run:** `python3 detect_stack.py [project_dir] [--all]`
- **Output:** list of `- name version` per manifest (`package.json`, `requirements.txt`, `pyproject.toml`, `composer.json`, `go.mod`, `Cargo.toml`, `pom.xml`) and other markers (Gradle, Expo, Docker, TypeScript...). By default only key packages are listed; `--all` lists everything.
- **Limits:** versions like `^1.2.3` or `>=1.2` are only allowed ranges; the real version is in the lockfile or the version command. Does not know the installed Node/Python/Java version (except `engines`/`requires-python`). If unclear, ask the user.

Full code is in `scripts/detect_stack.py`.

## scan_secrets.py: hardcoded secrets in code

- **Use when:** before handoff or first commit, and when code touches API keys, passwords, payments (the review step in `references/security.md`).
- **Run:** `python3 scan_secrets.py [dir] [--strict]`
- **Output:** one line per finding `file:line - type: masked value`, plus a note if an `.env` file exists that `.gitignore` does not exclude. Exit code 1 if anything is found, usable in CI or git hooks.
- **Limits:** pattern-based, so false positives and misses; does not scan git history; no substitute for dedicated tools (gitleaks, trufflehog). A real secret counts as leaked: revoke, issue a new key, move to environment variables, and purge from git history if committed.

Full code is in `scripts/scan_secrets.py`.
