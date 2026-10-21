# React / Next.js: performance and component structure

Rules are ordered by typical impact, largest first. Fix in this order: waterfalls and bundle size usually matter more than any later micro-optimization. For large projects or depth, also use skill `vercel-react-best-practices` if present (70 rules with good/bad examples). Always check the official docs for the installed version (React and Next.js APIs change fast); some features below exist only in newer versions.

## 1. Avoid waterfalls (biggest impact)

- Independent requests must run in parallel (`Promise.all`), not sequential `await`.
- Start loading data as early as possible (on server/route/loader if the framework allows) instead of waiting for component mount then fetching.
- Only `await` in the branch that really needs the result; check cheap conditions before waiting on expensive work.
- When two sibling components need separate data, let each load its own (on server) or use `Suspense` so the slow part doesn't block the fast part.
- Use a client-side cache/data-sync library (React Query, SWR or equivalent) to remove duplicate requests; don't hand-rewrite a cache with manual `useEffect`.

## 2. Bundle size

- Import directly from the needed module; avoid "barrel files" (`index.ts` re-exports) and importing a whole library for one function.
- Split code (dynamic import / lazy) for heavy parts not needed immediately: charts, editors, rarely used modals.
- Load non-essential third-party libraries (analytics, chat, tracking) after the page is interactive.
- Preload what's about to be used when the user hovers or focuses the button that opens it.
- With frameworks that have Server Components: components are server by default, mark client (`"use client"`) only for parts needing state or events, as deep in the tree (near leaves) as possible.
- Use a bundle analyzer before optimizing by feel.

## 3. Server side (Next.js / Server Components)

- Treat Server Actions as public endpoints: authenticate and authorize inside each action, not just by the UI hiding the button.
- Don't push excess data across the server/client boundary: pass only fields the UI needs, and avoid passing the same data twice in two forms.
- Use `React.cache` (or the framework's cache) so two places in one request don't query twice.
- Side work that doesn't affect the response (logging, sending analytics) goes after the response is sent via mechanisms like `after()` if the framework version supports it.
- Don't keep per-request mutable state in module-level variables in Server Components/SSR: modules are shared across requests, so one user's data can leak to another. Per-request state goes through parameters, `React.cache` or request context.
- Read static assets (fonts, logos) once at module level instead of every request.

## 4. Client-side data fetching

- Use a shared cache so many components use the same data without refetching.
- Attach scroll/touch listeners as `passive` when not calling `preventDefault`.
- Locally stored data (`localStorage`) should have a version in the key and store only needed fields; wrap in `try/catch` since it may be blocked.

## 5. Unnecessary re-renders

- Keep state close to where it's used; avoid large state at the tree root that re-renders everything.
- Derivable values are computed during render, not stored as separate state synced with `useEffect`.
- A value only read in an event handler: read it there (or use a ref), don't subscribe to the whole state so the component re-renders on every change.
- Update state from the previous value in functional form (`setX(prev => ...)`); initialize expensive state with a function (`useState(() => computeValue())`).
- `useEffect`/`useMemo` dependencies: prefer primitives over objects recreated each time.
- `useMemo`, `useCallback`, `memo` only after measuring a problem or to keep a reference stable for dependencies; don't sprinkle everywhere. If the project enables React Compiler, let the compiler handle most of this.
- Stable, unique `key` for list items (no index if the list reorders).
- Low-priority updates (filter, search) use `useDeferredValue`/`useTransition` when the React version supports them.
- Avoid constantly creating new objects/functions that defeat `memo` on heavy child components.
- Don't define a component inside another component: each render is a new component type so the whole subtree is destroyed and rebuilt (state lost too). Move it outside or pass data via props.
- Values that change very fast without the UI needing to redraw each time (mouse position, timers) go in `useRef` instead of `useState`.
- A value needed only in an event handler that must not re-run the effect: use something like `useEffectEvent` if the React version supports it, and don't put its result in the dependency array.

## 6. Rendering performance

- Long lists use virtualization, or `content-visibility: auto` for off-screen blocks.
- Hoist static JSX and constants out of the component so they aren't recreated each render.
- Conditional rendering with a ternary or explicit comparison when the value may be `0` or an empty string; `{count && <X />}` renders the number `0`.
- For UI depending on client-side values (light/dark theme), avoid flicker on page load by setting the value early (e.g. a small script in the head) instead of waiting for a later effect.
- SVG animation: wrap the SVG element in a `div` and animate the `div` to get hardware acceleration.
- Showing/hiding heavy UI parts while keeping state (tabs, drawers): use `Activity` if the React version supports it, instead of destroying and rebuilding.

## 7. Plain JavaScript

- Repeated lookups use `Map`/`Set` instead of `array.find`/`includes` in loops.
- Merge multiple `filter`/`map` passes over the same large array into one when on a hot path.
- Exit early (early `return`) once there's a result; don't precompute what may not be used.
- Regexes and expensive functions go outside loops or outside the render function.
- Don't micro-optimize without measuring: prioritize sections 1 to 3.

## 8. Images, fonts, CSS

- Use the framework's image component (e.g. `next/image`) or `loading="lazy"`, `decoding="async"`, explicit dimensions.
- Above-the-fold image (LCP) loads with priority, not lazy.
- Fonts: limit variants, self-host or use the framework's optimization, `font-display: swap`.
- CSS: remove unused parts; avoid animations that change layout (`width`, `top`), use `transform` and `opacity`.

## 9. Component structure

- One responsibility per component; split logic (hooks) from presentation when logic is complex.
- Avoid "boolean prop explosion" (`isPrimary`, `isLarge`, `isOutline`...): use named variants (`variant="primary"`) or composition with `children` and compound components; prefer `children` over `renderX`-style props. More detail in skill `vercel-composition-patterns` if present.
- From React 19: `ref` is passed as a normal prop (no `forwardRef`) and `use()` replaces `useContext`; apply only when the project already uses React 19.
- Avoid passing props through many layers (prop drilling): composition first, context for truly global data (theme, user), a state library when needed.
- Reusable components live in a shared folder; components used by one page stay near that page.
- TypeScript: enable strict mode, type props and API data, avoid `any`.

## 10. Verification

- Use React DevTools Profiler or Lighthouse to measure before and after optimizing.
- Test the production build, not just dev mode, since performance differs a lot.
