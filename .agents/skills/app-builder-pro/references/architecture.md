# App architecture: layer separation

## Choosing a pattern

| Platform | Common pattern |
|---|---|
| Android (Kotlin/Java) | MVVM with ViewModel + StateFlow/LiveData; Repository for data |
| React Native / Expo | Component + hook; logic in hooks/services; state via context or a state library |
| Flutter | Widget + state management (Provider, Riverpod, Bloc...); Repository for data |
| PyQt / PySide | MVC or Qt Model/View (`QAbstractTableModel`...) + Service/Repository layer |
| Java Swing / JavaFX | MVC or MVP; JavaFX also has FXML + Controller |
| C# (WinForms/WPF/MAUI) | MVVM (WPF/MAUI), MVP for WinForms |
| C++ (Qt) | Qt Model/View + business classes independent of widgets |

If the project already has a pattern, follow it. For small apps, don't build heavy architecture; modest layering still beats one do-everything file.

## Layers

```
View (UI)            displays, receives input, no business logic
   |
ViewModel / Controller / Presenter     coordinates, holds screen state, calls Service
   |
Service / UseCase    business rules, knows nothing about widgets or screens
   |
Repository / DAO     DB, file, network API access; hides the data source
```

Dependency rule: upper layers know lower layers, never the reverse. Service and Repository do not import UI classes.

## Signs of wrong layering

- SQL statements or HTTP calls inside a button handler.
- Business calculation functions inside a window/Activity/widget class.
- Logic can't be tested without building the UI.

Fix: move logic to Service, data access to Repository, and have View call via ViewModel/Controller.

## Suggested folder structure

```
app/
  ui/            screens, widgets, dialogs
  viewmodel/     (or controllers/)
  domain/        business models, services
  data/          repository, dao, api client, data models
  utils/
```

For large apps, name by feature (`features/orders/ui`, `features/orders/data`) instead of grouping by type.

## Local data

- Local DB: SQLite (Room on Android, `sqlite3`/SQLAlchemy in Python, JDBC/JPA in Java) or a key-value store for small config.
- Parameterized queries; versioned migrations; close connections when done.
- Sensitive data (tokens) goes in the platform's secure store (Keychain/Keystore/secure storage), not plain in config files.
- Per-environment config (API URL, keys) goes in a config file or build variable, not hardcoded.
