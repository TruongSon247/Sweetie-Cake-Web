# Automated check scripts (layer 3)

Anything detectable by text pattern: run the script instead of reading every file. Scripts only read files, change nothing, need no network, only Python 3. If unable to run, review by hand using `references/threading.md` and `references/mobile-rn-expo.md`. Commands below run from the file's location, or use the full path.

## scan_app_pitfalls.py: common desktop and React Native bugs

- **Use when:** app frozen/Not Responding, or before handing over a desktop/mobile app.
- **Run:** `python3 scan_app_pitfalls.py [dir ...] [--strict]`
- **Desktop (Python Qt/Tkinter/wx), only in files importing a GUI library:** blocking calls (`time.sleep`, `requests`, `urlopen`, `httpx`, `sqlite3.connect`, `subprocess.run`, `while True`) inside a function that is not a background function; `processEvents()`; `QThread` subclasses; signals connected to `lambda`. Functions passed to `runner.start(...)`, `Thread(target=...)`, `submit(...)` or named `run`/`worker`/`_worker_*` count as background.
- **React Native:** `ScrollView` + `.map()`; `{number && <X/>}` and `{string && <Text>}`; scroll position stored with `useState`; legacy `Touchable*`; `Dimensions.get`; token/password in `AsyncStorage`; JS navigation stack.
- **Output:** `[level] file:line - message` plus a summary; exit code 1 if any ERROR (or any finding with `--strict`). Levels: ERROR, SUSPECT, HINT.
- **Limits:** text-pattern scan, cannot tell which function really runs on the UI thread; SUSPECT items need context review. Does not replace running the real app: rotate, resize the window, run long tasks and check the UI still responds.

Full code is in `scripts/scan_app_pitfalls.py`.
