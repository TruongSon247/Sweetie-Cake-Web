# Aesthetic direction

Goal: a UI with personality that fits the product and is genuinely usable, not generic "AI look". Finish this before writing HTML/CSS.

## Tie to the subject

If the request doesn't state the product, audience and main task of the UI, propose one concrete option and confirm with the user. Memorable visual choices come from the subject itself: its industry, materials, the field's own language. A UI for kids' toys and a dashboard for financial analysts must look completely different. Use the product's real content throughout, and open the page with the most characteristic thing of the subject (a headline, an image, a try-it action, a meaningful number), not by default with a "big number + small label + gradient" block.

## Four questions before designing

1. **Purpose:** what problem does the UI solve, who uses it, in what setting (office, outdoors, at night)?
2. **Tone:** pick a clear extreme and commit (see suggestions below) instead of diluting everything.
3. **Technical constraints:** framework, performance, browsers, accessibility.
4. **Differentiator:** one thing users will remember after closing the page.

Clear intent executed precisely matters more than boldness: both vivid and restrained directions are good if deliberate.

## Design brief (write before coding)

```
Product / audience: ...
Three emotion keywords: e.g. "warm, handmade, trustworthy"
Aesthetic direction: one specific name (see suggestions below)
Layout: e.g. asymmetric grid, long single magazine-style column, bento
Type: one heading font + one body font, why chosen
Color: background, surface, text, one main accent, one secondary
Memorable moment: one effect or detail that sets the page apart
```

## Aesthetic directions (pick one and commit, don't half-mix)

- Magazine / editorial: large serif type, generous whitespace, clear column grid.
- Luxury minimal: few elements, subtle contrast, small precise details.
- Handmade / organic: earth tones, paper texture, soft rounded corners, hand-drawn illustration.
- Industrial / utility: mono type, dense grid, high information density, warning colors as accents.
- Retro-futuristic: neon on dark, geometric type, glowing lines.
- Brutalist: big blocks, thick borders, bold flat colors, deliberately "raw" layout.
- Playful: saturated colors, big shapes, bouncy motion.
- Maximalist: many layers, patterns, dense effects; needs careful code to keep order.

Choose by product: a finance dashboard suits "utility" or "minimal", a craft coffee page suits "organic", a developer tool suits "industrial".

## Avoiding the rut

AI-generated UI currently falls into a few patterns regardless of subject. They aren't wrong, but they're defaults, not choices: (1) warm cream background + high-contrast serif + terracotta accent; (2) near-black background + one lime or red-orange accent; (3) newspaper layout with thin rules, no rounded corners, dense columns; (4) SaaS card set: content split into identical cards, same radius, same pale gray shadow, decorative gradient background; (5) "template decorations": letter-spaced UPPERCASE label above every heading, info strings joined by middle dots, "WORD — thin" labels, tinted black instead of black, mono type for small labels, an "→" arrow after every link.

Rule: if the request already fixes a direction, follow exactly that, even if it matches a pattern above. Where the request leaves room, don't trade that freedom for a default.

Work in two passes: (a) write a compact plan: 4 to 6 named colors with codes, font roles, layout idea (one sentence, with a text sketch if comparing options, stating left/center/justified alignment), and the principles that make this page distinct; (b) check the plan against the request before coding: wherever it resembles what you'd make for any similar page rather than being chosen for this request, fix it, and say what you changed and why. Only then start coding.

Visual structure is information: borders, numbering, small labels, dividers must encode something about the content. Number 01/02/03 only when the content truly is a sequence (steps, timeline). Don't emphasize a single word in a heading with italic/bold/color, don't uppercase whole labels, don't add small labels above content unless needed.

Restraint: concentrate boldness in one place. Make one element the memorable thing, keep everything around it quiet and disciplined, drop decoration that doesn't serve the request. Before finalizing, look at the whole and remove one detail. If a screenshot tool exists, capture and view the real image to self-critique.

When writing CSS, watch selector specificity: a class like `.section` and tag selectors often cancel each other, especially for padding/margin between sections.

## Type

- Pairs with clear contrast: a heading with character, readable body. Avoid the same default system font for everything.
- Avoid fonts that became "AI defaults" (Inter, Roboto, Arial, and repeatedly chosen names like Space Grotesk). Choose per project to fit the direction.
- Use a consistent type scale (e.g. ratio 1.25) and limit the number of weights.
- Text line width about 60-75 characters (under 80; serif may run slightly longer and should have more generous `line-height` than sans), `line-height` about 1.5-1.7 for paragraphs.
- Check the font fully supports Vietnamese diacritics before choosing.
- Use `font-display: swap` and preload key fonts to avoid text jumping.

## Color

- One main accent used deliberately for the primary action; status colors (success, warning, error) separate. A dominant palette with one sharp accent usually beats many evenly split colors.
- Neutrals with a slight tint (a bit warm or cool) instead of pure gray.
- Declare with CSS variables for both light and dark modes; ensure enough contrast in both.
- Change direction between projects: not always a light background, not always a purple gradient.

## Layout and detail

- One clear focal point per screen; the primary action button stands out above everything else.
- Break the grid deliberately (overlap, offset, scale up) in one or two places for emphasis, not everywhere.
- Use space with intent: either airy or dense, avoid evenly "medium" spacing.
- Create depth with textured backgrounds, subtle gradients, shadows, borders, pattern overlays; don't leave the background flat and empty if the direction needs material.
- Don't use identical rounded cards for everything; vary size and rhythm.

## UI text (microcopy)

UI text exists so users understand and use things easily, not to decorate. Write from the user's view, name things by what they understand, not by how the system is built (users "manage notifications", not "configure webhooks"). A button says exactly what will happen ("Save changes", not "Submit") and an action keeps its name across the flow (button "Publish" then message "Published"). Errors and empty states are when to give directions: say what happened and how to fix it, no long apologies, no vagueness; an empty screen is an invitation to act. Everyday tone, simple verbs, no extra words. Examples here are in English; product copy follows the product's language.

## Motion

- Motion not triggered by the user: use sparingly and deliberately; slide-in reveal on every section and bobbing hover on every card are recognizable defaults. Motion responding to user action (open, expand, confirm) is always fine.
- Prefer one impressive moment (e.g. elements appearing in sequence on page load) over scattered effects.
- For plain HTML/CSS prefer CSS solutions; with React a motion library is OK if the project already has one.
- Micro-interactions (hover, press) at 150-300ms, use `transform` and `opacity` for smoothness.
- Respect `prefers-reduced-motion`.

## Avoid

- Default fonts, white background + purple-blue gradient, three identical-card grid, meaningless decorative icons.
- Copying a famous UI wholesale; take inspiration, don't lift it.
- Choosing the same direction every time; vary per product.
- Bold direction but sloppy code (or restrained direction but careless detail): code craft must match the vision.
