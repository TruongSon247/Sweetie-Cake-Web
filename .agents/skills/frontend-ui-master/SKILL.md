---
name: frontend-ui-master
description: Workflow for designing and coding distinctive, usable, responsive, accessible, fast web UI - pick a concrete aesthetic direction, build design tokens, cover all interaction states, review against a checklist, test across devices, tune React/Next.js performance. Use when asked to build or beautify a website/landing page/dashboard/web app UI (HTML/CSS/JS, React, Next.js, Vue, Tailwind), review or audit a UI, fix a bland look, mobile layout breakage or poor usability, or add forms, data tables, dark mode, animation. Vietnamese triggers - trang web, giao diện web, làm đẹp giao diện, giao diện đơn điệu, vỡ khung trên điện thoại, khó dùng, rà soát giao diện. Not for native mobile/desktop apps (use app-builder-pro), backend/database logic (use vibe-coding-fullstack), or running tests and deployment (use verify-and-ship).
---

# Frontend UI Master

Reply in the user's language (Vietnamese if the user writes Vietnamese); this file is in English only to save tokens.

Make web UI that is beautiful on purpose, works on every device, and is fast. This file is the workflow; details are in the `references/` folder, read only what you need.

**Combine with other skills if present.** If the environment has `frontend-design` (aesthetic direction), `web-design-guidelines` or `vercel-react-best-practices` (UI and React performance review), use them alongside: this skill covers workflow and checklists, they cover depth. On conflicts: aesthetics, prefer `frontend-design`; React performance, prefer `vercel-react-best-practices`; UI review, prefer the latest `web-design-guidelines`.

## Routing

| Task | Read |
|---|---|
| Aesthetic direction, type, color, layout, motion; write design brief | `references/art-direction.md` |
| Button/input states, loading/empty/error, forms, confirmations, tables, navigation, microcopy | `references/interaction-ux.md` |
| Responsive, contrast, keyboard, screen reader, reduced motion | `references/responsive-a11y.md` |
| React/Next.js: data fetching, bundle size, rendering, component structure | `references/react-performance.md` |
| Review/audit an existing UI, or self-check before reporting done | `references/ui-review-checklist.md` |
| Auto-scan UI code for common defects | `references/scripts.md` |

**Script (layer 3):** `audit_ui.py` statically scans for UI defects detectable by text patterns; run it first, then review the rest on the live page. Usage and limits: `references/scripts.md`.

## Workflow

1. **Understand the product.** Who uses it, what they do, what feeling it needs (trust, fun, luxury, speed). If unclear, ask 1-2 questions, no more.
2. **Pick a concrete aesthetic direction and write a 3-5 line "design brief" before coding.** Don't default to generic minimal SaaS. See `references/art-direction.md`.
3. **Build design tokens** as CSS variables: color (background, surface, text, muted text, accent, status), font sizes, spacing, radius, shadow, motion durations. Every component uses tokens; no hardcoded values.
4. **Build components with all states** (hover, focus-visible, active, disabled, loading, empty, error) and friendly forms. See `references/interaction-ux.md`.
5. **Responsive and accessible.** Mobile-first; check contrast, keyboard, reduced motion. See `references/responsive-a11y.md`.
6. **If using React/Next.js**, apply the performance and component-structure rules. See `references/react-performance.md`. Framework APIs change by version: check docs for the exact version first (skill `vibe-coding-fullstack` explains how).
7. **Review with the checklist** in `references/ui-review-checklist.md`, then fix violations.
8. **Self-check by actually running it.** Open the page, try about 375px, 768px, 1280px widths, dark mode (if any), and keyboard use. If a screenshot tool exists, look at the real image; for automated browser scripts use skill `verify-and-ship`. State what was and wasn't checked.

## Expected output

- Working code with clear structure (tokens in one place, reusable components).
- A short "design brief" at the top of the reply so the user sees the chosen direction and can change it.
- A short list of what was checked and remaining limits.

## Common mistakes

- Default font (Inter, Roboto, Arial) and white background with purple-blue gradient out of habit.
- Browser `alert()`/`confirm()` for feedback and confirmation.
- Only the "has data" state; forgetting loading, empty, error.
- Images and fonts loading and making content jump (layout shift).
- Dense motion everywhere instead of a few deliberate moments.
- Code polish not matching the vision: a vivid direction needs careful effects code; a minimal one needs restraint and precise detail.
