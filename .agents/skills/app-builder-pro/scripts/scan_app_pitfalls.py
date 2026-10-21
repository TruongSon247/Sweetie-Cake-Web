#!/usr/bin/env python3
"""Static scan for common desktop (Python Qt/Tkinter) and React Native app bugs.

Finds SUSPECT patterns a human must confirm: whether a blocking call really runs on the UI thread
needs context. Does not replace running the app. Read-only.

Usage:  python3 scan_app_pitfalls.py [dir ...] [--strict]
Exit code 1 if any "ERROR" finding (or any finding with --strict).
"""
import re
import sys
from pathlib import Path

SKIP = {"node_modules", ".git", "venv", ".venv", "__pycache__", "dist", "build", "Pods", ".gradle",
        "android", "ios", ".expo", "coverage"}
GUI_IMPORT = re.compile(r"^\s*(?:from|import)\s+(PySide[26]|PyQt[56]|tkinter|customtkinter|wx)\b", re.M)
BLOCKING = [
    (r"\btime\.sleep\s*\(", "`time.sleep()`"),
    (r"\brequests\.(?:get|post|put|delete|patch|head)\s*\(", "network call `requests`"),
    (r"\burllib\.request\.urlopen\s*\(", "network call `urlopen`"),
    (r"\bhttpx\.(?:get|post|put|delete|patch)\s*\(", "network call `httpx`"),
    (r"\bsqlite3\.connect\s*\(", "opening DB `sqlite3`"),
    (r"\bsubprocess\.(?:run|call|check_output|check_call)\s*\(", "synchronous subprocess"),
    (r"\bwhile\s+True\s*:", "`while True` loop"),
]
findings = []


def line_of(t, pos):
    return t.count("\n", 0, pos) + 1


def add(level, f, t, pos, msg):
    findings.append((level, f, line_of(t, pos), msg))


def scan_python(p, text, f):
    if not GUI_IMPORT.search(text):
        return
    # find functions run on a background thread to reduce false positives
    bg_names = set(re.findall(r"(?:JobRunner|runner)\.start\(\s*(\w+)|Thread\(\s*target\s*=\s*(\w+)|submit\(\s*(\w+)", text))
    bg_names = {n for tup in bg_names for n in tup if n}
    func_spans = [(m.start(), m.group(1)) for m in re.finditer(r"^\s*def\s+(\w+)\s*\(", text, re.M)]

    def enclosing(pos):
        name = None
        for start, n in func_spans:
            if start <= pos:
                name = n
            else:
                break
        return name

    for pat, label in BLOCKING:
        for m in re.finditer(pat, text):
            fn = enclosing(m.start())
            if fn in bg_names or fn in {"run", "worker", "job", "do_work"} or (fn or "").startswith(("_worker", "_job")):
                continue
            add("SUSPECT", f, text, m.start(),
                f"{label} in function `{fn or '(module level)'}`: if it runs on the UI thread the app freezes; "
                "move to a background thread (see JobRunner)")
    for m in re.finditer(r"\.processEvents\s*\(", text):
        add("SUSPECT", f, text, m.start(), "`processEvents()` usually hides UI-thread blocking; move heavy work to a background thread")
    for m in re.finditer(r"class\s+\w+\(QThread\)", text):
        add("HINT", f, text, m.start(), "`QThread` subclass: prefer QRunnable/JobRunner or worker + moveToThread")
    if re.search(r"\.connect\(\s*lambda", text) and re.search(r"(Thread|QRunnable|JobRunner)", text):
        for m in re.finditer(r"\.connect\(\s*lambda", text):
            add("HINT", f, text, m.start(), "signal connected to a lambda may run on the emitting thread; connect to a `@Slot` method of a UI-thread object")


def scan_rn(p, text, f):
    if not re.search(r"from\s+[\"']react-native[\"']|from\s+[\"']expo", text):
        return
    for m in re.finditer(r"<ScrollView\b", text):
        window = text[m.end(): m.end() + 1500]
        end = window.find("</ScrollView>")
        body = window[: end if end != -1 else len(window)]
        if re.search(r"\.map\s*\(", body):
            add("SUSPECT", f, text, m.start(), "`ScrollView` + `.map()`: use FlashList/LegendList/FlatList for lists that may be long")
    numeric = set()
    for m in re.finditer(r"\{\s*(?:[\w.?]+\.length|\w*[Cc]ount|\w*[Tt]otal|num\w*)\s*&&\s*<", text):
        numeric.add(m.start())
        add("ERROR", f, text, m.start(), "`{number && <X/>}`: a 0 is rendered outside `<Text>` and can crash the app; use `? : null` or `> 0 &&`")
    for m in re.finditer(r"\{\s*\w+\s*&&\s*<Text\b", text):
        if m.start() not in numeric:
            add("SUSPECT", f, text, m.start(), "`{string && <Text>}`: an empty string errors outside `<Text>`; use `? : null`")
    for m in re.finditer(r"onScroll[^\n]{0,200}set[A-Z]\w*\(", text):
        add("SUSPECT", f, text, m.start(), "scroll position in `useState` re-renders every frame; use a Reanimated shared value or ref")
    for m in re.finditer(r"\bTouchableOpacity\b|\bTouchableHighlight\b|\bTouchableWithoutFeedback\b", text):
        add("HINT", f, text, m.start(), "legacy `Touchable*`: use `Pressable`")
    for m in re.finditer(r"Dimensions\.get\s*\(", text):
        add("HINT", f, text, m.start(), "`Dimensions.get` does not update on rotation: use `useWindowDimensions`")
    for m in re.finditer(r"AsyncStorage\.setItem\(\s*[\"'][^\"']*(?:token|password|secret|jwt)[^\"']*[\"']", text, re.I):
        add("ERROR", f, text, m.start(), "token/password in `AsyncStorage` (unencrypted): use `expo-secure-store` or the OS keystore")
    for m in re.finditer(r"@react-navigation/stack[\"']", text):
        add("HINT", f, text, m.start(), "JS navigation stack: consider native stack for native feel")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    roots = [Path(a).resolve() for a in (args or ["."])]
    count = 0
    for r in roots:
        paths = [r] if r.is_file() else sorted(r.rglob("*"))
        base = r.parent if r.is_file() else r
        for p in paths:
            rel = p.relative_to(base)
            if not p.is_file() or any(x in SKIP for x in rel.parts):
                continue
            ext = p.suffix.lower()
            if ext not in {".py", ".js", ".jsx", ".ts", ".tsx"}:
                continue
            try:
                text = p.read_text(encoding="utf-8", errors="replace")
            except OSError:
                continue
            count += 1
            f = str(rel)
            (scan_python if ext == ".py" else scan_rn)(p, text, f)
    order = {"ERROR": 0, "SUSPECT": 1, "HINT": 2}
    findings.sort(key=lambda x: (order[x[0]], x[1], x[2]))
    for lvl, f, ln, msg in findings:
        print(f"[{lvl}] {f}:{ln} - {msg}")
    n = {k: sum(1 for x in findings if x[0] == k) for k in order}
    print(f"\nScanned {count} files. ERROR: {n['ERROR']}, SUSPECT: {n['SUSPECT']}, HINT: {n['HINT']}.")
    print("This is a text-pattern scan: confirm with context, then run the real app (rotate, resize the window, "
          "run long tasks) to make sure the UI does not freeze.")
    return 1 if n["ERROR"] or ("--strict" in sys.argv and findings) else 0


if __name__ == "__main__":
    sys.exit(main())
