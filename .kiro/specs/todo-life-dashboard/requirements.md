# Requirements Document

## Introduction

The Todo List Life Dashboard is a client-side web application that acts as a personal productivity hub. It runs entirely in the browser using HTML, CSS, and Vanilla JavaScript, with all data persisted in the browser's Local Storage. The dashboard provides four core widgets: a time-and-date greeting, a Focus Timer for Pomodoro-style work sessions, a To-Do List for task management, and a Quick Links panel for fast access to favourite websites. The application requires no server, no build tools, and no third-party frameworks — it can be opened directly as a standalone HTML file or as a browser extension.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Widget**: A self-contained UI panel within the Dashboard (Greeting, Focus Timer, To-Do List, Quick Links).
- **Local_Storage**: The browser's `localStorage` API used to persist all user data client-side.
- **Focus_Timer**: The countdown timer widget set to 25 minutes.
- **Task**: A single to-do item managed within the To-Do List widget.
- **Quick_Link**: A user-defined label and URL pair that opens in a new browser tab.
- **Greeting_Widget**: The widget that displays the current time, date, and time-of-day greeting.
- **Todo_Widget**: The widget that manages the user's Task list.
- **QuickLinks_Widget**: The widget that manages and displays Quick_Links.
- **Session**: A single uninterrupted countdown run of the Focus_Timer.

---

## Requirements

### Requirement 1: Greeting Widget — Time and Date Display

**User Story:** As a user, I want to see the current time and date when I open the Dashboard, so that I am immediately oriented without checking another app.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updating every minute.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., "Wednesday, 3 December 2026").
3. WHEN the local time is between 05:00 and 11:59, THE Greeting_Widget SHALL display the message "Good morning".
4. WHEN the local time is between 12:00 and 17:59, THE Greeting_Widget SHALL display the message "Good afternoon".
5. WHEN the local time is between 18:00 and 20:59, THE Greeting_Widget SHALL display the message "Good evening".
6. WHEN the local time is between 21:00 and 04:59, THE Greeting_Widget SHALL display the message "Good night".

---

### Requirement 2: Focus Timer — Countdown Functionality

**User Story:** As a user, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can manage focused work sessions without leaving the Dashboard.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise at 25:00 (twenty-five minutes, zero seconds) when the Dashboard is first loaded.
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down in one-second intervals, decrementing the displayed MM:SS value each second.
3. WHILE the Focus_Timer is running, THE Focus_Timer SHALL update the displayed countdown every second without user interaction.
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop any running countdown and restore the display to 25:00.
6. WHEN the Focus_Timer countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and notify the user with a browser alert or audible cue.
7. IF the Focus_Timer is already running and the user activates the Start control again, THEN THE Focus_Timer SHALL ignore the duplicate activation and continue counting down without resetting.

---

### Requirement 3: To-Do List — Task Management

**User Story:** As a user, I want to add, edit, complete, and delete tasks that persist across browser sessions, so that I can track my work without losing data on page refresh.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task title via the add-task input, THE Todo_Widget SHALL append a new Task to the list and display it immediately.
2. IF the user submits an empty or whitespace-only task title, THEN THE Todo_Widget SHALL reject the submission and display an inline validation message.
3. WHEN the user activates the edit control on a Task, THE Todo_Widget SHALL present the existing task title in an editable field and allow the user to save a revised title.
4. IF the user saves an edited Task with an empty or whitespace-only title, THEN THE Todo_Widget SHALL reject the save and retain the previous title.
5. WHEN the user activates the complete control on a Task, THE Todo_Widget SHALL toggle the Task's completion state and apply a visual distinction (e.g., strikethrough) to completed Tasks.
6. WHEN the user activates the delete control on a Task, THE Todo_Widget SHALL remove the Task from the list immediately.
7. WHEN any Task is added, edited, completed, or deleted, THE Todo_Widget SHALL write the updated Task list to Local_Storage so the state is preserved across page reloads.
8. WHEN the Dashboard loads, THE Todo_Widget SHALL read the Task list from Local_Storage and render all previously saved Tasks.

---

### Requirement 4: Quick Links — Favourite Website Shortcuts

**User Story:** As a user, I want to save and access links to my favourite websites directly from the Dashboard, so that I can open frequently visited pages in one click.

#### Acceptance Criteria

1. WHEN the user submits a valid label and URL via the add-link form, THE QuickLinks_Widget SHALL add a new Quick_Link button to the panel and display it immediately.
2. IF the user submits a Quick_Link with an empty label or an empty URL, THEN THE QuickLinks_Widget SHALL reject the submission and display an inline validation message.
3. IF the user submits a Quick_Link with a URL that does not begin with "http://" or "https://", THEN THE QuickLinks_Widget SHALL prepend "https://" to the URL before saving.
4. WHEN the user clicks a Quick_Link button, THE QuickLinks_Widget SHALL open the associated URL in a new browser tab.
5. WHEN the user activates the delete control on a Quick_Link, THE QuickLinks_Widget SHALL remove the Quick_Link from the panel immediately.
6. WHEN any Quick_Link is added or deleted, THE QuickLinks_Widget SHALL write the updated Quick_Link list to Local_Storage so the state is preserved across page reloads.
7. WHEN the Dashboard loads, THE QuickLinks_Widget SHALL read the Quick_Link list from Local_Storage and render all previously saved Quick_Links.

---

### Requirement 5: Data Persistence and Storage

**User Story:** As a user, I want my tasks and quick links to survive a page refresh or browser restart, so that I never lose my data unexpectedly.

#### Acceptance Criteria

1. THE Dashboard SHALL use the browser Local_Storage API as the sole mechanism for persisting Task and Quick_Link data.
2. THE Dashboard SHALL store Task data under a consistent, unique Local_Storage key so reads and writes target the same data.
3. THE Dashboard SHALL store Quick_Link data under a consistent, unique Local_Storage key separate from the Task key.
4. WHEN Local_Storage data for Tasks is absent or malformed on load, THE Todo_Widget SHALL initialise with an empty Task list and not throw a runtime error.
5. WHEN Local_Storage data for Quick_Links is absent or malformed on load, THE QuickLinks_Widget SHALL initialise with an empty Quick_Link list and not throw a runtime error.

---

### Requirement 6: Technology and File Structure Constraints

**User Story:** As a developer, I want the project to use only HTML, CSS, and Vanilla JavaScript in a strict single-file-per-type structure, so that the codebase is simple to read, maintain, and deploy without a build step.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented using HTML for structure, CSS for styling, and Vanilla JavaScript for behaviour, with no third-party frameworks or libraries.
2. THE Dashboard SHALL contain exactly one CSS file located inside a `css/` directory.
3. THE Dashboard SHALL contain exactly one JavaScript file located inside a `js/` directory.
4. THE Dashboard SHALL load and function correctly in current stable versions of Chrome, Firefox, Edge, and Safari without polyfills or transpilation.
5. THE Dashboard SHALL be openable as a standalone web page by launching `index.html` directly in a browser without a local server.
6. THE Dashboard SHALL function as a usable standalone web application without requiring a local or remote server.
7. THE Dashboard SHALL require no installation steps or configuration before use.
8. THE Dashboard SHALL require no separate test framework or test environment to run.

---

### Requirement 7: Performance and Visual Design

**User Story:** As a user, I want the Dashboard to load instantly and respond to my interactions without lag, so that it does not interrupt my workflow.

#### Acceptance Criteria

1. THE Dashboard SHALL render the initial view within 1 second on a modern desktop machine loading from the local filesystem.
2. WHEN the user performs any interaction (adding a task, clicking a timer button, clicking a quick link), THE Dashboard SHALL reflect the change in the UI within 100 milliseconds.
3. THE Dashboard SHALL apply a clear visual hierarchy that distinguishes widget headings, interactive controls, and content areas.
4. THE Dashboard SHALL use typography with a minimum body font size of 14px to maintain readability.
5. THE Dashboard SHALL provide sufficient colour contrast between text and background colours to meet WCAG AA contrast standards (minimum 4.5:1 for normal text).

---

### Requirement 8: Challenge Features

**User Story:** As a user, I want personalised greetings, duplicate-task prevention, and task sorting, so that the Dashboard feels tailored to me and keeps my task list clean and organised.

#### Acceptance Criteria

1. WHEN the user enters a custom name via the name-entry control, THE Greeting_Widget SHALL incorporate the name into the greeting message (e.g., "Good morning, Estu!").
2. WHEN the user saves a custom name, THE Greeting_Widget SHALL write the name to Local_Storage so it is restored on subsequent page loads.
3. WHEN the Dashboard loads and a custom name is present in Local_Storage, THE Greeting_Widget SHALL display the greeting with that name without requiring re-entry.
4. IF the user attempts to add a Task whose title matches an existing Task title (compared case-insensitively), THEN THE Todo_Widget SHALL reject the submission and display an inline validation message indicating the duplicate.
5. THE Todo_Widget SHALL provide a sort control that allows the user to reorder the displayed Task list.
6. WHEN the user activates the sort control for completion status, THE Todo_Widget SHALL display incomplete Tasks before completed Tasks.
7. THE three challenge features (custom name greeting, duplicate-task prevention, and task sorting) SHALL integrate with the existing widgets without altering or violating any acceptance criteria defined in Requirements 1 through 7.
