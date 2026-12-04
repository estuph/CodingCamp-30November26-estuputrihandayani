# Implementation Plan: Todo List Life Dashboard

## Overview

Build a fully client-side personal productivity dashboard delivered as exactly three files: `index.html`, `css/style.css`, and `js/app.js`. No frameworks, no build step, no server. All state persists through `localStorage`. The implementation follows the module pattern defined in the design: a shared `Storage` utility plus four self-contained widget objects (`GreetingWidget`, `TimerWidget`, `TodoWidget`, `QuickLinksWidget`), each owning its own DOM, state, and persistence logic.

## Tasks

- [x] 1. Scaffold project files and wire HTML structure
  - Create `index.html` with `<!DOCTYPE html>`, `<meta charset="UTF-8">`, `<meta name="viewport">`, a `<header>` for the Greeting widget, a two-column CSS Grid `<main>` containing sections for the Timer and Todo widgets, and a full-width `<section>` for the Quick Links widget
  - Add `<link rel="stylesheet" href="css/style.css">` in `<head>`
  - Add `<script src="js/app.js" defer></script>` before `</body>`
  - Create `css/style.css` as an empty file (populated in task 8)
  - Create `js/app.js` with a `DOMContentLoaded` listener stub that will call each widget's `init()` once implemented
  - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 6.7_

- [x] 2. Implement the `Storage` utility
  - [x] 2.1 Write `Storage.get(key, fallback)`: call `localStorage.getItem`, wrap `JSON.parse` in `try/catch`, return `fallback` on missing key or any parse error
    - _Requirements: 5.1, 5.4, 5.5_
  - [x] 2.2 Write `Storage.set(key, value)`: call `JSON.stringify` then `localStorage.setItem`, wrap entirely in `try/catch` to silently absorb quota-exceeded errors
    - _Requirements: 5.1, 5.4, 5.5_

- [x] 3. Implement `GreetingWidget`
  - [x] 3.1 Implement the four pure helper functions: `formatTime(date)` returning zero-padded `"HH:MM"`; `formatDate(date)` returning `"Weekday, D Month YYYY"`; `getGreeting(hour)` mapping hour ranges to `"Good morning"` (5–11), `"Good afternoon"` (12–17), `"Good evening"` (18–20), `"Good night"` (21–4); `buildGreetingText(greeting, name)` appending the name when non-empty (e.g. `"Good morning, Estu!"`)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 8.1_
  - [x] 3.2 Implement `saveName(name)` and `loadName()` using `Storage` with key `tld_username`; implement `render()` to update the time, date, and greeting DOM elements with current values from the helper functions and the stored name
    - _Requirements: 8.2, 8.3_
  - [x] 3.3 Implement `init()`: query all required DOM elements, call `loadName()`, call `render()`, attach the name-save button click listener (call `saveName` then `render`), start `setInterval(render, 60_000)` so the display updates every minute
    - _Requirements: 1.1, 8.2, 8.3_

- [x] 4. Implement `TimerWidget`
  - [x] 4.1 Implement `formatDisplay(seconds)` returning zero-padded `"MM:SS"`; initialise the widget state object `{ remaining: 1500, running: false }` (the timer does not persist to localStorage)
    - _Requirements: 2.1_
  - [x] 4.2 Implement `tick()` decrementing `remaining` via `Math.max(0, remaining - 1)` and calling `onComplete()` when `remaining` reaches 0; implement `onComplete()` calling `stop()`, rendering `"00:00"`, then firing `alert()` and playing an audio cue; implement `start()` as a no-op when `running === true`, otherwise setting `running = true` and starting a 1-second interval calling `tick`; implement `stop()` clearing the interval and setting `running = false`; implement `reset()` calling `stop()` and setting `remaining = 1500` then calling `render()`
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_
  - [x] 4.3 Implement `render()` updating the display element with `formatDisplay(remaining)`; implement `init()` querying DOM elements, calling `render()`, and attaching click listeners for Start, Stop, and Reset buttons
    - _Requirements: 2.1, 2.2, 2.4, 2.5_

- [x] 5. Implement `TodoWidget`
  - [x] 5.1 Implement `isDuplicate(title, tasks)` with case-insensitive comparison; implement `addTask(title)`: trim the title, reject with `null` if empty after trimming or if `isDuplicate` returns true, otherwise create a task object `{ id, title, completed: false, createdAt }` using `crypto.randomUUID()` with `Date.now().toString() + Math.random().toString(36).slice(2)` as fallback, append to the in-memory array, persist, and call `render()`
    - _Requirements: 3.1, 3.2, 8.4_
  - [x] 5.2 Implement `editTask(id, newTitle)`: trim the new title, reject with `false` if empty after trimming, find the matching task by `id`, update its `title`, persist, call `render()`, and display an inline validation message in the edit field on rejection
    - _Requirements: 3.3, 3.4_
  - [x] 5.3 Implement `toggleComplete(id)` flipping the `completed` boolean on the matching task then persisting and re-rendering; implement `deleteTask(id)` removing the matching task then persisting and re-rendering; implement `sortTasks(tasks)` returning a copy with incomplete tasks first and completed tasks last (stable sort preserving original order within each group); implement `saveTasks(tasks)` writing to `localStorage` under key `tld_tasks` via `Storage.set`; implement `loadTasks()` reading from `localStorage` via `Storage.get` and returning `[]` on absent or malformed data
    - _Requirements: 3.5, 3.6, 3.7, 3.8, 8.5, 8.6_
  - [x] 5.4 Implement `render()` rebuilding the full task list DOM (checkboxes, inline edit fields with save/cancel controls, delete icons, inline validation message areas, sort control); implement `init()` calling `loadTasks()`, calling `render()`, and attaching the add-task form submit listener and the sort control change listener
    - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 3.8, 8.5, 8.6_

- [x] 6. Checkpoint — verify Greeting, Timer, and Todo widgets manually
  - Open `index.html` directly in a browser and confirm the Greeting, Timer, and Todo widgets render without console errors
  - Verify the timer initialises at 25:00; test Start, Stop, and Reset buttons; confirm Start while running is a no-op
  - Verify tasks can be added, edited, completed, and deleted, and that all changes survive a page reload
  - Verify that submitting a duplicate task title (any capitalisation) shows the inline validation message and does not add an entry
  - Verify the sort control moves incomplete tasks above completed tasks
  - Verify the custom name input saves and the greeting displays the name after a page reload
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.4, 2.5, 3.1, 3.2, 3.5, 3.6, 3.7, 3.8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [x] 7. Implement `QuickLinksWidget`
  - [x] 7.1 Implement `normalizeUrl(url)`: prepend `"https://"` when the URL does not already start with `"http://"` or `"https://"`; implement `addLink(label, url)`: trim both fields, reject with `null` if either is empty after trimming, call `normalizeUrl`, create `{ id, label, url }`, append to the in-memory array, persist, call `render()`
    - _Requirements: 4.1, 4.2, 4.3_
  - [x] 7.2 Implement `deleteLink(id)` removing the matching link then persisting and re-rendering; implement `saveLinks(links)` writing to `localStorage` under key `tld_links` via `Storage.set`; implement `loadLinks()` reading from `localStorage` via `Storage.get` and returning `[]` on absent or malformed data
    - _Requirements: 4.5, 4.6, 4.7_
  - [x] 7.3 Implement `render()` rebuilding the links panel DOM as clickable buttons (`window.open(url, '_blank')`) each with a delete control, plus inline validation message area for the add form; implement `init()` calling `loadLinks()`, calling `render()`, and attaching the add-link form submit listener
    - _Requirements: 4.1, 4.4, 4.5, 4.7_

- [x] 8. Write CSS layout and visual design
  - [x] 8.1 Implement the CSS Grid layout: `display: grid; grid-template-columns: 1fr 1fr;` with the `<header>` spanning both columns via `grid-column: 1 / -1`; place the Focus Timer and Quick Links widgets in the left column and the To-Do List widget in the right column so that Quick Links sits directly below the Focus Timer; add a responsive breakpoint at 640 px that collapses all widgets to `grid-template-columns: 1fr` so they stack vertically on mobile
    - _Requirements: 7.3_
  - [x] 8.2 Set a system font stack with minimum `14px` body size; choose a colour scheme that meets WCAG AA 4.5:1 contrast ratio for normal text; add visible `:focus-visible` outlines on all interactive elements
    - _Requirements: 7.4, 7.5_
  - [x] 8.3 Style widget cards with `border-radius`, `box-shadow`, and `padding`; style all interactive controls (buttons, inputs, checkboxes, sort control, edit/delete icons) for visual clarity and hierarchy; apply strikethrough styling to completed tasks; style inline validation messages distinctively so they stand out from surrounding content
    - _Requirements: 3.5, 7.3, 7.4_

- [x] 9. Wire `DOMContentLoaded` entry point and cross-browser verification
  - Update the `DOMContentLoaded` listener in `js/app.js` to call `GreetingWidget.init()`, `TimerWidget.init()`, `TodoWidget.init()`, and `QuickLinksWidget.init()` in order
  - Confirm `crypto.randomUUID()` is used for ID generation with the `Date.now().toString() + Math.random().toString(36).slice(2)` fallback in place
  - Open `index.html` directly in a browser (using a `file://` URL) and confirm the page loads without a local server
  - Open `index.html` in Chrome, Firefox, and Edge and confirm all four widgets render and function correctly in each browser; also verify in Safari if available
  - Confirm no `console.error` output appears on a clean load in any tested browser
  - Confirm that `localStorage` keys `tld_tasks`, `tld_links`, and `tld_username` are written after the first interaction in each browser
  - _Requirements: 6.4, 6.5, 6.6, 6.7_

- [x] 10. Final checkpoint — complete integration verification
  - Open `index.html` directly in a browser and perform a full end-to-end walkthrough of all four widgets
  - Greeting: confirm the time displays in HH:MM format and updates every minute, the date matches "Weekday, D Month YYYY", the greeting changes with the time of day, and the custom name persists across page reloads
  - Timer: start the countdown, let it run a few seconds, stop it, reset it, confirm 25:00 is restored; click Start while already running and confirm the timer continues uninterrupted; let it reach 00:00 and confirm the alert fires
  - Todo: add several tasks, edit one, complete one, delete one, attempt to add a duplicate (expect inline rejection), use the sort control and confirm incomplete tasks appear above completed ones, reload and confirm all changes persisted
  - Quick Links: add a link without an `https://` prefix and confirm it is normalised; click the button and verify the URL opens in a new tab; delete the link and reload to confirm it is gone
  - Confirm the layout renders two columns on desktop (≥ 640 px) and a single column on mobile (< 640 px)
  - Confirm no console errors appear in any browser during the walkthrough
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.4, 5.5, 6.4, 6.5, 6.6, 6.7, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

## Notes

- Exactly three files: `index.html`, `css/style.css`, `js/app.js`
- No npm, Node.js, package.json, test runner, or testing library of any kind
- All verification is manual: open `index.html` directly in a browser and observe
- The timer does not persist to `localStorage`; it always initialises at 25:00 on page load
- `localStorage` keys: `tld_tasks`, `tld_links`, `tld_username`
- ID generation: `crypto.randomUUID()` with `Date.now().toString() + Math.random().toString(36).slice(2)` fallback
- Validation errors appear as inline DOM messages only; `alert()` is used exclusively for timer completion

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2", "4.1"] },
    { "id": 5, "tasks": ["3.3", "4.2"] },
    { "id": 6, "tasks": ["4.3"] },
    { "id": 7, "tasks": ["5.1"] },
    { "id": 8, "tasks": ["5.2", "5.3"] },
    { "id": 9, "tasks": ["5.4"] },
    { "id": 10, "tasks": ["6"] },
    { "id": 11, "tasks": ["7.1"] },
    { "id": 12, "tasks": ["7.2"] },
    { "id": 13, "tasks": ["7.3"] },
    { "id": 14, "tasks": ["8.1"] },
    { "id": 15, "tasks": ["8.2", "8.3"] },
    { "id": 16, "tasks": ["9"] },
    { "id": 17, "tasks": ["10"] }
  ]
}
```
