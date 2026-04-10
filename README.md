# rnit

A React Native / Expo demo app built incrementally to illustrate production-grade
mobile patterns: HTTP pagination, SQLite persistence, hardware APIs, and a layered
architecture that keeps each concern independently testable.

---

## Quick start

```bash
npm install
npx expo start        # then press w (browser), or scan QR with Expo Go on iOS/Android
```

No Xcode or Android Studio required — Expo Go on your phone is enough.

---

## What the app does

Two tabs:

- **Feed** — fetches posts from a public REST API with infinite scroll, pull-to-refresh,
  and debounced search. Shake the device to trigger a refresh.
- **Saved** — bookmarks are stored locally in SQLite and persist across restarts.
  Long-press any post to copy it to the clipboard. Export all bookmarks as a JSON
  file via the native share sheet.

Bookmark toggles fire haptic feedback and trigger local push notifications at
milestone counts (1, 5, 10, 25, 50). An offline banner appears immediately when
the device loses connectivity.

---

## Architecture

```
src/
├── db.js                        # Repository layer — all SQLite access
├── components/
│   ├── ErrorBoundary.js         # Class-based error boundary
│   ├── PostCard.js              # Memoised list item
│   └── SearchBar.js
└── hooks/
    ├── useBookmarkExport.js     # File system + share sheet
    ├── useBookmarks.js          # Optimistic bookmark state
    ├── useDebounce.js           # Generic debounce primitive
    ├── useNetworkStatus.js      # NetInfo wrapper
    ├── useNotifications.js      # Local push notifications
    ├── usePosts.js              # Paginated API fetching + search
    └── useShakeDetector.js      # Accelerometer shake detection
```

---

## Techniques and reasoning

### Repository pattern (`src/db.js`)

All SQLite access is encapsulated behind a `bookmarkRepository` object. Nothing
outside this file imports `expo-sqlite` directly. This means the storage engine
can be swapped (e.g. to a remote API or a different ORM) without touching any
component or hook. The database is opened lazily — the connection is created on
the first call and reused for the lifetime of the app.

SQLite is opened with `PRAGMA journal_mode = WAL` (Write-Ahead Logging). WAL
allows concurrent reads while a write is in progress, which prevents the UI
thread from stalling on disk I/O.

### Custom hooks — one concern per hook

Each hook in `src/hooks/` owns exactly one responsibility:

| Hook | Responsibility |
|---|---|
| `usePosts` | Paginated API fetching, debounced search, pull-to-refresh |
| `useBookmarks` | Bookmark CRUD with optimistic updates |
| `useDebounce` | Generic debounce — decoupled from any domain |
| `useNetworkStatus` | NetInfo subscription → boolean |
| `useNotifications` | Permission request, schedule, foreground listener |
| `useShakeDetector` | Accelerometer delta → shake event |
| `useBookmarkExport` | Serialise → write to cache dir → share sheet |

`App.js` is pure composition: it imports hooks and components and wires them
together. It contains no business logic of its own.

### Optimistic updates (`useBookmarks`)

When a bookmark is toggled the UI flips instantly — a new `Set` is derived and
set in state before the async SQLite write begins. If the write fails, the state
is rolled back to its previous value and an error haptic fires. This pattern
eliminates the perceived latency of disk I/O while still guaranteeing consistency
on failure.

### Pagination and infinite scroll (`usePosts`)

`usePosts` tracks the current page in a `ref` (not state, so incrementing it
does not trigger a re-render). A second `ref` (`fetchingRef`) acts as a mutex —
it is set to `true` for the duration of a fetch and checked at the top of every
fetch call. This prevents duplicate requests when `onEndReached` fires multiple
times in quick succession on fast scrolls.

When the search query changes, the page is reset to 1 and the list is replaced
rather than appended (`replace = true`). The query goes through `useDebounce`
(300 ms) before being passed to `usePosts`, so the API is not called on every
keystroke.

### `memo()` and stable callbacks

`PostCard` is wrapped in `React.memo`. FlatList calls `renderItem` for every
visible cell on every parent render; without memoisation this means every card
re-renders whenever unrelated state (e.g. the active tab) changes.

`renderItem` is stabilised with `useCallback` whose dependency array is
`[bookmarkedIds, onToggle]`. `bookmarkedIds` is a `Set` that is replaced (not
mutated) on every toggle, so referential equality is maintained correctly.

### Error boundary (`src/components/ErrorBoundary.js`)

React's `getDerivedStateFromError` / `componentDidCatch` lifecycle is only
available on class components. The boundary catches render-phase exceptions
across the entire tree, renders a recoverable "Try again" screen, and logs to
`console.error`. In a production app, replace the `console.error` call with a
`Sentry.captureException` or equivalent.

---

## Hardware and device APIs

### Haptic feedback — `expo-haptics`

Bookmark save → `ImpactFeedbackStyle.Medium` (heavier tap).
Bookmark remove → `ImpactFeedbackStyle.Light` (lighter tap).
Clipboard copy → `NotificationFeedbackType.Success` (double tap).
Rollback error → `NotificationFeedbackType.Error` (three short taps).
Shake confirmed → `ImpactFeedbackStyle.Heavy`.

Different feedback styles give each action a distinct physical identity without
requiring the user to look at the screen.

### Accelerometer / shake-to-refresh — `expo-sensors`

`useShakeDetector` subscribes to the accelerometer at 100 ms intervals and
computes the Euclidean distance between consecutive `{x, y, z}` readings. When
the distance exceeds 1.8 g a shake is detected. A 1500 ms cooldown (tracked in a
`ref`) prevents one physical shake gesture from firing the callback multiple times.
The subscription is removed in the `useEffect` cleanup function to avoid memory
leaks when the component unmounts.

### Local notifications — `expo-notifications`

Permission is requested once on mount. Notifications are scheduled with
`trigger: null` (fire immediately) so no server is required. Milestone counts (1,
5, 10, 25, 50 bookmarks) trigger a contextual message. `setNotificationHandler` is
called at module scope so foreground notifications surface as banners on device.

### Clipboard — `expo-clipboard`

Long-pressing a `PostCard` (400 ms delay to avoid accidental triggers during
scroll) writes the post title and body to the system clipboard. A success haptic
fires as tactile confirmation — no visible toast is needed.

### File system + share sheet — `expo-file-system` / `expo-sharing`

`useBookmarkExport` serialises all bookmarks from SQLite to a formatted JSON
string and writes it to `FileSystem.cacheDirectory`. The cache directory is
managed by the OS and cleaned up automatically when the device is low on storage,
so stale exports never accumulate. `Sharing.shareAsync` opens the native share
sheet (AirDrop, Files, Messages, etc.). `isAvailableAsync()` guards against
environments where the share sheet is unavailable (e.g. some simulators).

The import uses the `/legacy` subpath (`expo-file-system/legacy`) because
`expo-file-system@19` ships a new class-based API as its default export; the
legacy API (`writeAsStringAsync`, `cacheDirectory`, `EncodingType`) is preserved
at this subpath.

### Network awareness — `@react-native-community/netinfo`

`useNetworkStatus` wraps a `NetInfo.addEventListener` subscription in a
`useEffect` and exposes a single `isOnline` boolean. The subscription fires on
every connectivity change so the offline banner appears and disappears in real
time.

---

## Notable bug fix: Metro config

`expo-file-system@19` ships only TypeScript source (`main: "src/index.ts"`) with
no compiled JavaScript in its `build/` directory. Without a `metro.config.js`,
Metro uses bare defaults that do not include `.ts` in `sourceExts` for
`node_modules`, causing:

```
main module field could not be resolved
```

Adding `metro.config.js` with `getDefaultConfig` from `expo/metro-config` fixes
this by enabling Expo's full Metro configuration, which adds TypeScript extensions
and the Expo asset/transformer plugins.

---

## Dependencies

| Package | Purpose |
|---|---|
| `expo-sqlite` | Local relational storage |
| `@react-native-community/netinfo` | Network connectivity events |
| `expo-haptics` | Taptic Engine feedback |
| `expo-notifications` | Local push notifications |
| `expo-sensors` | Accelerometer access |
| `expo-clipboard` | System clipboard read/write |
| `expo-file-system` | Cache directory file I/O |
| `expo-sharing` | Native share sheet |
