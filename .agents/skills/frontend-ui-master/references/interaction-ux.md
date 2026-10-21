# Interaction and UX

## States of every interactive component

Buttons, links, clickable cards, inputs must have:

- `hover`, `focus-visible` (keyboard navigation, clear ring, never remove `outline` without a replacement), `active` (pressed), `disabled` (with the reason if not obvious).
- Feedback within a few hundred ms; longer operations need a progress indicator.

## Three data states

Every area showing external data needs all three:

| State | How |
|---|---|
| Loading | Skeleton matching real content size (avoids layout shift) or spinner for short operations |
| Empty | Explain why it's empty and give a next action (create button, suggestion) |
| Error | Say what happened in plain language, with a retry button, no stack trace |

## Forms

- Each field has a real `label` (not just placeholder), format hint if needed, correct `type`, `inputmode` and `autocomplete`; don't block paste except on password/code fields.
- Show the error right under the field, say how to fix ("Password needs at least 8 characters"), keep entered data; after a failed submit, move focus to the first error field.
- Validate on blur or submit, not on every keystroke unless necessary.
- Disable the submit button or show "Submitting…" to prevent double submit.
- Support Enter to submit, and a sensible Tab order.

## Feedback and confirmation

- No browser `alert()`, `confirm()`, `prompt()`. Use toasts for light messages and custom modals for confirmation.
- Destructive actions (delete, cancel): state the consequence in the confirmation, danger button in a distinct color; offer undo instead of re-asking when possible.
- Toasts auto-close after a few seconds but must work with screen readers (`role="status"` or `aria-live`).

## Data tables and lists

- Sorting, filtering, search when data is large; pagination or virtual scroll for big lists.
- On narrow screens, turn tables into cards or allow deliberate horizontal scroll, never a broken layout.
- Right-align numbers, format by locale (thousands separator, currency, date/time).
- Long content (names, addresses) needs clear handling: truncate with "…", wrap, or line-clamp; flex cells must be allowed to shrink.

## Navigation

- Users always know where they are (active menu item, breadcrumb).
- URL reflects important state (filters, page, tab) for sharing and the Back button.
- Links use `<a>`, actions use `<button>`; never `<div onClick>` for clickable things.

## Touch and mobile

- Touch targets at least about 44x44px; enough spacing between adjacent buttons.
- Set `touch-action: manipulation` on clickable elements to remove the double-tap-zoom delay.
- Scrollable modals/drawers need `overscroll-behavior: contain` so scrolling doesn't leak to the page behind.
- Leave safe areas (`env(safe-area-inset-*)`) for fixed bars on notched or gesture-bar screens.
- Don't lock page zoom (avoid `user-scalable=no`, `maximum-scale=1`); inputs at 16px or larger so iOS doesn't auto-zoom on focus.

## Motion in interaction

- Use `transition` 150-300ms for hover/focus/expand; natural easing, not linear; transition only needed properties, never `transition: all`.
- Page transitions or list reordering may use the View Transitions API where the browser/framework supports it; always have a fallback.
- Disable or reduce under `prefers-reduced-motion: reduce`.

## Interface text (microcopy)

- Buttons name the specific action ("Save changes", "Create order") instead of "OK"/"Submit". Product copy must be in the product's language (these examples are English; write Vietnamese for a Vietnamese product).
- Error messages say what the user needs to do, don't blame, no technical jargon.
- Keep language and form of address consistent across the whole UI.

The full review checklist is in `references/ui-review-checklist.md`.
