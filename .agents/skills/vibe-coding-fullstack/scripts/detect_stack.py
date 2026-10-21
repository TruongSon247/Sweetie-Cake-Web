#!/usr/bin/env python3
"""Detect a project's tech stack and versions from dependency manifests.

Step 1 of docs-first: know the exact version before writing code.
Read-only, no network.

Usage:  python3 detect_stack.py [project_dir] [--all]
  --all : print all dependencies, not just key packages.
"""
import json
import re
import sys
from pathlib import Path

SKIP = {"node_modules", ".git", "venv", ".venv", "env", "__pycache__", "dist", "build",
        "target", ".next", ".nuxt", "vendor", ".gradle"}
KEY_JS = {"react", "react-dom", "next", "vue", "nuxt", "svelte", "@angular/core", "express",
          "fastify", "koa", "nestjs", "@nestjs/core", "vite", "webpack", "typescript",
          "tailwindcss", "prisma", "@prisma/client", "drizzle-orm", "mongoose", "sequelize",
          "typeorm", "expo", "react-native", "electron", "vitest", "jest", "playwright",
          "@playwright/test", "zod", "@tanstack/react-query", "swr", "zustand", "redux"}
KEY_PY = {"django", "flask", "fastapi", "sqlalchemy", "pydantic", "pytest", "pyside6",
          "pyqt5", "pyqt6", "tkinter", "requests", "httpx", "celery", "alembic", "numpy",
          "pandas", "opencv-python", "playwright", "uvicorn", "gunicorn"}


def walk(root, max_depth=3):
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root)
        if len(rel.parts) > max_depth + 1 or any(x in SKIP for x in rel.parts):
            continue
        if p.is_file():
            yield p


def read(p):
    try:
        return p.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""


def from_package_json(p, show_all):
    try:
        d = json.loads(read(p))
    except json.JSONDecodeError:
        return [("(package.json syntax error)", "?")]
    out = []
    for sec in ("dependencies", "devDependencies"):
        for name, ver in (d.get(sec) or {}).items():
            if show_all or name in KEY_JS:
                out.append((name, ver))
    if d.get("packageManager"):
        out.append(("packageManager", d["packageManager"]))
    if (d.get("engines") or {}).get("node"):
        out.append(("node (engines)", d["engines"]["node"]))
    return out


def from_requirements(p, show_all):
    out = []
    for line in read(p).splitlines():
        line = line.split("#")[0].strip()
        m = re.match(r"^([A-Za-z0-9_.\-]+)\s*(?:\[.*?\])?\s*([=<>~!]=?.*)?$", line)
        if m and not line.startswith("-"):
            name = m.group(1)
            if show_all or name.lower() in KEY_PY:
                out.append((name, (m.group(2) or "(unpinned)").strip()))
    return out


def from_pyproject(p, show_all):
    text = read(p)
    out = []
    m = re.search(r"requires-python\s*=\s*[\"']([^\"']+)", text)
    if m:
        out.append(("python (requires-python)", m.group(1)))
    for dep in re.findall(r"[\"']([A-Za-z0-9_.\-]+)\s*(?:\[.*?\])?\s*([=<>~!][^\"']*)?[\"']", text):
        name, ver = dep
        if (show_all or name.lower() in KEY_PY) and re.match(r"^[A-Za-z]", name):
            out.append((name, ver.strip() or "(unpinned)"))
    return out


def from_composer(p, show_all):
    try:
        d = json.loads(read(p))
    except json.JSONDecodeError:
        return []
    return [(k, v) for sec in ("require", "require-dev") for k, v in (d.get(sec) or {}).items()]


def from_go_mod(p, show_all):
    text = read(p)
    out = []
    m = re.search(r"^go\s+(\S+)", text, re.M)
    if m:
        out.append(("go", m.group(1)))
    out += re.findall(r"^\s*([\w./\-]+)\s+(v[\w.\-+]+)", text, re.M)[: (None if show_all else 15)]
    return out


def from_cargo(p, show_all):
    text = read(p)
    out = []
    in_dep = False
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("["):
            in_dep = "dependencies" in s
            continue
        m = re.match(r"^([A-Za-z0-9_\-]+)\s*=\s*(?:\"([^\"]+)\"|\{.*?version\s*=\s*\"([^\"]+)\")", s)
        if in_dep and m:
            out.append((m.group(1), m.group(2) or m.group(3)))
    return out


def from_pom(p, show_all):
    text = read(p)
    out = re.findall(r"<artifactId>([^<]+)</artifactId>\s*<version>([^<]+)</version>", text)
    m = re.search(r"<java.version>([^<]+)</java.version>", text)
    if m:
        out.insert(0, ("java.version", m.group(1)))
    return out if show_all else out[:15]


HANDLERS = {
    "package.json": from_package_json,
    "requirements.txt": from_requirements,
    "pyproject.toml": from_pyproject,
    "composer.json": from_composer,
    "go.mod": from_go_mod,
    "Cargo.toml": from_cargo,
    "pom.xml": from_pom,
}
MARKERS = {"build.gradle": "Gradle (Java/Kotlin/Android)", "build.gradle.kts": "Gradle (Kotlin DSL)",
           "Gemfile": "Ruby/Rails (Bundler)", "pubspec.yaml": "Flutter/Dart", "app.json": "Expo/React Native (app.json)",
           "tsconfig.json": "TypeScript", "Dockerfile": "Docker", "docker-compose.yml": "Docker Compose",
           "next.config.js": "Next.js (config)", "next.config.mjs": "Next.js (config)",
           "vite.config.ts": "Vite (config)", "vite.config.js": "Vite (config)"}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    show_all = "--all" in sys.argv
    root = Path(args[0] if args else ".").resolve()
    if not root.is_dir():
        print(f"Not a directory: {root}")
        return 2
    found = False
    print("STACK DETECTED:")
    for p in walk(root):
        rel = p.relative_to(root)
        if p.name in HANDLERS:
            items = HANDLERS[p.name](p, show_all)
            if items:
                found = True
                print(f"\n[{rel}]")
                for name, ver in items:
                    print(f"- {name} {ver}")
        elif p.name in MARKERS:
            found = True
            print(f"\n[{rel}] {MARKERS[p.name]}")
    if not found:
        print("(no dependency manifest found; ask the user for language and version)")
        return 1
    print("\nNote: versions like ^1.2.3 or >=1.2 are only allowed ranges; "
          "the real version is in the lockfile or a version command. If unclear, ask the user.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
