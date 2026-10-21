# State and screen lifecycle

Goal: users rotate, resize the window, or switch between screens without losing typed data or having the list they're viewing reset.

## State categories

| Type | Examples | Keep where |
|---|---|---|
| Transient UI state | text being typed, scroll position, selected tab | ViewModel / screen state; save and restore when needed |
| Application state | logged-in user, cart | Shared store (shared ViewModel, context, controlled singleton) |
| Durable data | records, settings | DB / file / service; never rely on memory |

## Configuration changes (rotation, window resize)

- **Android:** Activity is recreated on rotation. Keep state in `ViewModel`; use `rememberSaveable`/`onSaveInstanceState` for small state that must survive even process death by the OS. Never hold `Context`/`View` references in a ViewModel.
- **React Native / Flutter:** state lives in a stable parent component/Widget or a store; check layout on orientation change (`useWindowDimensions` in RN, `LayoutBuilder`/`MediaQuery` in Flutter).
- **PyQt / Swing / JavaFX:** use layout managers (`QVBoxLayout`, `QGridLayout`, `QSizePolicy`; `BorderPane`, `GridPane`) so components flex; keep data in the model, not in widgets, so resizing loses no data.
- Test both landscape and portrait, smallest and largest window, and split-screen mode if the platform has it.

## Multiple screens and windows

- Pass data between screens as small navigation params (id, key), then let the destination load data from the Repository; don't pass large objects or keep cross-references between screens.
- Results from a child screen/dialog use the platform's standard mechanism (Activity Result API, callback/signal, navigation result).
- Dialogs and child windows: close properly, release resources, and update the main screen via signal/callback/shared state instead of editing another screen's widgets directly.
- Back must behave predictably: return to the previous screen with its previous state.

## Lifecycle

- Register listeners (events, sensors, data streams) when the screen is visible and unregister when hidden/closed.
- Cancel screen-bound background tasks when the screen closes (lifecycle-bound scope such as `viewModelScope` on Android).
- Save drafts of important data when the app goes to background, since the OS may kill the process.
- On desktop window close: close DB connections, stop background threads, save needed state.

## Checks

1. Type data into a form, rotate or resize the window: data intact?
2. Scroll a list to the middle, open detail, go back: same position?
3. Open and close a dialog many times: does memory keep growing?
4. Send the app to background and reopen later: sensible state?
