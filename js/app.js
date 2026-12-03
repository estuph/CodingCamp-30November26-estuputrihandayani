// Todo Life Dashboard — app.js

// ---------------------------------------------------------------------------
// Storage utility
// ---------------------------------------------------------------------------
const Storage = {
  get(key, fallback = null) {
    try {
      const item = localStorage.getItem(key);
      if (item === null) return fallback;
      return JSON.parse(item);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // silently absorb quota-exceeded and other storage errors
    }
  },
};

// ---------------------------------------------------------------------------
// GreetingWidget
// ---------------------------------------------------------------------------
const GreetingWidget = {
  // DOM element references (set in init)
  _timeEl: null,
  _dateEl: null,
  _messageEl: null,
  _nameInput: null,
  _saveBtn: null,

  // In-memory state
  _name: '',

  // --- 3.1: Pure helper functions ---

  /**
   * Returns the current time as "HH:MM" (zero-padded).
   * @param {Date} date
   * @returns {string}
   */
  formatTime(date) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  },

  /**
   * Returns the current date as "Weekday, D Month YYYY"
   * e.g. "Wednesday, 3 December 2026".
   * @param {Date} date
   * @returns {string}
   */
  formatDate(date) {
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const weekday = weekdays[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${weekday}, ${day} ${month} ${year}`;
  },

  /**
   * Maps an hour (0–23) to a time-of-day greeting string.
   * 5–11  → "Good morning"
   * 12–17 → "Good afternoon"
   * 18–20 → "Good evening"
   * 21–23, 0–4 → "Good night"
   * @param {number} hour
   * @returns {string}
   */
  getGreeting(hour) {
    if (hour >= 5 && hour <= 11) return 'Good morning';
    if (hour >= 12 && hour <= 17) return 'Good afternoon';
    if (hour >= 18 && hour <= 20) return 'Good evening';
    return 'Good night';
  },

  /**
   * Builds the full greeting text, appending the name when non-empty.
   * e.g. buildGreetingText("Good morning", "Estu") → "Good morning, Estu!"
   * @param {string} greeting
   * @param {string} name
   * @returns {string}
   */
  buildGreetingText(greeting, name) {
    const trimmed = name.trim();
    return trimmed.length > 0 ? `${greeting}, ${trimmed}!` : greeting;
  },

  // --- 3.6: saveName / loadName / render ---

  /**
   * Persists the user's name to localStorage.
   * @param {string} name
   */
  saveName(name) {
    Storage.set('tld_username', name);
  },

  /**
   * Reads the user's name from localStorage; returns "" if absent.
   * @returns {string}
   */
  loadName() {
    return Storage.get('tld_username', '');
  },

  /**
   * Re-reads the current time and updates the time, date, and greeting DOM elements.
   */
  render() {
    const now = new Date();
    if (this._timeEl) this._timeEl.textContent = this.formatTime(now);
    if (this._dateEl) this._dateEl.textContent = this.formatDate(now);
    if (this._messageEl) {
      const greeting = this.getGreeting(now.getHours());
      this._messageEl.textContent = this.buildGreetingText(greeting, this._name);
    }
  },

  // --- 3.8: init ---

  /**
   * Queries DOM, loads persisted name, renders initial state, attaches listeners,
   * and starts the per-minute update interval.
   */
  init() {
    this._timeEl    = document.getElementById('greeting-time');
    this._dateEl    = document.getElementById('greeting-date');
    this._messageEl = document.getElementById('greeting-message');
    this._nameInput = document.getElementById('name-input');
    this._saveBtn   = document.getElementById('save-name-btn');

    // Restore persisted name and pre-fill input
    this._name = this.loadName();
    if (this._nameInput && this._name) {
      this._nameInput.value = this._name;
    }

    // Show initial time/date/greeting
    this.render();

    // Save-name button listener
    if (this._saveBtn) {
      this._saveBtn.addEventListener('click', () => {
        const newName = this._nameInput ? this._nameInput.value.trim() : '';
        this._name = newName;
        this.saveName(newName);
        this.render();
      });
    }

    // Update every minute so the displayed time stays current
    setInterval(() => this.render(), 60_000);
  },
};

// ---------------------------------------------------------------------------
// TimerWidget
// ---------------------------------------------------------------------------
const TimerWidget = {
  // DOM element references (set in init)
  _displayEl: null,
  _startBtn: null,
  _stopBtn: null,
  _resetBtn: null,

  // Countdown state
  _state: { remaining: 1500, running: false },

  // setInterval handle
  _intervalId: null,

  // --- 4.1: formatDisplay ---

  /**
   * Converts a total-seconds value to "MM:SS" with zero-padding.
   * e.g. formatDisplay(90) → "01:30", formatDisplay(1500) → "25:00"
   * @param {number} seconds
   * @returns {string}
   */
  formatDisplay(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  },

  // --- 4.2: State machine methods ---

  /**
   * Starts the countdown. No-op if already running (Requirement 2.7).
   */
  start() {
    if (this._state.running) return;
    this._state.running = true;
    this._intervalId = setInterval(() => this.tick(), 1000);
  },

  /**
   * Pauses the countdown, retaining the remaining time (Requirement 2.4).
   */
  stop() {
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._state.running = false;
  },

  /**
   * Stops any running countdown and restores the display to 25:00 (Requirement 2.5).
   */
  reset() {
    this.stop();
    this._state.remaining = 1500;
    this.render();
  },

  /**
   * Called every second while running. Decrements remaining, renders,
   * and triggers onComplete when the countdown reaches zero.
   */
  tick() {
    this._state.remaining = Math.max(0, this._state.remaining - 1);
    this.render();
    if (this._state.remaining <= 0) {
      this.onComplete();
    }
  },

  /**
   * Fires when the countdown reaches 00:00 (Requirement 2.6).
   * Stops the interval first so the alert cannot block a running tick.
   */
  onComplete() {
    this.stop();
    this.render(); // ensure display shows 00:00
    // Attempt an audible cue via the Web Audio API; fail silently if unavailable
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 1);
    } catch (e) {
      // Audio unavailable — fail silently
    }
    alert('Focus session complete!');
  },

  // --- 4.5: render and init ---

  /**
   * Updates the timer display element with the current remaining time.
   */
  render() {
    if (this._displayEl) {
      this._displayEl.textContent = this.formatDisplay(this._state.remaining);
    }
  },

  /**
   * Queries DOM elements, attaches button listeners, and renders the initial state.
   */
  init() {
    this._displayEl = document.getElementById('timer-display');
    this._startBtn  = document.getElementById('timer-start-btn');
    this._stopBtn   = document.getElementById('timer-stop-btn');
    this._resetBtn  = document.getElementById('timer-reset-btn');

    if (this._startBtn) this._startBtn.addEventListener('click', () => this.start());
    if (this._stopBtn)  this._stopBtn.addEventListener('click',  () => this.stop());
    if (this._resetBtn) this._resetBtn.addEventListener('click', () => this.reset());

    this.render();
  },
};

// ---------------------------------------------------------------------------
// TodoWidget
// ---------------------------------------------------------------------------
const TodoWidget = {
  // DOM element references (set in init)
  _form: null,
  _input: null,
  _addError: null,
  _listEl: null,
  _sortSelect: null,

  // In-memory state
  _tasks: [],
  _sortMode: 'default', // 'default' | 'status'

  // ---------------------------------------------------------------------------
  // 5.1 — ID generation, isDuplicate, addTask
  // ---------------------------------------------------------------------------

  /**
   * Generates a unique ID using crypto.randomUUID() when available,
   * falling back to a timestamp+random string.
   * @returns {string}
   */
  _generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString() + Math.random().toString(36).slice(2);
  },

  /**
   * Returns true when any existing task's title matches the given title
   * under case-insensitive comparison.
   * @param {string} title
   * @param {Array} tasks
   * @returns {boolean}
   */
  isDuplicate(title, tasks) {
    const lower = title.toLowerCase();
    return tasks.some(t => t.title.toLowerCase() === lower);
  },

  /**
   * Validates and adds a new task.
   * Returns the new task object on success, or null on rejection.
   * @param {string} title
   * @returns {Object|null}
   */
  addTask(title) {
    const trimmed = title.trim();
    if (trimmed.length === 0) return null;
    if (this.isDuplicate(trimmed, this._tasks)) return null;

    const task = {
      id: this._generateId(),
      title: trimmed,
      completed: false,
      createdAt: Date.now(),
    };
    this._tasks.push(task);
    this.saveTasks(this._tasks);
    this.render();
    return task;
  },

  // ---------------------------------------------------------------------------
  // 5.2 — editTask
  // ---------------------------------------------------------------------------

  /**
   * Updates a task's title by id.
   * Returns true on success, false when the new title is empty or task not found.
   * On rejection, finds the inline validation message element via
   * [data-edit-id="<id>"] and sets its textContent before returning false.
   * @param {string} id
   * @param {string} newTitle
   * @returns {boolean}
   */
  editTask(id, newTitle) {
    const trimmed = newTitle.trim();
    if (trimmed.length === 0) {
      // Surface the validation message in the edit field for this task
      const errorEl = document.querySelector(`[data-edit-id="${id}"]`);
      if (errorEl) {
        errorEl.textContent = 'Task title cannot be empty.';
        errorEl.hidden = false;
      }
      return false;
    }

    const task = this._tasks.find(t => t.id === id);
    if (!task) return false;

    task.title = trimmed;
    this.saveTasks(this._tasks);
    this.render();
    return true;
  },

  // ---------------------------------------------------------------------------
  // 5.3 — toggleComplete, deleteTask, sortTasks, saveTasks, loadTasks
  // ---------------------------------------------------------------------------

  /**
   * Flips the completed flag on the task with the given id.
   * @param {string} id
   */
  toggleComplete(id) {
    const task = this._tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    this.saveTasks(this._tasks);
    this.render();
  },

  /**
   * Removes the task with the given id from the in-memory array.
   * @param {string} id
   */
  deleteTask(id) {
    this._tasks = this._tasks.filter(t => t.id !== id);
    this.saveTasks(this._tasks);
    this.render();
  },

  /**
   * Returns a sorted copy of tasks: incomplete tasks first, completed last.
   * Preserves original relative order within each group (stable sort).
   * @param {Array} tasks
   * @returns {Array}
   */
  sortTasks(tasks) {
    const incomplete = tasks.filter(t => !t.completed);
    const completed  = tasks.filter(t =>  t.completed);
    return [...incomplete, ...completed];
  },

  /**
   * Persists the task array to localStorage under key "tld_tasks".
   * @param {Array} tasks
   */
  saveTasks(tasks) {
    Storage.set('tld_tasks', tasks);
  },

  /**
   * Reads the task array from localStorage.
   * Returns [] when the key is absent or the stored value is not an array.
   * @returns {Array}
   */
  loadTasks() {
    const data = Storage.get('tld_tasks', []);
    return Array.isArray(data) ? data : [];
  },

  // ---------------------------------------------------------------------------
  // 5.4 — render, init
  // ---------------------------------------------------------------------------

  /**
   * Rebuilds the full task-list DOM from current in-memory state.
   * When sortMode is 'status', passes tasks through sortTasks first.
   */
  render() {
    if (!this._listEl) return;

    const displayTasks = this._sortMode === 'status'
      ? this.sortTasks(this._tasks)
      : this._tasks;

    // Clear and rebuild
    this._listEl.innerHTML = '';

    displayTasks.forEach(task => {
      const li = document.createElement('li');
      li.className = 'todo-item' + (task.completed ? ' todo-item--completed' : '');
      li.dataset.id = task.id;

      // --- View mode ---
      const viewDiv = document.createElement('div');
      viewDiv.className = 'todo-view';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo-checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', `Mark "${task.title}" complete`);
      checkbox.addEventListener('change', () => this.toggleComplete(task.id));

      const titleSpan = document.createElement('span');
      titleSpan.className = 'todo-title';
      titleSpan.textContent = task.title;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'todo-edit-btn';
      editBtn.setAttribute('aria-label', `Edit "${task.title}"`);
      editBtn.textContent = '✏️';
      editBtn.addEventListener('click', () => this._openEditMode(li, task));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'todo-delete-btn';
      deleteBtn.setAttribute('aria-label', `Delete "${task.title}"`);
      deleteBtn.textContent = '🗑';
      deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

      viewDiv.appendChild(checkbox);
      viewDiv.appendChild(titleSpan);
      viewDiv.appendChild(editBtn);
      viewDiv.appendChild(deleteBtn);

      // --- Edit mode (hidden by default) ---
      const editDiv = document.createElement('div');
      editDiv.className = 'todo-edit-form';
      editDiv.hidden = true;

      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'todo-edit-input';
      editInput.value = task.title;
      editInput.setAttribute('aria-label', 'Edit task title');

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'todo-save-btn';
      saveBtn.textContent = 'Save';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'todo-cancel-btn';
      cancelBtn.textContent = 'Cancel';

      const editError = document.createElement('p');
      editError.className = 'validation-message';
      editError.setAttribute('aria-live', 'polite');
      editError.setAttribute('data-edit-id', task.id);
      editError.hidden = true;

      saveBtn.addEventListener('click', () => {
        this.editTask(task.id, editInput.value);
        // On success, render() already replaced the DOM so no further action needed.
        // On failure, editTask sets the message directly via [data-edit-id].
      });

      cancelBtn.addEventListener('click', () => {
        editDiv.hidden = true;
        viewDiv.hidden = false;
      });

      editDiv.appendChild(editInput);
      editDiv.appendChild(saveBtn);
      editDiv.appendChild(cancelBtn);
      editDiv.appendChild(editError);

      li.appendChild(viewDiv);
      li.appendChild(editDiv);

      this._listEl.appendChild(li);
    });
  },

  /**
   * Switches a task row from view mode to edit mode.
   * @param {HTMLElement} li
   * @param {Object} task
   */
  _openEditMode(li, task) {
    const viewDiv = li.querySelector('.todo-view');
    const editDiv = li.querySelector('.todo-edit-form');
    const editInput = li.querySelector('.todo-edit-input');
    const editError = li.querySelector('.validation-message');

    if (viewDiv) viewDiv.hidden = true;
    if (editDiv) editDiv.hidden = false;
    if (editInput) {
      editInput.value = task.title;
      editInput.focus();
    }
    if (editError) editError.hidden = true;
  },

  /**
   * Queries DOM elements, loads persisted tasks, renders initial state,
   * and attaches the add-task form and sort control listeners.
   */
  init() {
    this._form      = document.getElementById('todo-add-form');
    this._input     = document.getElementById('todo-input');
    this._addError  = document.getElementById('todo-add-error');
    this._listEl    = document.getElementById('todo-list');
    this._sortSelect = document.getElementById('todo-sort');

    // Load persisted tasks
    this._tasks = this.loadTasks();

    // Render initial list
    this.render();

    // Add-task form submit listener
    if (this._form) {
      this._form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = this._input ? this._input.value : '';
        const result = this.addTask(title);

        if (result === null) {
          // Determine specific error message
          const trimmed = title.trim();
          let message = 'Please enter a task title.';
          if (trimmed.length > 0 && this.isDuplicate(trimmed, this._tasks)) {
            message = `"${trimmed}" is already in your list.`;
          }
          if (this._addError) {
            this._addError.textContent = message;
            this._addError.hidden = false;
          }
        } else {
          // Clear input and error on success
          if (this._input) this._input.value = '';
          if (this._addError) {
            this._addError.textContent = '';
            this._addError.hidden = true;
          }
        }
      });
    }

    // Sort control change listener
    if (this._sortSelect) {
      this._sortSelect.addEventListener('change', () => {
        this._sortMode = this._sortSelect.value;
        this.render();
      });
    }
  },
};

// ---------------------------------------------------------------------------
// QuickLinksWidget
// ---------------------------------------------------------------------------
const QuickLinksWidget = {
  // DOM element references (set in init)
  _form: null,
  _labelInput: null,
  _urlInput: null,
  _addError: null,
  _listEl: null,

  // In-memory state
  _links: [],

  // ---------------------------------------------------------------------------
  // 7.1 — normalizeUrl, addLink
  // ---------------------------------------------------------------------------

  /**
   * Prepends "https://" to a URL that lacks a protocol prefix.
   * Returns the URL unchanged if it already starts with "http://" or "https://".
   * @param {string} url
   * @returns {string}
   */
  normalizeUrl(url) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return 'https://' + url;
  },

  /**
   * Validates, normalises, and adds a new link.
   * Returns the new link object on success, or null when either field is blank.
   * @param {string} label
   * @param {string} url
   * @returns {Object|null}
   */
  addLink(label, url) {
    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();
    if (trimmedLabel.length === 0 || trimmedUrl.length === 0) return null;

    const normalised = this.normalizeUrl(trimmedUrl);
    const id = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
      ? crypto.randomUUID()
      : Date.now().toString() + Math.random().toString(36).slice(2);

    const link = { id, label: trimmedLabel, url: normalised };
    this._links.push(link);
    this.saveLinks(this._links);
    this.render();
    return link;
  },

  // ---------------------------------------------------------------------------
  // 7.2 — deleteLink, saveLinks, loadLinks
  // ---------------------------------------------------------------------------

  /**
   * Removes the link with the given id, persists the change, and re-renders.
   * @param {string} id
   */
  deleteLink(id) {
    this._links = this._links.filter(l => l.id !== id);
    this.saveLinks(this._links);
    this.render();
  },

  /**
   * Persists the links array to localStorage under key "tld_links".
   * @param {Array} links
   */
  saveLinks(links) {
    Storage.set('tld_links', links);
  },

  /**
   * Reads the links array from localStorage.
   * Returns [] when the key is absent or the stored value cannot be parsed —
   * Storage.get already handles that via its fallback parameter.
   * @returns {Array}
   */
  loadLinks() {
    return Storage.get('tld_links', []);
  },

  // ---------------------------------------------------------------------------
  // 7.3 — render, init
  // ---------------------------------------------------------------------------

  /**
   * Rebuilds the links panel DOM entirely from the in-memory links array.
   * Also clears the inline validation message area.
   */
  render() {
    if (!this._listEl) return;

    this._listEl.innerHTML = '';

    this._links.forEach(link => {
      const item = document.createElement('div');
      item.className = 'quicklinks-item';
      item.setAttribute('role', 'listitem');

      const linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'quicklinks-link-btn';
      linkBtn.textContent = link.label;
      linkBtn.setAttribute('aria-label', `Open ${link.label}`);
      linkBtn.addEventListener('click', () => window.open(link.url, '_blank'));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'quicklinks-delete-btn';
      deleteBtn.setAttribute('aria-label', `Delete link "${link.label}"`);
      deleteBtn.textContent = '×';
      deleteBtn.addEventListener('click', () => this.deleteLink(link.id));

      item.appendChild(linkBtn);
      item.appendChild(deleteBtn);
      this._listEl.appendChild(item);
    });
  },

  /**
   * Queries DOM elements, loads persisted links, renders the initial state,
   * and attaches the add-link form submit listener.
   */
  init() {
    this._form       = document.getElementById('quicklinks-add-form');
    this._labelInput = document.getElementById('link-label-input');
    this._urlInput   = document.getElementById('link-url-input');
    this._addError   = document.getElementById('quicklinks-add-error');
    this._listEl     = document.getElementById('quicklinks-list');

    // Load persisted links
    this._links = this.loadLinks();
    if (!Array.isArray(this._links)) this._links = [];

    // Render initial state
    this.render();

    // Add-link form submit listener
    if (this._form) {
      this._form.addEventListener('submit', (e) => {
        e.preventDefault();
        const labelVal = this._labelInput ? this._labelInput.value : '';
        const urlVal   = this._urlInput   ? this._urlInput.value   : '';
        const result   = this.addLink(labelVal, urlVal);

        if (result === null) {
          if (this._addError) {
            this._addError.textContent = 'Please enter both a label and a URL.';
            this._addError.hidden = false;
          }
        } else {
          if (this._labelInput) this._labelInput.value = '';
          if (this._urlInput)   this._urlInput.value   = '';
          if (this._addError) {
            this._addError.textContent = '';
            this._addError.hidden = true;
          }
        }
      });
    }
  },
};

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  GreetingWidget.init();
  TimerWidget.init();
  TodoWidget.init();
  QuickLinksWidget.init();
});
