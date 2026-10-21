# Automated check script (layer 3)

For anything detectable by text patterns, run the script instead of reading files by eye. It only reads files, changes nothing, needs no network, only Python 3. If it can't run, review by hand with `references/ui-review-checklist.md`. Commands below run from the file's location, or use the full path.

## audit_ui.py: static scan for common UI defects

- **Use when:** asked to review a UI, or before reporting a screen done. Run first, then go through the rest of `references/ui-review-checklist.md`.
- **Run:** `python3 audit_ui.py [dir_or_file ...] [--strict]`
- **Scans:** `.html .css .scss .jsx .tsx .js .ts .vue .svelte`.
- **Catches (ERROR):** `transition: all`; removed `outline` without a border/shadow replacement in the same rule; viewport zoom lock; blocked paste; `<div|span onClick>`; `<img>` missing `alt`; icon-only button missing `aria-label`; `<html>` missing `lang`; missing meta viewport.
- **Suspect / hint:** `<img>` missing size; input with no visible label; `alert()/confirm()/prompt()`; animation without `prefers-reduced-motion`; `100vh` (consider `100dvh`); hidden scrollbar.
- **Output:** `[level] file:line - message`, sorted by level, plus a summary. Exit code 1 if any ERROR (or any item with `--strict`).
- **Limits:** text-pattern scan, so false positives (e.g. label in another component) and misses occur. Can't check color contrast, Tab order, modal focus trap, layout at 375/768/1280px, long content, dark mode: those need the live page.

Full code is in `scripts/audit_ui.py`.
