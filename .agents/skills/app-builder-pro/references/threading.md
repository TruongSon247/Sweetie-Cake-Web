# Multithreading: keeping the UI smooth

The main UI thread both draws and handles input. If it is busy for more than a few tens of ms, the app stutters; busy for seconds, it is flagged "not responding".

## Rules

1. Heavy work runs off the UI thread: DB queries, file read/write, network calls, compression, image processing, large computation, AI model runs.
2. Never modify UI components from a worker thread. Send results to the UI thread via the platform mechanism.
3. No `sleep()` or wait loops on the UI thread.
4. Show progress and allow cancel if the work runs long.
5. Cancel background tasks when the screen/window closes; handle errors in background tasks and report them to the UI.
6. Prevent repeat clicks: disable the button or ignore new requests while a task is running.

## By platform

| Platform | Heavy work | Return result to UI |
|---|---|---|
| PyQt / PySide | `QThreadPool` + `QRunnable` (template below), or `QThread` + worker object (`moveToThread`) | Signal connected to `@Slot` of an object living on the UI thread (Qt queues safely) |
| Tkinter | `threading.Thread` or `concurrent.futures` | Put result in `queue.Queue`, UI thread polls via `after()`; never touch widgets from a worker thread |
| Java Swing | `SwingWorker` or `ExecutorService` | `SwingUtilities.invokeLater`, or SwingWorker `done()`/`publish()` |
| JavaFX | `Task`/`Service` on `ExecutorService` | `Platform.runLater` or bind `Task` properties (`messageProperty`, `progressProperty`) |
| Android (Kotlin) | Coroutines: `viewModelScope.launch(Dispatchers.IO)` | `StateFlow`/`LiveData` collected in UI; Compose uses `collectAsState` |
| Android (Java) | `ExecutorService` or WorkManager for durable work | `LiveData.postValue` or `Handler(Looper.getMainLooper())` |
| React Native | `async/await` for I/O; move heavy computation to a native module/worker or split it up | `setState`/store; avoid long synchronous tasks on the JS thread |
| Flutter | `async/await` for I/O; `Isolate`/`compute` for heavy computation | `setState`/state management; `FutureBuilder`/`StreamBuilder` |
| C# (WPF/WinForms) | `async/await` + `Task.Run` for heavy work | `await` returns to the UI thread; `Dispatcher.Invoke`/`Control.Invoke` |
| C++ (Qt) | `QtConcurrent`, `QThread` | Signal/Slot |

## PySide6 template (JobRunner)

Tested: 300 jobs (some failing), repeated calls, object destroyed with jobs still running; results always arrive on the correct UI thread.

```python
from PySide6.QtCore import QObject, QRunnable, QThreadPool, Signal, Slot


class JobRunner(QObject):
    """Create on the UI thread. Runs a heavy function on a background thread; results return via signal."""

    done = Signal(object)  # result of the finished function
    failed = Signal(str)   # error message if the function raised

    def start(self, job):
        """job: no-arg function, runs on a background thread. NEVER touch the UI inside job."""
        QThreadPool.globalInstance().start(_Task(job, self))


class _Task(QRunnable):
    def __init__(self, job, runner):
        super().__init__()
        self._job = job
        self._runner = runner

    def run(self):  # runs on a background thread
        try:
            try:
                result = self._job()
            except Exception as exc:  # report the error to the UI, do not swallow
                self._runner.failed.emit(str(exc))
            else:
                self._runner.done.emit(result)
        except RuntimeError:
            pass  # JobRunner destroyed (window closed): drop the result


class Controller(QObject):  # replace with the main window; QMainWindow is also a QObject
    def __init__(self):
        super().__init__()
        self.runner = JobRunner(self)
        self.runner.done.connect(self.on_done)      # slot of a UI-thread object
        self.runner.failed.connect(self.on_failed)

    def load(self):
        self.runner.start(self.heavy_query)

    def heavy_query(self):  # runs on a background thread: data only, no UI
        return [1, 2, 3]

    @Slot(object)
    def on_done(self, rows):  # runs on the UI thread: update the UI here
        print("done", rows)

    @Slot(str)
    def on_failed(self, message):
        print("error", message)
```

Required for the template to be correct:

- `JobRunner` and the receiving object must be created on the UI thread.
- The receiver must be a **`@Slot` method of a `QObject`** (e.g. the main window). If a signal is connected to a plain function or lambda, Qt calls it immediately on the emitting thread, i.e. the worker, and touching the UI from there is wrong.
- The `job` function only processes data and returns a result; never read or modify widgets in it.
- Each `start` call is an independent job; for repeat clicks, disable the button or ignore, and if jobs must be told apart, add an identifier to the result.
- When the window closes, `JobRunner` is destroyed with its parent; late results are silently dropped (the `except RuntimeError` block).

For PyQt6 instead of PySide6: change the import to `PyQt6.QtCore`, `Signal` to `pyqtSignal`, `Slot` to `pyqtSlot`.

Cancelling running work: `QRunnable` cannot stop a running function itself; have `job` check a cancel flag (e.g. `threading.Event`) at safe points, and set the flag when the window closes.

## Heavy computation (CPU)

Python worker threads still share the GIL, so pure-Python compute loops can still stutter the UI. For CPU-bound work (pure-Python image processing, large computation), run in a separate process (`concurrent.futures.ProcessPoolExecutor`, `multiprocessing`) or use native-code libraries that release the GIL (NumPy, OpenCV). For wait-bound work (network, disk, DB) threads suffice.

## Long lists

- Use view-recycling components: `RecyclerView`/`LazyColumn` (Android), `FlatList`/`FlashList` (React Native), `ListView.builder` (Flutter), `QTableView` with a custom model (Qt), `TableView` with `ObservableList` (JavaFX).
- Load data in pages (paging) instead of the whole table into memory.
- No heavy work in per-row constructors/bindings; prepare data beforehand.

## Checks

- Try large data and slow or dropped network: UI still scrolls, clicks, shows a message?
- Close the window while a task runs: no error, no hung process?
- Click a button many times in a row: no overlapping runs, no errors?
