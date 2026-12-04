# Todo Life Dashboard

A simple and interactive productivity dashboard built with HTML, CSS, and Vanilla JavaScript. It helps users organize daily tasks, manage focus sessions, and access frequently used websites in one place.

## Features

### 1. Dynamic Greeting

- Displays the current time in HH\:MM\:SS format.
- Displays the current date.
- Shows a greeting based on the current time.
- Displays dynamic motivational messages.
- Allows users to save a custom name.
- Saves the custom name using Local Storage.

### 2. Focus Timer

- Starts with a default duration of 25 minutes.
- Start, Stop, and Reset controls.
- Dynamic button states based on the timer status.
- Displays the countdown in real time.

### 3. To-Do List

- Add new tasks.
- Edit existing tasks.
- Mark tasks as completed or incomplete.
- Delete tasks.
- Prevent duplicate task entries.
- Sort tasks by completion status.
- Save tasks using Local Storage.

### 4. Quick Links

- Add frequently used website shortcuts.
- Open saved websites in a new browser tab.
- Delete existing shortcuts.
- Automatically handles website URL protocols.
- Save shortcuts using Local Storage.

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript
- Browser Local Storage

## Additional Challenges Implemented

The following additional challenges were implemented to enhance the dashboard:

1. **Custom Name in Greeting**
   - Users can enter and save their preferred name.
   - The saved name appears in the greeting message.
   - The name is stored using Local Storage.

2. **Prevent Duplicate Tasks**
   - Prevents users from adding tasks with duplicate names.
   - Helps maintain a clean and organized task list.

3. **Task Sorting**
   - Allows users to sort tasks by completion status.
   - Incomplete tasks are displayed before completed tasks.
   - The default sorting option preserves the original task order.

## Project Structure

Todo-Life-Dashboard/
│
├── index.html
├── package.json
├── README.md
│
├── css/
│   └── style.css
│
├── js/
│   └── app.js
│
└── .kiro/
    ├── .config.kiro
    └── specs/
        ├── design.md
        ├── requirements.md
        ├── tasks.md
        └── task.meta.json

## How to Run

1. Download or clone this repository.
2. Open the project folder.
3. Open `index.html` in a web browser.
4. Start using the dashboard.

No additional dependencies or installation are required.

## Browser Compatibility

Designed to work with modern web browsers, including:

- Google Chrome
- Mozilla Firefox
- Microsoft Edge
- Safari

## Data Storage

This project uses browser Local Storage to save:

- Custom user name
- To-Do tasks
- Quick Links

Data remains available after refreshing the page in the same browser, provided the browser's Local Storage is not cleared.

## Project Purpose

This project was developed as part of the RevoU Coding Camp mini-project to practice fundamental web development concepts, including HTML structure, CSS styling, JavaScript DOM manipulation, event handling, and browser Local Storage.

---

**Built with HTML, CSS, and Vanilla JavaScript.**
