---
name: vibe-coding-fullstack
description: Workflow from a short idea to running code - short spec first, DB and API design, check official docs for the exact version before writing, build in small slices, root-cause debugging, security review, and challenging high-risk decisions. Use whenever the user gives a project or feature idea, adds a feature to an existing project, designs tables, REST API, MVC, writes backend (Python, Java, PHP, Node.js, C++), uses a version-sensitive framework/library, or reports an error/traceback/"fixing this breaks something else" (sửa lỗi này lại ra lỗi khác, thêm tính năng, thiết kế CSDL), even without saying "spec" or "architecture". Not for web UI styling (use frontend-ui-master), mobile/desktop apps (use app-builder-pro), or running tests, review, cleanup, final deploy (use verify-and-ship).
---

# Vibe Coding Full-Stack

Reply in the user's language (Vietnamese if the user writes Vietnamese); this file is in English only to save tokens.

Turn natural-language requests into running software without breaking existing code. This file is only a router; details are in the `references/` folder. Read only the part needed, to avoid loading excess instructions.

## Step 0 - Identify the situation

| Situation | Do | Read |
|---|---|---|
| New project/feature, vague requirements | Write a short spec; wait for user approval of big decisions | `references/spec.md` |
| Need tables, REST API, MVC model | Design schema and API contract before coding | `references/database-api.md` |
| About to use a framework/library/service API you are unsure of, or a new version | Check official docs for the exact version, then write; cite source | `references/docs-first.md` |
| Spec exists and coding starts, or adding/editing in an existing project | Small vertical slices, run after each | `references/incremental.md` |
| Error, traceback, or a fix causes another error | Reproduce, localize, minimal patch, add a guard | `references/debugging.md` |
| Code touches login, money, user data, uploads, or handoff is near | Review by checklist | `references/security.md` |
| Hard-to-reverse or high-risk decision (architecture, migration, data deletion, permissions, payments) | Challenge it from an independent view before committing | `references/doubt.md` |
| Need the project's tech and versions, or to check secrets leaked in code | Run a script, do not read by hand | `references/scripts.md` |

**Scripts (layer 3):** if a machine can do it, run a script instead of reading by hand: `detect_stack.py`, `scan_secrets.py`. Usage and limits: `references/scripts.md`.

A request often passes through several rows in the order above. Small tasks (change a function, fix a string): just do them, no spec.

## Core principles

1. **Read the current state before proposing.** Check folder structure, config files (`package.json`, `requirements.txt`, `pom.xml`, `composer.json`...), naming conventions and how the project already works. Follow existing conventions instead of imposing your own.
2. **Check docs for the exact version.** Frameworks and libraries change APIs fast, so memory is often wrong. When unsure of an API: find the installed version, open the official docs for that version, write per the docs, and cite the source or say "unverified". See `references/docs-first.md`.
3. **Ask little, assume explicitly.** Ask (max 3 questions) only what changes the architecture. For smaller things pick a sensible default and list it under "Assumptions" for the user to correct.
4. **Small runnable slices.** Do not dump the whole system in one turn. Each slice needs a run command and a real result.
5. **Do not break what runs.** Do not delete, rename or change signatures of existing functions unless asked; if unavoidable, state who is affected and update everything together.
6. **Deliberate doubt on high-risk work.** For hard-to-reverse decisions, do not approve your own work: find weaknesses, verify with evidence, then commit. See `references/doubt.md`.

## Final report each turn

Reply briefly in 4 points: what was done; how it was run/checked and the real result; assumptions used (with doc sources if consulted); what is missing or risky. Never claim "done" without running it; at handoff switch to skill `verify-and-ship`.
