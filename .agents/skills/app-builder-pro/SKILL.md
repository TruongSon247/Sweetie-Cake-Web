---
name: app-builder-pro
description: Architecture and building of Mobile (Android Java/Kotlin, iOS, React Native/Expo, Flutter) and Desktop (Python PyQt/PySide/Tkinter, Java Swing/JavaFX, C#, C++) apps - UI/logic separation, state and screen lifecycle, multithreading so the UI never freezes, smooth lists and animation. Use when building mobile apps or desktop software, multi-screen/window apps, screen rotation (xoay màn hình) or window resize, app bị đơ / Not Responding on DB reads or API calls, or state management (quản lý state). Not for web UI (use frontend-ui-master), server-side backend/DB (use vibe-coding-fullstack), or writing/running tests and release packaging (use verify-and-ship).
---

# App Builder Pro

Reply in the user's language (Vietnamese if the user writes Vietnamese); this file is in English only to save tokens.

Build mobile and desktop apps with clear architecture, no UI freezes, and data kept across rotation, window resize or screen changes. This file is the router; topic details are in the `references/` folder.

## Routing

| Task | Read |
|---|---|
| Pick an architecture, split UI / logic / data layers | `references/architecture.md` |
| Multiple screens/windows, rotation, resize, passing data, keeping state | `references/state-lifecycle.md` |
| App frozen, heavy tasks, DB/file I/O, network calls | `references/threading.md` |
| React Native / Expo (lists, animation, keyboard, safe area, navigation) | `references/mobile-rn-expo.md` |
| Auto-scan app code for UI-freeze and common React Native bugs | `references/scripts.md` |

**Script (layer 3):** `scan_app_pitfalls.py` finds blocking calls outside background threads and common React Native bugs; results are suspicions needing context review, still run the real app. Usage and limits: `references/scripts.md`.

## Core principles

1. **Identify platform and version first.** Android native, React Native/Expo, Flutter, PyQt, JavaFX differ. Read config files (`build.gradle`, `package.json`/`app.json`, `pubspec.yaml`, `requirements.txt`...) and version-matched docs before using any uncertain API (skill `vibe-coding-fullstack` covers version-specific doc lookup).
2. **UI only displays and receives input.** Business logic and data access live outside the UI layer so changing layout never means rewriting calculations or queries.
3. **The main UI thread stays free.** All heavy work runs in the background; update the UI only via the platform's safe mechanism.
4. **State survives configuration changes.** Rotation, resize, returning from background must not lose user input or reset lists.
5. **Flexible layout, no hard coordinates.** Use the platform's layout manager/constraints, not absolute positions.
6. **Clean up resources.** Close connections, cancel background tasks, unregister listeners when a screen/window closes.
7. **Work in runnable slices** (empty runnable app shell, then each screen/feature) and run after each slice. Detailed process is in skill `vibe-coding-fullstack` (small-slice implementation step).
8. **Verify before reporting done.** Try rotation, heavy tasks, network loss, denied permissions; tests and release packaging belong to skill `verify-and-ship`.

## Common pitfalls

- Hard positions (`setGeometry`, absolute `layout_margin`) hide text and buttons on other resolutions or rotation.
- `sleep()`, long loops, DB queries or network calls running directly on the UI thread.
- Modifying UI components from a worker thread, or connecting a plain function (not a slot of a UI-thread object) to a signal and assuming it runs on the UI thread.
- Holding references to closed screens/windows causes memory leaks.
- Forgetting to request permissions (camera, location, storage...) or to handle denial.
- Hardcoding URLs and API keys in source instead of per-environment config.
