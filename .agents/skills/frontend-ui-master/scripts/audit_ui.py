#!/usr/bin/env python3
"""Static scan of web UI code for common defects from the UI review checklist.

Catches what text patterns can detect (fast, cheap). Does NOT replace opening the real
page, keyboard testing, contrast checks and phone testing.
Read-only; changes nothing.

Usage:  python3 audit_ui.py [dir_or_file ...] [--strict]
Extensions scanned: .html .htm .css .scss .jsx .tsx .js .ts .vue .svelte
Exit code 1 if any "ERROR" item (or any item with --strict).
"""
import re
import sys
from pathlib import Path

EXT = {".html", ".htm", ".css", ".scss", ".jsx", ".tsx", ".js", ".ts", ".vue", ".svelte"}
SKIP = {"node_modules", ".git", "dist", "build", ".next", ".nuxt", "coverage", "vendor", "venv"}
MARKUP = {".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte"}
STYLE = {".css", ".scss", ".html", ".htm", ".vue", ".svelte", ".jsx", ".tsx"}
SCRIPT = {".js", ".ts", ".jsx", ".tsx", ".vue", ".svelte", ".html", ".htm"}

findings = []  # (level, file, line, message)


def line_of(text, pos):
    return text.count("\n", 0, pos) + 1


def add(level, f, text, pos, msg):
    findings.append((level, f, line_of(text, pos), msg))


def tags(text, name):
    """Get opening tags <name ...> (multi-line too, ignoring > inside {...})."""
    out = []
    for m in re.finditer(r"<" + name + r"(?=[\s/>])", text):
        i, depth, quote = m.end(), 0, None
        while i < len(text):
            c = text[i]
            if quote:
                if c == quote:
                    quote = None
            elif c in "\"'":
                quote = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth = max(0, depth - 1)
            elif c == ">" and depth == 0:
                break
            i += 1
        out.append((m.start(), text[m.start():i + 1], i + 1))
    return out


def audit(path, root):
    ext = path.suffix.lower()
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return
    f = str(path.relative_to(root)) if path.is_relative_to(root) else str(path)

    if ext in STYLE:
        for m in re.finditer(r"transition\s*:\s*all\b", text):
            add("ERROR", f, text, m.start(), "`transition: all`: list properties explicitly (prefer transform, opacity)")
        for m in re.finditer(r"outline\s*:\s*(?:none|0)\b", text):
            start = text.rfind("{", 0, m.start())
            end = text.find("}", m.end())
            block = text[start + 1: end if end != -1 else len(text)]
            selector = text[max(0, text.rfind("}", 0, start) + 1): start]
            if not re.search(r"box-shadow|border|outline-offset|ring", block) and "focus-visible" not in selector:
                add("ERROR", f, text, m.start(), "`outline` removed with no focus-state replacement (border, shadow) in the same rule")
        for m in re.finditer(r"(?<![\w-])100vh\b", text):
            add("HINT", f, text, m.start(), "`100vh` is covered by the address bar on mobile: consider `100dvh`")
        for m in re.finditer(r"scrollbar-width\s*:\s*none|::-webkit-scrollbar\s*\{\s*display\s*:\s*none", text):
            add("HINT", f, text, m.start(), "hidden scrollbar: only with a clear reason")

    if ext in MARKUP or ext in SCRIPT:
        for m in re.finditer(r"user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0)?(?![\d.])", text):
            add("ERROR", f, text, m.start(), "page zoom locked (viewport): remove `user-scalable=no`/`maximum-scale=1`")
        for m in re.finditer(r"(?<![\w.$])(alert|confirm|prompt)\s*\(", text):
            add("SUSPECT", f, text, m.start(), f"browser `{m.group(1)}()`: use a custom toast/modal")
        for m in re.finditer(r"onPaste[^\n]{0,120}preventDefault|addEventListener\(\s*[\"']paste[\"'][^\n]{0,160}preventDefault", text):
            add("ERROR", f, text, m.start(), "paste into input blocked")

    if ext in MARKUP:
        for pos, tag, _ in tags(text, "div") + tags(text, "span"):
            if re.search(r"\bon[Cc]lick\b", tag) and not re.search(r"\brole\s*=", tag):
                add("ERROR", f, text, pos, "`<div|span onClick>`: use `<button>` (or `<a>` for navigation)")
        for pos, tag, _ in tags(text, "img"):
            if not re.search(r"\balt\s*=", tag):
                add("ERROR", f, text, pos, "`<img>` missing `alt` (decorative images use alt=\"\")")
            if not re.search(r"\bwidth\s*=|\bheight\s*=|aspect-ratio|\{\.\.\.", tag):
                add("SUSPECT", f, text, pos, "`<img>` missing `width`/`height` (may cause layout shift)")
        for m in re.finditer(r"<button\b(.*?)>(.*?)</button>", text, re.S):
            attrs, inner = m.group(1), m.group(2)
            visible = re.sub(r"<[^>]+>|\{[^}]*\}", "", inner).strip()
            if not visible and not re.search(r"aria-label|aria-labelledby|\btitle\s*=", attrs + inner):
                add("ERROR", f, text, m.start(), "button has no text (icon only) and no `aria-label`")
        for pos, tag, end in tags(text, "input") + tags(text, "textarea") + tags(text, "select"):
            if re.search(r"type\s*=\s*[\"']?(hidden|submit|button|reset|image)", tag):
                continue
            if re.search(r"aria-label|aria-labelledby|\{\.\.\.", tag):
                continue
            idm = re.search(r"\bid\s*=\s*[\"']([^\"']+)", tag)
            before = text[max(0, pos - 200):pos]
            wrapped = bool(re.search(r"<label\b[^>]*>(?:(?!</label>).)*$", before, re.S))
            has_for = bool(idm and re.search(r"(?:for|htmlFor)\s*=\s*[\"']" + re.escape(idm.group(1)), text))
            if not (wrapped or has_for):
                add("SUSPECT", f, text, pos, "input has no visible label (`<label for>`, wrapping `<label>` or `aria-label`)")
        if ext in {".html", ".htm"}:
            if re.search(r"<html\b", text) and not re.search(r"<html\b[^>]*\blang\s*=", text):
                add("ERROR", f, text, text.find("<html"), "`<html>` missing `lang` attribute (e.g. lang=\"vi\")")
            if "<head" in text and not re.search(r"name\s*=\s*[\"']viewport", text):
                add("ERROR", f, text, text.find("<head"), "missing meta viewport tag")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    roots = [Path(a).resolve() for a in (args or ["."])]
    files, base = [], None
    for r in roots:
        if r.is_file():
            files.append(r)
            base = base or r.parent
        else:
            base = base or r
            for p in sorted(r.rglob("*")):
                rel = p.relative_to(r)
                if p.is_file() and p.suffix.lower() in EXT and not any(x in SKIP for x in rel.parts) \
                        and not p.name.endswith((".min.js", ".d.ts")):
                    files.append(p)
    css_text = ""
    for p in files:
        audit(p, base)
        if p.suffix.lower() in {".css", ".scss"}:
            css_text += p.read_text(encoding="utf-8", errors="replace")
    if re.search(r"(?:animation|transition)\s*:", css_text) and "prefers-reduced-motion" not in css_text:
        findings.append(("SUSPECT", "(whole project)", 0, "animation/transition present but no `prefers-reduced-motion` in CSS"))
    order = {"ERROR": 0, "SUSPECT": 1, "HINT": 2}
    findings.sort(key=lambda x: (order[x[0]], x[1], x[2]))
    for lvl, f, ln, msg in findings:
        loc = f"{f}:{ln}" if ln else f
        print(f"[{lvl}] {loc} - {msg}")
    n = {k: sum(1 for x in findings if x[0] == k) for k in order}
    print(f"\nScanned {len(files)} files. ERROR: {n['ERROR']}, SUSPECT: {n['SUSPECT']}, HINT: {n['HINT']}.")
    print("Not checkable by static scan: color contrast, Tab order, modal focus trap, "
          "layout at 375/768/1280px, long content, dark mode. Check on the live page.")
    return 1 if n["ERROR"] or ("--strict" in sys.argv and findings) else 0


if __name__ == "__main__":
    sys.exit(main())
