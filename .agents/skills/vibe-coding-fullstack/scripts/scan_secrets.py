#!/usr/bin/env python3
"""Quick scan for hardcoded secrets in source (API keys, passwords, private keys).

A cheap check, not a substitute for dedicated tools (gitleaks, trufflehog).
Found values are always masked in output. Read-only.

Usage:  python3 scan_secrets.py [dir] [--strict]
  Exit code 1 if anything is found (for CI or pre-commit).
"""
import re
import sys
from pathlib import Path

SKIP_DIRS = {"node_modules", ".git", "venv", ".venv", "__pycache__", "dist", "build",
             "target", ".next", "vendor", ".gradle", "coverage"}
SKIP_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".zip", ".gz", ".woff",
            ".woff2", ".ttf", ".mp4", ".mp3", ".lock", ".map", ".min.js", ".svg"}
MAX_BYTES = 1_000_000
PLACEHOLDER = re.compile(r"(changeme|change_me|your[_-]|example|xxxx|<.*>|\$\{|process\.env|os\.environ|"
                         r"getenv|placeholder|dummy|test|sample|\*{3,}|\.\.\.)", re.I)

RULES = [
    ("Private key", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----")),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("Stripe secret key", re.compile(r"\bsk_live_[0-9A-Za-z]{16,}\b")),
    ("GitHub token", re.compile(r"\bgh[pousr]_[0-9A-Za-z]{30,}\b")),
    ("Google API key", re.compile(r"\bAIza[0-9A-Za-z_\-]{35}\b")),
    ("Slack token", re.compile(r"\bxox[abprs]-[0-9A-Za-z\-]{10,}\b")),
    ("Anthropic/OpenAI-style secret key", re.compile(r"\bsk-(?:ant-)?[A-Za-z0-9_\-]{32,}\b")),
    ("Connection string with password", re.compile(r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp)://[^\s:/@]+:[^\s@/]{3,}@")),
    ("Hardcoded secret assignment", re.compile(
        r"(?i)\b(?:api[_-]?key|secret(?:[_-]?key)?|access[_-]?token|auth[_-]?token|password|passwd|client[_-]?secret)"
        r"\b\s*[:=]\s*[\"']([^\"'\s]{8,})[\"']")),
]


def mask(s):
    s = s.strip()
    return s[:4] + "…" + f"({len(s)} chars)" if len(s) > 8 else "***"


def scan_file(p, root):
    try:
        if p.stat().st_size > MAX_BYTES:
            return []
        text = p.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return []
    hits = []
    for i, line in enumerate(text.splitlines(), 1):
        if len(line) > 2000:
            continue
        for label, rx in RULES:
            m = rx.search(line)
            if not m:
                continue
            value = m.group(1) if m.groups() else m.group(0)
            if PLACEHOLDER.search(value) or PLACEHOLDER.search(line.split("=")[0] if "=" in line else ""):
                continue
            hits.append((str(p.relative_to(root)), i, label, mask(value)))
            break
    return hits


def check_env_files(root):
    notes = []
    gi = root / ".gitignore"
    ignored = gi.read_text(encoding="utf-8", errors="replace") if gi.exists() else ""
    ignored_has_env = bool(re.search(r"^\s*\.env\b", ignored, re.M))
    for p in root.rglob(".env*"):
        rel = p.relative_to(root)
        if any(x in SKIP_DIRS for x in rel.parts) or p.name.endswith((".example", ".sample", ".template")):
            continue
        if p.is_file() and not ignored_has_env:
            notes.append(f"{rel}: env file present but .gitignore does not exclude `.env`; "
                         "risk of committing secrets")
    return notes


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    root = Path(args[0] if args else ".").resolve()
    hits = []
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root)
        if not p.is_file() or any(x in SKIP_DIRS for x in rel.parts):
            continue
        if p.suffix.lower() in SKIP_EXT or p.name.endswith(".min.js"):
            continue
        hits += scan_file(p, root)
    notes = check_env_files(root)
    for f, ln, label, val in hits:
        print(f"{f}:{ln} - {label}: {val}")
    for n in notes:
        print("NOTE -", n)
    print(f"\nSummary: {len(hits)} suspected secrets, {len(notes)} env-file notes.")
    if hits:
        print("If a real secret: treat as leaked, revoke and issue a new key, move it to env vars; "
              "purge from git history if committed.")
    return 1 if hits or (notes and "--strict" in sys.argv) else 0


if __name__ == "__main__":
    sys.exit(main())
