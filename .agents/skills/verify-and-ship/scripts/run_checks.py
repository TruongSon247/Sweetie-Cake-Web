#!/usr/bin/env python3
"""Run the project's checks from cheapest to costliest and report REAL results (exit code, log tail).

Order: typecheck, lint, test, build. Auto-detects Node (npm/pnpm/yarn/bun), Python (pytest, ruff, mypy),
Java (Maven, Gradle), Go, Rust. Does not deploy, edit project files, or need network
(unless the project's own commands do).

Usage:  python3 run_checks.py [project_dir] [--dry-run] [--only lint,test] [--skip build] [--timeout 900]
  --dry-run : only list the commands that would run.
Exit code: 0 = every step that ran passed; 1 = a step failed; 2 = no steps detected;
  3 = steps detected but NONE ran (all skipped), i.e. nothing was checked.
Note: a SKIP step (missing tool/uninstalled dependencies) is NOT a pass.
"""
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ORDER = ["typecheck", "lint", "test", "build"]
NO_TEST = re.compile(r"no test specified", re.I)


def read_json(p):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def has(root, *names):
    return any((root / n).exists() for n in names)


def py_has_tests(root):
    for pat in ("test_*.py", "*_test.py"):
        for p in root.rglob(pat):
            if not any(x in {"venv", ".venv", "node_modules", ".git"} for x in p.relative_to(root).parts):
                return True
    return False


def py_has_sources(root):
    for p in root.rglob("*.py"):
        if not any(x in {"venv", ".venv", "node_modules", ".git", "__pycache__"} for x in p.relative_to(root).parts):
            return True
    return False


def detect(root):
    steps = []  # (group, label, command(list), required_tool, skip_note)

    pj = root / "package.json"
    if pj.exists():
        d = read_json(pj)
        scripts = d.get("scripts") or {}
        deps = {**(d.get("dependencies") or {}), **(d.get("devDependencies") or {})}
        pm = "pnpm" if has(root, "pnpm-lock.yaml") else "yarn" if has(root, "yarn.lock") else \
            "bun" if has(root, "bun.lockb", "bun.lock") else "npm"
        installed = (root / "node_modules").exists()
        skip_note = None if installed else f"dependencies not installed (run `{pm} install`)"

        def run_script(name):
            return [pm, "test"] if name == "test" and pm == "npm" else [pm, "run", name]

        tc = next((s for s in ("typecheck", "type-check", "tsc") if s in scripts), None)
        if tc:
            steps.append(("typecheck", f"{pm} run {tc}", run_script(tc), pm, skip_note))
        elif has(root, "tsconfig.json") and "typescript" in deps:
            steps.append(("typecheck", "npx tsc --noEmit", ["npx", "--no-install", "tsc", "--noEmit"], "npx", skip_note))
        if "lint" in scripts:
            steps.append(("lint", f"{pm} run lint", run_script("lint"), pm, skip_note))
        if "test" in scripts and not NO_TEST.search(scripts["test"]):
            steps.append(("test", f"{pm} test", run_script("test"), pm, skip_note))
        if "build" in scripts:
            steps.append(("build", f"{pm} run build", run_script("build"), pm, skip_note))

    if py_has_sources(root):
        pyproject = (root / "pyproject.toml").read_text(encoding="utf-8", errors="replace") \
            if (root / "pyproject.toml").exists() else ""
        if has(root, "mypy.ini") or "[tool.mypy]" in pyproject:
            steps.append(("typecheck", "mypy .", [sys.executable, "-m", "mypy", "."], "mypy", None))
        if has(root, "ruff.toml", ".ruff.toml") or "[tool.ruff" in pyproject:
            steps.append(("lint", "ruff check .", ["ruff", "check", "."], "ruff", None))
        if has(root, "pytest.ini", "conftest.py") or "pytest" in pyproject or py_has_tests(root):
            steps.append(("test", "python -m pytest -q", [sys.executable, "-m", "pytest", "-q"], "pytest", None))
        steps.append(("lint", "python -m compileall (syntax check only, not a build)",
                      [sys.executable, "-m", "compileall", "-q", "-x", r"(venv|\.venv|node_modules|\.git)", "."], None, None))

    if has(root, "pom.xml"):
        steps.append(("test", "mvn -q -B test", ["mvn", "-q", "-B", "test"], "mvn", None))
    if has(root, "gradlew") and has(root, "build.gradle", "build.gradle.kts"):
        steps.append(("test", "./gradlew test", ["./gradlew", "test"], None, None))
    if has(root, "go.mod"):
        steps.append(("lint", "go vet ./...", ["go", "vet", "./..."], "go", None))
        steps.append(("test", "go test ./...", ["go", "test", "./..."], "go", None))
        steps.append(("build", "go build ./...", ["go", "build", "./..."], "go", None))
    if has(root, "Cargo.toml"):
        steps.append(("lint", "cargo check", ["cargo", "check"], "cargo", None))
        steps.append(("test", "cargo test", ["cargo", "test"], "cargo", None))
    return steps


def tail(text, n=15):
    lines = [l for l in text.splitlines() if l.strip()]
    return "\n".join(lines[-n:])


def main():
    argv = sys.argv[1:]
    opts = {"only": None, "skip": set(), "timeout": 900}
    pos, i = [], 0
    while i < len(argv):
        a = argv[i]
        if a == "--only" and i + 1 < len(argv):
            opts["only"] = set(argv[i + 1].split(","))
            i += 1
        elif a == "--skip" and i + 1 < len(argv):
            opts["skip"] = set(argv[i + 1].split(","))
            i += 1
        elif a == "--timeout" and i + 1 < len(argv):
            opts["timeout"] = int(argv[i + 1])
            i += 1
        elif not a.startswith("--"):
            pos.append(a)
        i += 1
    dry = "--dry-run" in argv
    root = Path(pos[0] if pos else ".").resolve()
    steps = [s for s in detect(root) if (not opts["only"] or s[0] in opts["only"]) and s[0] not in opts["skip"]]
    steps.sort(key=lambda s: ORDER.index(s[0]))
    if not steps:
        print("No check steps detected. Ask the user how to run the project's test/lint/build.")
        return 2

    results = []
    for group, label, cmd, tool, skip_note in steps:
        if tool and not shutil.which(tool) and tool not in {"pytest", "mypy"}:
            results.append((group, label, "SKIP", f"missing tool `{tool}`", ""))
            continue
        if skip_note:
            results.append((group, label, "SKIP", skip_note, ""))
            continue
        if dry:
            results.append((group, label, "WILL RUN", "", ""))
            continue
        print(f"\n>>> [{group}] {label}", flush=True)
        t0 = time.time()
        try:
            r = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=opts["timeout"])
            out = (r.stdout or "") + (r.stderr or "")
            dt = f"{time.time() - t0:.1f}s"
            if r.returncode == 0:
                results.append((group, label, "PASS", dt, ""))
            elif "No module named" in out and tool in {"pytest", "mypy"}:
                results.append((group, label, "SKIP", f"missing module `{tool}`", ""))
            else:
                results.append((group, label, "FAIL", f"exit code {r.returncode}, {dt}", tail(out)))
        except subprocess.TimeoutExpired:
            results.append((group, label, "FAIL", f"exceeded {opts['timeout']}s", ""))
        except FileNotFoundError as e:
            results.append((group, label, "SKIP", f"could not run: {e}", ""))

    print("\n=== RESULTS ===")
    for group, label, st, note, out in results:
        print(f"{st:8} [{group}] {label}" + (f"  ({note})" if note else ""))
        if out:
            print("    " + out.replace("\n", "\n    "))
    failed = [r for r in results if r[2] == "FAIL"]
    skipped = [r for r in results if r[2] == "SKIP"]
    ran = [r for r in results if r[2] in {"PASS", "FAIL"}]
    print(f"\nSummary: {len(ran) - len(failed)} passed, {len(failed)} failed, {len(skipped)} skipped.")
    if skipped:
        print("Skipped steps were not checked: say so in the report, do not count them as passed.")
    if failed:
        return 1
    return 3 if (skipped and not ran and not dry) else 0


if __name__ == "__main__":
    sys.exit(main())
