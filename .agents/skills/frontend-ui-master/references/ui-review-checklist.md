# UI review

Use when the user asks to "review/audit the UI" or before reporting a screen done. Read the files or run the real page, go through each group, and report violations in the template at the end. If the environment has skill `web-design-guidelines` (Vercel), it fetches the latest rules from Vercel's source; prefer that version when the two differ.

## Accessibility

- Icon-only buttons have `aria-label`; controls have labels (`<label>` or `aria-label`).
- Clickable elements use the right tag (`<button>`, `<a>`), operable by keyboard (Enter/Space).
- Images have `alt` (decorative: `alt=""`); decorative icons hidden from screen readers (`aria-hidden="true"`).
- Updates not triggered by the user (toast, load results) have `aria-live`/`role="status"`.
- Use semantic tags (`<nav>`, `<main>`, `<header>`...) before ARIA; headings hierarchical (`h1`-`h6`) and a "skip to content" link if the menu is long.
- Headings have `scroll-margin-top` when a fixed bar covers them.
- Video/audio with content needs captions, transcript or description; playback controls keyboard-operable; decorative media hidden from screen readers.

## Focus

- Every interactive element has a visible focus state (`:focus-visible`); no `outline: none` without a replacement.
- Use `:focus-within` for control groups; sensible Tab order; modals trap focus inside and restore it on close.
- Sticky bars (header, footer, overlays) don't hide the focused element.

## Forms

- Inputs have `autocomplete`, meaningful names, correct `type` and `inputmode`; don't block paste.
- Labels are clickable (bound to the field); checkbox/radio hit area includes the label, no "dead zone" between label and box.
- Submit with Enter; submit button stays enabled until submission starts, then shows a submitting state.
- Errors appear next to the field, focus the first error field on submit; warn before leaving the page with unsaved data.
- Placeholders end with "…" and hint at sample data format; disable spellcheck (`spellcheck="false"`) for email, codes, usernames.

## Motion

- Respect `prefers-reduced-motion`.
- Animate only `transform`/`opacity`; no `transition: all`; set `transform-origin` correctly.
- Animations are interruptible (user action mid-way isn't blocked).
- SVG animation: put the transform on a wrapping `<g>` with `transform-box: fill-box` and `transform-origin: center`.
- Auto-running motion over about 5 seconds beside other content needs pause/stop/hide controls; silent decorative loops must stop under `prefers-reduced-motion`.

## Type

- Use a real ellipsis (`…`) and curly quotes in content; non-breaking space (`&nbsp;`) between number and unit, and between words that must stay together (e.g. "10 MB").
- Loading states end with "…" ("Loading…"); headings use `text-wrap: balance` where the browser supports it.
- Numbers in tables use `font-variant-numeric: tabular-nums`.

## Content handling

- Flexible text containers handle long content (`truncate`, `line-clamp`, `break-words`) and can shrink in flex (`min-width: 0`).
- Empty state for empty strings/arrays, no broken UI.
- Test with very short, normal, very long content.

## Images

- Have `width` and `height` (or `aspect-ratio`) to avoid layout jumps.
- Below-the-fold images lazy; key above-the-fold images load with priority.

## Performance

- Lists over about 50 items use virtualization or `content-visibility`.
- Animated images should use `<video autoplay muted loop playsinline>` instead of GIF, with a still fallback.
- Don't read layout (`getBoundingClientRect`, `offsetHeight`) during render or in loops.
- Controlled inputs don't lag while typing; use `preconnect` for external image/font origins; key fonts preloaded with `font-display`.

## Navigation and state

- URL reflects state (filters, tab, pagination, open panel).
- Links use `<a>` so middle-click/Ctrl+click works; destructive actions need confirmation or undo.

## Touch and interaction

- Drag, swipe, pinch, path-drawing gestures all have a tap/click and keyboard alternative (unless the gesture is essential); set `-webkit-tap-highlight-color` deliberately; `touch-action: manipulation`; touch targets large enough; `overscroll-behavior: contain` in modals/drawers; disable text selection and `pointer-events` during drag-drop; use `autoFocus` sparingly (mainly desktop, one primary field).

## Safe areas and layout

- Fixed edge bars use `env(safe-area-inset-*)`; avoid unnecessary horizontal scrollbars (check `overflow` carefully); use flex/grid instead of measuring sizes in JavaScript.

## Light/dark theme

- Set `color-scheme: dark` on `html` for dark mode so scrollbars and inputs get correct colors; `<meta name="theme-color">` matches the page background; native `<select>` has clear background and text color in dark mode.

## Localization

- Brand names, codes, identifiers wrapped in `translate="no"` so auto-translation doesn't break them. Format dates, times, numbers, currency with `Intl.DateTimeFormat`/`Intl.NumberFormat`, not hardcoded; determine language from the browser's request rather than guessing from IP address; correct `lang` on `html` (e.g. `vi`).

## Hydration (React/SSR)

- Inputs with `value` must have `onChange` (or use `defaultValue`); content depending on date/time/randomness or browser-only is handled so server and client don't mismatch (e.g. deliberate `suppressHydrationWarning` or compute after mount).

## Interaction states

- Buttons/links have `hover`; hover, active, focus states must stand out more than the resting state (increase contrast), not just change slightly.

## Common anti-patterns

- Disabled zoom; blocked paste; `transition: all`; removed `outline` without replacement; `<div onClick>` instead of a button; images without dimensions; unlabeled inputs; icon-only buttons without a name; large lists rendered in full; content with hardcoded dates/numbers in one language; using `alert()`; hiding scrollbars for no reason.

## Report template

One line per violation, with location:

```
src/components/Form.tsx:42 - icon-only button, missing aria-label
src/styles/app.css:118 - transition: all, change to transform and opacity
```

End with a one-line summary: items checked, violations, and what couldn't be checked (e.g. not tried on a real device).
