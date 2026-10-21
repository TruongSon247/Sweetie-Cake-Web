# React Native / Expo: field notes

For React Native apps, especially Expo projects. Always confirm the Expo SDK and React Native versions in use, then check version-matched official docs (APIs and recommended libraries change per SDK). If the environment has `vercel-react-native-skills` (Vercel) or Expo's skill set, use them for depth.

## Identifying the project

- `expo` in `package.json` means Expo; navigation is usually Expo Router (file-based) or React Navigation.
- Bare RN projects without Expo: Expo-specific guidance does not apply.
- Native changes (custom modules, libraries needing native code) may need a development build instead of Expo Go.

## Lists and performance (biggest impact)

- Use a virtualized list (`FlashList` or `LegendList`, or built-in `FlatList`) for every list that may grow long; no `ScrollView` + `map`, which renders all items up front.
- Lists with several row types: declare the row type (`getItemType` or the library's equivalent) for correct recycling.
- Provide a stable `keyExtractor`; if row height is fixed, use `getItemLayout`.
- Wrap row components in `React.memo`; keep `renderItem` stable (`useCallback`); don't create new objects/functions per row. If the project enables React Compiler, it handles most of this; then pull functions out of objects at the top of the render function (e.g. `const { push } = useRouter()` instead of calling `router.push(...)`), since destructured function references are more stable and keep memoization.
- Pass primitives to rows instead of large objects, so `memo` works.
- Don't subscribe to global state in every row if only handlers need it; select just the needed slice (selector).
- Images in lists: explicit size, a caching image component (e.g. `expo-image`), small images matching display size.
- Avoid heavy synchronous work on the JS thread; split it or move to native.

## Animation and gestures

- Smooth 60fps animation: prefer running on the UI thread (Reanimated) over per-frame state updates.
- Animate only `transform` and `opacity`; avoid animating `width`, `height`, `top`, `left`, which trigger layout recalculation.
- Gestures (drag, swipe): use a UI-thread gesture library (Gesture Handler) with Reanimated.
- Continuously changing values (scroll position, drag) stay in a Reanimated shared value or `useRef`, never pushed through `useState` (per-frame re-renders drop frames).
- Shared values should store the *real state* (e.g. `pressed` 0 or 1, `progress`), then derive display values (scale, opacity, offset) by interpolation; don't store display values directly.
- Animated press effects (shrink, fade on press): `Pressable` with `onPressIn/onPressOut` runs on the JS thread; for smoother, use `GestureDetector` with `Gesture.Tap()` and shared values to run on the UI thread.

## Layout and devices

- Safe area: on iOS scrolling screens prefer `contentInsetAdjustmentBehavior="automatic"` on the root `ScrollView` over wrapping in `SafeAreaView` or manual padding; for non-scrolling layouts or Android consistency use `react-native-safe-area-context` (`SafeAreaProvider`, `useSafeAreaInsets`).
- Keyboard covering inputs: `KeyboardAvoidingView` (different `behavior` on iOS and Android) or a dedicated library; test in long forms with `ScrollView`.
- Use `useWindowDimensions` to react to rotation instead of a one-off `Dimensions.get`.
- Measuring views: use `onLayout` to update on resize (and synchronous measurement at mount if the RN version supports it); avoid scattered `measure()` calls.
- Use flexbox; avoid hard pixel sizes for anything that must flex.
- Minimum touch size about 44x44; use `Pressable` (instead of legacy `Touchable*`) with clear press feedback.

## Rendering correctly

- Every string must be inside `<Text>`. Render conditionally with `{count > 0 && <X />}` or a ternary, never `{count && <X />}`: a `0` or empty string gets drawn outside `<Text>` and causes errors.
- Navigation: prefer the platform's native stack and tabs (native stack, native tabs if the version supports) over JS-drawn versions when native feel matters (e.g. avoid the JS `@react-navigation/stack`).
- Modals/bottom sheets: prefer native platform components or a proven library; test the Android Back button.
- Context menus, pickers, date pickers: use native components when available.

## Data and network

- Network via `fetch` or the project's client; wrap with React Query/SWR when caching, retry, refresh are needed.
- Handle loading, error, offline states; never leave a blank screen.
- Store tokens securely (`expo-secure-store` or equivalent), not plain in `AsyncStorage`.
- Public environment variables in the app are not secret: real keys go on the server, the app holds only public keys.

## Permissions and platform

- Request permissions (camera, location, notifications, photos) when needed, explain why, handle denial.
- Declare permission descriptions in config (`app.json`/`app.config.*`, Info.plist, AndroidManifest) as app stores require.
- Test both iOS and Android: differences in shadows, fonts, keyboard, Back button.
- Split code per platform with `Platform.select` or `.ios.tsx`/`.android.tsx` suffixes when needed.

## Config and monorepo

- Declare custom fonts via the Expo config plugin instead of loading at runtime when text must show from the first frame. Create `Intl` objects (date, number formatting) once outside the component and reuse them.
- Keep native-related package versions (Reanimated, Gesture Handler, Safe Area) matching what the Expo SDK recommends; use Expo's dependency check/fix command instead of choosing yourself.
- In a monorepo, native packages must be installed in the right RN app with only one version of each; duplicate versions cause baffling errors.

## Before handover

- Run on real devices or emulators for both platforms, on small and large screens.
- Try rotation, denied permissions, network loss.
- Switch to skill `verify-and-ship` for tests and release packaging (build, app signing, store upload).
