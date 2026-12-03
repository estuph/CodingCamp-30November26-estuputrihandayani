# Design Document

## Overview

The Todo List Life Dashboard is a single-page web application that runs entirely in the browser with no server, no build step, and no third-party dependencies. All state is persisted through the browser's `localStorage` API. The application is delivered as three files: `index.html`, `css/style.css`, and `js/app.js`.

The dashboard is divided into four widgets arranged in a responsive grid layout:

1. **Greeting Widget** — displays the current time, date, and a time-of-day greeting, optionally personalised with a user-supplied name.
2. **Focus Timer Widget** — a 25-minute countdown with Start, Stop, and Reset controls.
3. **To-Do List Widget** — full task management (add, edit, complete, delete) with duplicate prevention and sort-by-completion.
4. **Quick Links Widget** — user-defined shortcut buttons that open URLs in a new tab.

The design follows a module pattern inside `app.js`, with one self-contained object per widget plus a shared `Storage` utility. Each widget owns its DOM references, its in-memory state, and its localStorage read/write logic. The widgets communicate only through events on the shared DOM — there is no cross-widget state coupling.

---

## Architecture

### Component Breakdown

```
app.js
├── Storage          — thin wrapper around localStorage (JSON encode/decode, error guard)
├── GreetingWidget   — time/date/greeting rendering, name entry, minute tick
├── TimerWidget      — countdown state machine, Start/Stop/Reset, tick loop
├── TodoWidget       — task CRUD, duplicate check, sort, localStorage sync
└── QuickLinksWidget — link CRUD, URL normalisation, localStorage sync
```

Each widget follows the same lifecycle:
1. **`init()`** — query DOM elements, load persisted state, render initial UI, attach event listeners.
2. **State mutations** — pure functions that transform state objects (no DOM side effects), followed by a `render()` call.
3. **`render()`** — rebuilds or patches the widget's DOM from the current in-memory state.
4. **`persist()`** — writes current state to localStorage via `Storage`.

### Data Flow

```
User Interaction
      │
      ▼
  Event Listener (in init)
      │
      ▼
  State mutation function  ──────► persist() ──► localStorage
      │
      ▼
  render()  ──────────────────────────────────► DOM update
```

No widget reads from localStorage after `init()`. All reads happen once at startup; all writes happen immediately after any mutation.

### Entry Point

`index.html` loads `css/style.css` in `<head>` and `js/app.js` with `defer` at the bottom of `<body>`. `app.js` calls each widget's `init()` inside a `DOMContentLoaded` listener.

```javascript
document.addEventListener('DOMContentLoaded', () => {
  GreetingWidget.init();
  TimerWidget.init();
  TodoWidget.init();
  QuickLinksWidget.init();
});
```

---

## Components and Interfaces

### Storage Utility

Provides safe JSON read/write over `localStorage`.

```javascript
const Storage = {
  get(key, fallback = null),   // returns parsed value or fallback on missing/malformed
  set(key, value),              // JSON.stringify then localStorage.setItem
};
```

`get` wraps `JSON.parse` in a try/catch; any error returns `fallback`.

---

### GreetingWidget

**Responsibilities:** Display HH:MM time, human-readable date, time-of-day greeting, optional personalised name. Persist and restore the user's name.

**Key functions:**

| Function | Signature | Description |
|---|---|---|
| `init` | `()` | Load name from storage, render, start minute interval |
| `formatTime` | `(date: Date) → string` | Returns `"HH:MM"` zero-padded |
| `formatDate` | `(date: Date) → string` | Returns `"Weekday, D Month YYYY"` |
| `getGreeting` | `(hour: number) → string` | Returns greeting string for the given hour |
| `buildGreetingText` | `(greeting: string, name: string) → string` | Appends name if non-empty |
| `render` | `()` | Updates time, date, and greeting DOM elements |
| `saveName` | `(name: string)` | Persists name to localStorage |
| `loadName` | `() → string` | Reads name from localStorage, returns `""` if absent |

**Interval:** `setInterval(render, 60_000)` started in `init()`, ticking every 60 seconds.

---

### TimerWidget

**Responsibilities:** Maintain countdown state (`remaining` seconds, `running` flag), drive a 1-second interval, render MM:SS, signal completion.

**State shape:**
```javascript
{ remaining: 1500, running: false }
```

**Key functions:**

| Function | Signature | Description |
|---|---|---|
| `init` | `()` | Set state to initial values, render, attach button listeners |
| `start` | `()` | No-op if already running; sets `running = true`, starts interval |
| `stop` | `()` | Clears interval, sets `running = false` |
| `reset` | `()` | Calls `stop()`, sets `remaining = 1500`, renders |
| `tick` | `()` | Decrements `remaining`; if `remaining <= 0` calls `onComplete()` |
| `onComplete` | `()` | Calls `stop()`, renders `00:00`, fires `alert()` and plays audio cue |
| `formatDisplay` | `(seconds: number) → string` | Returns `"MM:SS"` zero-padded |
| `render` | `()` | Updates display element with `formatDisplay(remaining)` |

The timer does **not** persist state to localStorage — the spec requires initialising at 25:00 on every page load.

---

### TodoWidget

**Responsibilities:** Manage the in-memory task array, persist to localStorage, render the list, handle add/edit/complete/delete, enforce duplicate prevention, support sort-by-completion.

**Key functions:**

| Function | Signature | Description |
|---|---|---|
| `init` | `()` | Load tasks from storage, render, attach form listeners |
| `addTask` | `(title: string) → Task \| null` | Validates (non-empty, no duplicate), creates task, appends to array, persists, renders |
| `editTask` | `(id: string, newTitle: string) → boolean` | Validates new title, updates task in array, persists, renders |
| `toggleComplete` | `(id: string)` | Flips `completed` on matching task, persists, renders |
| `deleteTask` | `(id: string)` | Removes task from array, persists, renders |
| `isDuplicate` | `(title: string, tasks: Task[]) → boolean` | Case-insensitive comparison against all existing titles |
| `sortTasks` | `(tasks: Task[]) → Task[]` | Returns copy with incomplete tasks first, completed last (stable sort) |
| `saveTasks` | `(tasks: Task[])` | Serialises and writes to localStorage |
| `loadTasks` | `() → Task[]` | Deserialises from localStorage; returns `[]` on missing or malformed data |
| `render` | `()` | Rebuilds task list DOM from current (possibly sorted) state |

---

### QuickLinksWidget

**Responsibilities:** Manage the in-memory links array, persist to localStorage, render link buttons, handle add/delete, normalise URLs.

**Key functions:**

| Function | Signature | Description |
|---|---|---|
| `init` | `()` | Load links from storage, render, attach form listeners |
| `addLink` | `(label: string, url: string) → QuickLink \| null` | Validates (non-empty label+url), normalises URL, appends to array, persists, renders |
| `deleteLink` | `(id: string)` | Removes link from array, persists, renders |
| `normalizeUrl` | `(url: string) → string` | Prepends `"https://"` if no `http://` or `https://` prefix |
| `saveLinks` | `(links: QuickLink[])` | Serialises and writes to localStorage |
| `loadLinks` | `() → QuickLink[]` | Deserialises from localStorage; returns `[]` on missing or malformed data |
| `render` | `()` | Rebuilds links panel DOM from current state |

---

## Data Models

### Task

```javascript
{
  id: string,          // crypto.randomUUID() or Date.now().toString()
  title: string,       // non-empty, trimmed
  completed: boolean,  // false on creation
  createdAt: number    // Date.now() timestamp, used for stable sort
}
```

### QuickLink

```javascript
{
  id: string,          // crypto.randomUUID() or Date.now().toString()
  label: string,       // non-empty, trimmed display name
  url: string          // always starts with "http://" or "https://"
}
```

### localStorage Schema

| Key | Type | Content |
|---|---|---|
| `tld_tasks` | `Task[]` | JSON array of Task objects |
| `tld_links` | `QuickLink[]` | JSON array of QuickLink objects |
| `tld_username` | `string` | User's display name, or absent if not set |

The `tld_` prefix namespaces the app's keys to avoid collisions with other browser data.

---

## UI Layout

The page uses a CSS Grid layout with two columns on desktop and a single column on mobile.

```
┌──────────────────────────────────────────────────────┐
│                    <header>                          │
│          Greeting Widget (full width)                │
│       HH:MM  |  Day, D Month YYYY  |  Good morning  │
│              [Name input + Save button]              │
├─────────────────────────┬────────────────────────────┤
│    Focus Timer Widget   │    To-Do List Widget       │
│       25:00             │  [Add task input + button] │
│  [Start] [Stop] [Reset] │  ☐ Task one          🖊 🗑 │
│                         │  ☑ Task two          🗑    │
│                         │  [Sort: Status]            │
├─────────────────────────┴────────────────────────────┤
│                Quick Links Widget (full width)       │
│   [Label input] [URL input] [Add button]             │
│   [Google] [GitHub] [YouTube]  …                     │
└──────────────────────────────────────────────────────┘
```

**CSS approach:**
- Outer layout: `display: grid; grid-template-columns: 1fr 1fr;` with the header and quick links spanning both columns via `grid-column: 1 / -1`.
- Widget cards: `border-radius`, `box-shadow`, `padding` to create visual separation.
- Responsive breakpoint at 640px: collapses to `grid-template-columns: 1fr`.
- Typography: system font stack, minimum `14px` body size.
- Colour scheme: sufficient contrast to satisfy WCAG AA (4.5:1 minimum for normal text).
- Focus styles: visible `:focus-visible` outlines on all interactive elements.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Time format is always HH:MM

*For any* valid `Date` object, `formatTime(date)` shall return a string matching the pattern `^\d{2}:\d{2}$` where the hour component is in [0, 23] and the minute component is in [0, 59].

**Validates: Requirements 1.1**

---

### Property 2: Date format contains all required components

*For any* valid `Date` object, `formatDate(date)` shall return a string that contains a full weekday name (e.g., "Monday"), a numeric day, a full month name (e.g., "January"), and a four-digit year.

**Validates: Requirements 1.2**

---

### Property 3: Greeting classification covers all hours

*For any* integer hour in [0, 23], `getGreeting(hour)` shall return exactly one of `"Good morning"`, `"Good afternoon"`, `"Good evening"`, or `"Good night"`, and the mapping shall be consistent: hours 5–11 → morning, 12–17 → afternoon, 18–20 → evening, 21–23 and 0–4 → night.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer reset always restores initial state

*For any* timer state (any value of `remaining`, any value of `running`), calling `reset()` shall produce `{remaining: 1500, running: false}`, regardless of prior start/stop history.

**Validates: Requirements 2.5**

---

### Property 5: Start is idempotent when running

*For any* timer state where `running === true`, calling `start()` again shall leave both `remaining` and `running` unchanged.

**Validates: Requirements 2.7**

---

### Property 6: Adding a valid task grows the list by one

*For any* task list and any non-empty, non-duplicate task title, `addTask(title, tasks)` shall return a list of length `tasks.length + 1` that contains exactly one task whose `title` matches the input (after trimming).

**Validates: Requirements 3.1**

---

### Property 7: Whitespace-only titles are always rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), `addTask(title, tasks)` shall return `null` and leave the task list unchanged.

**Validates: Requirements 3.2**

---

### Property 8: Whitespace-only edits are always rejected

*For any* task in the list and any whitespace-only new title, `editTask(id, newTitle, tasks)` shall return the original task list unchanged, preserving the task's existing title.

**Validates: Requirements 3.4**

---

### Property 9: Toggle completion is a round-trip

*For any* task, applying `toggleComplete` twice shall return a task equal to the original — that is, `toggleComplete(toggleComplete(task)).completed === task.completed`. Applying it once shall always flip the `completed` flag.

**Validates: Requirements 3.5**

---

### Property 10: Deleting a task removes exactly that task

*For any* task list containing a task with a given `id`, `deleteTask(id, tasks)` shall return a list of length `tasks.length - 1` that contains no task with that `id`, and all other tasks shall be present and unchanged.

**Validates: Requirements 3.6**

---

### Property 11: Task persistence is a round-trip

*For any* array of `Task` objects, `saveTasks(tasks)` followed immediately by `loadTasks()` shall return an array deeply equal to the original.

**Validates: Requirements 3.7, 5.2**

---

### Property 12: Adding a valid link grows the list by one

*For any* links list, any non-empty label, and any non-empty URL, `addLink(label, url, links)` shall return a list of length `links.length + 1` that contains exactly one link with that label.

**Validates: Requirements 4.1**

---

### Property 13: Empty label or URL is always rejected

*For any* links list where either the label or the URL is an empty string, `addLink(label, url, links)` shall return `null` and leave the links list unchanged.

**Validates: Requirements 4.2**

---

### Property 14: URL normalisation is correct and idempotent

*For any* URL string that does not begin with `"http://"` or `"https://"`, `normalizeUrl(url)` shall return a string beginning with `"https://"`. For any URL that already begins with `"http://"` or `"https://"`, `normalizeUrl` shall return the string unchanged — that is, `normalizeUrl(normalizeUrl(url)) === normalizeUrl(url)`.

**Validates: Requirements 4.3**

---

### Property 15: Deleting a link removes exactly that link

*For any* links list containing a link with a given `id`, `deleteLink(id, links)` shall return a list of length `links.length - 1` that contains no link with that `id`.

**Validates: Requirements 4.5**

---

### Property 16: Link persistence is a round-trip

*For any* array of `QuickLink` objects, `saveLinks(links)` followed immediately by `loadLinks()` shall return an array deeply equal to the original.

**Validates: Requirements 4.6, 5.3**

---

### Property 17: Resilient load on absent or malformed localStorage data

*For any* string value stored under the tasks or links localStorage key (including valid JSON arrays, malformed JSON, empty strings, and `null`), both `loadTasks()` and `loadLinks()` shall return an array (possibly empty) and shall not throw a runtime error.

**Validates: Requirements 5.4, 5.5**

---

### Property 18: Greeting with name always contains the name

*For any* non-empty name string and any greeting string, `buildGreetingText(greeting, name)` shall return a string that contains the name as a substring.

**Validates: Requirements 8.1**

---

### Property 19: Name persistence is a round-trip

*For any* name string, `saveName(name)` followed immediately by `loadName()` shall return the same string.

**Validates: Requirements 8.2**

---

### Property 20: Duplicate task titles are always rejected (case-insensitive)

*For any* task list and any title string that matches any existing task's title under case-insensitive comparison, `addTask(title, tasks)` shall return `null` and leave the task list unchanged.

**Validates: Requirements 8.4**

---

### Property 21: Sort places all incomplete tasks before all completed tasks

*For any* array of tasks with arbitrary completion states, `sortTasks(tasks)` shall return an array where there is no index `i < j` such that `tasks[i].completed === true` and `tasks[j].completed === false`.

**Validates: Requirements 8.6**

---

## Error Handling

### localStorage Failures

`Storage.get` wraps `JSON.parse` in a try/catch and returns the `fallback` value on any error. This prevents malformed or externally modified data from crashing the app. `Storage.set` wraps `localStorage.setItem` in a try/catch to handle quota-exceeded errors silently (the UI continues to function; the write simply fails).

### Input Validation

All validation is performed synchronously in the mutation functions before any state change:

- `addTask` and `editTask`: trim the title, check `length === 0`, check `isDuplicate`. On failure, return `null` or `false` and do not mutate state.
- `addLink`: trim label and URL, check either is empty. On failure, return `null`.
- `saveName`: accept any string including empty (empty string means "clear the name").

Each widget's event handler checks the return value of the mutation function and, on failure, displays an inline validation message in the DOM. No `alert()` is used for validation — only for the timer completion event.

### Timer Edge Cases

- `tick()` guards against `remaining` going below 0: `remaining = Math.max(0, remaining - 1)`.
- `onComplete` calls `stop()` before alerting to ensure the interval is cleared even if the alert blocks the main thread.

### Duplicate IDs

Task and link IDs are generated with `crypto.randomUUID()` where available, falling back to `Date.now().toString() + Math.random().toString(36)`. Collision probability is negligible for client-side data at this scale.

---

## Testing Strategy

### Approach

All testing is performed manually by running `index.html` directly in a browser. No test framework, test runner, or external library is required. Each manual test is performed by interacting with the live UI and verifying the observed result against the expected outcome.

---

### Manual Test Cases

#### Greeting Widget

| # | Test | Steps | Expected Result |
|---|------|-------|-----------------|
| G-1 | Time display | Open `index.html` between 05:00–23:59 | HH:MM is displayed and matches the system clock |
| G-2 | Date display | Open `index.html` | Full date shown as "Weekday, D Month YYYY" (e.g., "Thursday, 3 December 2026") |
| G-3 | Morning greeting | Open between 05:00–11:59 | "Good morning" (with or without name) is shown |
| G-4 | Afternoon greeting | Open between 12:00–17:59 | "Good afternoon" is shown |
| G-5 | Evening greeting | Open between 18:00–20:59 | "Good evening" is shown |
| G-6 | Night greeting | Open between 21:00–04:59 | "Good night" is shown |
| G-7 | Custom name — save | Enter a name in the name field and click Save | Greeting updates to include the name (e.g., "Good morning, Estu!") |
| G-8 | Custom name — persist | Save a name, then reload the page | Greeting still includes the saved name without re-entry |
| G-9 | Custom name — clear | Delete the name, click Save, reload | Greeting shows without a name |

---

#### Focus Timer Widget

| # | Test | Steps | Expected Result |
|---|------|-------|-----------------|
| T-1 | Initial display | Open `index.html` | Timer shows "25:00" |
| T-2 | Start countdown | Click Start | Timer begins counting down (25:00 → 24:59 → …) |
| T-3 | Stop pauses | Click Start, wait a few seconds, click Stop | Timer pauses at the current remaining time |
| T-4 | Resume after stop | After stopping, click Start again | Timer resumes from where it paused |
| T-5 | Reset restores | Click Start, wait, click Reset | Timer stops and displays "25:00" |
| T-6 | Start idempotent | While timer is running, click Start again | Timer continues uninterrupted; display does not reset |
| T-7 | Completion alert | Let timer run to 00:00 (or manually set remaining to 1 second during dev) | Timer stops at "00:00" and browser alert fires |

---

#### To-Do List Widget

| # | Test | Steps | Expected Result |
|---|------|-------|-----------------|
| TD-1 | Add task | Type a task title and submit | Task appears in the list immediately |
| TD-2 | Reject empty | Submit with blank input | Validation message shown; task not added |
| TD-3 | Reject whitespace | Submit with spaces only | Validation message shown; task not added |
| TD-4 | Duplicate prevention | Add "Buy milk", then try to add "buy milk" | Duplicate validation message shown; second task not added |
| TD-5 | Edit task | Click edit on a task, change the title, save | Task title updates in the list |
| TD-6 | Reject empty edit | Edit a task, clear the title, save | Validation message shown; original title retained |
| TD-7 | Complete task | Click the complete control on a task | Task is visually marked (e.g., strikethrough); state toggles on second click |
| TD-8 | Delete task | Click the delete control on a task | Task is removed from the list |
| TD-9 | Sort by status | Add a mix of complete and incomplete tasks, click Sort | Incomplete tasks appear above completed tasks |
| TD-10 | Persist tasks | Add several tasks, reload the page | All tasks are restored exactly as saved |

---

#### Quick Links Widget

| # | Test | Steps | Expected Result |
|---|------|-------|-----------------|
| QL-1 | Add link | Enter a label and valid URL (https://…), click Add | Link button appears in the panel |
| QL-2 | Reject empty label | Submit with blank label | Validation message shown; link not added |
| QL-3 | Reject empty URL | Submit with blank URL | Validation message shown; link not added |
| QL-4 | URL normalisation | Enter a URL without "https://" prefix (e.g., "google.com"), add it, then click it | Link opens "https://google.com" in a new tab |
| QL-5 | Open link | Click a Quick Link button | URL opens in a new browser tab |
| QL-6 | Delete link | Click the delete control on a Quick Link | Link button is removed from the panel |
| QL-7 | Persist links | Add several links, reload the page | All links are restored exactly as saved |

---

#### localStorage Persistence

| # | Test | Steps | Expected Result |
|---|------|-------|-----------------|
| LS-1 | Tasks key written | Add a task, open DevTools → Application → Local Storage | Key `tld_tasks` exists with the task serialised as JSON |
| LS-2 | Links key written | Add a link, open DevTools | Key `tld_links` exists with the link serialised as JSON |
| LS-3 | Name key written | Save a name, open DevTools | Key `tld_username` exists with the name string |
| LS-4 | Reload restores all | Save tasks, links, and name; close and reopen `index.html` | All data is restored; no console errors |
| LS-5 | Malformed data graceful | Manually set `tld_tasks` to `"not-valid-json"` in DevTools, reload | App loads with an empty task list; no runtime error thrown |

---

#### Responsive Layout and Browser Compatibility

| # | Test | Steps | Expected Result |
|---|------|-------|-----------------|
| R-1 | Desktop two-column | Open in a browser at ≥ 640 px viewport width | Greeting and Quick Links span full width; Timer and To-Do sit side by side |
| R-2 | Mobile single-column | Resize browser to < 640 px or use DevTools device emulation | All widgets stack in a single column |
| R-3 | Chrome compatibility | Open `index.html` in Chrome (latest stable) | All widgets render and function correctly |
| R-4 | Firefox compatibility | Open in Firefox (latest stable) | All widgets render and function correctly |
| R-5 | Edge compatibility | Open in Edge (latest stable) | All widgets render and function correctly |
| R-6 | Safari compatibility | Open in Safari (latest stable) | All widgets render and function correctly |

---

### Traceability

Each manual test case maps back to a Correctness Property from this document:

- G-1 → Property 1 (time format HH:MM)
- G-2 → Property 2 (date format completeness)
- G-3–G-6 → Property 3 (greeting classification)
- G-7–G-9 → Properties 18, 19 (name in greeting, name persistence)
- T-1–T-2 → Property 4 (reset restores initial state)
- T-5 → Property 4
- T-6 → Property 5 (start idempotent)
- TD-1 → Property 6 (adding valid task grows list)
- TD-2–TD-3 → Property 7 (whitespace-only titles rejected)
- TD-6 → Property 8 (whitespace-only edits rejected)
- TD-7 → Property 9 (toggle completion round-trip)
- TD-8 → Property 10 (delete removes exactly one task)
- TD-10 → Property 11 (task persistence round-trip)
- TD-4 → Property 20 (duplicate rejection)
- TD-9 → Property 21 (sort places incomplete before completed)
- QL-1 → Property 12 (adding valid link grows list)
- QL-2–QL-3 → Property 13 (empty label/URL rejected)
- QL-4 → Property 14 (URL normalisation)
- QL-6 → Property 15 (delete removes exactly one link)
- QL-7 → Property 16 (link persistence round-trip)
- LS-5 → Property 17 (resilient load on malformed data)
