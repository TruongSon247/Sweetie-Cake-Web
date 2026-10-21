# Responsive and accessibility

## Responsive

- Mobile-first, expand with `min-width` media queries or container queries.
- Layout with CSS Grid and Flexbox; spacing on a 4px or 8px multiple scale, stored as tokens.
- Use relative units (`rem`, `%`, `fr`, `clamp()`) for type and spacing; `clamp()` suits fluid font sizes.
- Add the viewport tag: `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- Minimum check at about 375px, 768px, 1280px and phone landscape; no unintended horizontal scroll.
- Full-screen height on mobile: use `100dvh`, not `100vh`, to avoid the address bar covering content.
- Devices with notch/nav bar: use `env(safe-area-inset-*)` for elements stuck to screen edges.
- Primary touch targets at least about 44x44px, with enough spacing between them.
- Images scale (`max-width: 100%`); use `srcset`/`sizes` or the framework image component to load the right size.

## Avoid layout shift

- Set `width` and `height` (or `aspect-ratio`) on images, video, iframes.
- Reserve space for late-loading content (correctly sized skeleton, banner, ads).
- Load fonts with `font-display: swap` and pick a fallback font close in size to the main font.

## Dark mode

- Define color tokens for both modes; default to `prefers-color-scheme` and let users override.
- Don't just invert: recheck shadows, borders, images and charts on dark backgrounds.
- Declare `color-scheme` so native browser parts (scrollbar, inputs) match the mode.

## Accessibility

- **Contrast:** normal text at least 4.5:1; large text and UI components (input borders, icons) at least 3:1. Check both light and dark.
- **Semantic HTML:** `header`, `nav`, `main`, `footer`, `h1..h6` in order, `button`, `a`, `label`, `ul/li`. Add ARIA only when plain HTML isn't enough.
- **Keyboard:** everything operable with Tab/Enter/Space/Esc; clear focus ring; modal keeps focus inside and returns focus on close.
- **Images:** descriptive `alt` for meaningful images, `alt=""` for decorative.
- **Forms:** `label` correctly bound; errors linked to the field with `aria-describedby`; never color alone for status.
- **Motion:** respect `prefers-reduced-motion`; no rapidly flashing content.
- **Text:** allow zoom to 200% without breaking layout; don't block zoom.
- **Language:** set the correct `lang` on `<html>` (e.g. `vi` for Vietnamese content).

## Quick check before reporting done

1. Resize the window; try 375px and 1280px.
2. Run the whole main flow with keyboard only.
3. Turn on dark mode, recheck contrast.
4. Reload on a slow network (simulated), watch for layout shift.
5. Run an automated checker if available (Lighthouse, axe) and fix serious issues.
