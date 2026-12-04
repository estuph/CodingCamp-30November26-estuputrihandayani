// Todo Life Dashboard � app.js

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
  _subtextEl: null,
  _nameInput: null,
  _saveBtn: null,

  // In-memory state
  _name: '',

  // --- Pure helper functions ---

  /**
   * Returns the current time as "HH:MM:SS" (zero-padded). FIX #6: Added seconds.
   * @param {Date} date
   * @returns {string}
   */
  formatTime(date) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  },

  /**
   * Returns the current date as "Weekday, D Month YYYY"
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
   * Maps an hour (0-23) to a greeting string.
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
   * Maps an hour (0-23) to a motivational message.
   * @param {number} hour
   * @returns {string}
   */
  getMotivationalMessage(hour) {
    if (hour >= 5 && hour <= 10) return 'A fresh start, a new opportunity.';
    if (hour >= 11 && hour <= 14) return 'Keep going, you\'re making progress.';
    if (hour >= 15 && hour <= 17) return 'Stay focused and finish strong.';
    if (hour >= 18 && hour <= 23) return 'Take a moment to celebrate your progress.';
    return 'Rest well and recharge for tomorrow.';
  },

  /**
   * Builds the full greeting text, appending the name when non-empty.
   * @param {string} greeting
   * @param {string} name
   * @returns {string}
   */
  buildGreetingText(greeting, name) {
    const trimmed = name.trim();
    return trimmed.length > 0 ? `${greeting}, ${trimmed}!` : greeting;
  },

  // --- saveName / loadName / render ---

  saveName(name) {
    Storage.set('tld_username', name);
  },

  loadName() {
    return Storage.get('tld_username', '');
  },

  render() {
    const now = new Date();
    if (this._timeEl) this._timeEl.textContent = this.formatTime(now);
    if (this._dateEl) this._dateEl.textContent = this.formatDate(now);
    if (this._messageEl) {
      const greeting = this.getGreeting(now.getHours());
      this._messageEl.textContent = this.buildGreetingText(greeting, this._name);
    }
    if (this._subtextEl) {
      const motivationalMsg = this.getMotivationalMessage(now.getHours());
      this._subtextEl.textContent = motivationalMsg;
    }
  },

  // --- init ---

  init() {
    this._timeEl    = document.getElementById('greeting-time');
    this._dateEl    = document.getElementById('greeting-date');
    this._messageEl = document.getElementById('greeting-message');
    this._subtextEl = document.getElementById('greeting-subtext');
    this._nameInput = document.getElementById('name-input');
    this._saveBtn   = document.getElementById('save-name-btn');

    // Restore persisted name and pre-fill input
    this._name = this.loadName();
    if (this._nameInput && this._name) {
      this._nameInput.value = this._name;
    }

    // Show initial time/date/greeting
    this.render();

    // FIX #5: Save name on button click
    if (this._saveBtn) {
      this._saveBtn.addEventListener('click', () => {
        const newName = this._nameInput ? this._nameInput.value.trim() : '';
        this._name = newName;
        this.saveName(newName);
        this.render();
      });
    }

    // FIX #5: Also save name when Enter is pressed in the input field
    if (this._nameInput) {
      this._nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const newName = this._nameInput.value.trim();
          this._name = newName;
          this.saveName(newName);
          this.render();
        }
      });
    }

    // FIX #6: Update every second so seconds visibly change in real time
    setInterval(() => this.render(), 1000);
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

  // Countdown state � _completed tracks whether the session just finished
  _state: { remaining: 1500, running: false, completed: false },

  // setInterval handle
  _intervalId: null,

  // --- formatDisplay ---

  /**
   * Converts a total-seconds value to "MM:SS" with zero-padding.
   * @param {number} seconds
   * @returns {string}
   */
  formatDisplay(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  },

  // --- FIX #2: updateButtonStates ---

  /**
   * Updates disabled state and CSS class of each timer button based on current state.
   *
   * Idle    (25:00, not running): Start=enabled/primary, Stop=disabled, Reset=disabled
   * Running                     : Start=disabled, Stop=enabled/primary, Reset=enabled/secondary
   * Paused  (>0, not running)   : Start=enabled/primary, Stop=disabled, Reset=enabled/secondary
   * Completed (0:00, not running): Start=disabled, Stop=disabled, Reset=enabled/secondary
   */
  updateButtonStates() {
    if (!this._startBtn || !this._stopBtn || !this._resetBtn) return;

    const { remaining, running, completed } = this._state;
    const isIdle      = remaining === 1500 && !running && !completed;
    const isRunning   = running;
    const isCompleted = completed || (remaining === 0 && !running);
    const isPaused    = !running && !isIdle && !isCompleted;

    // --- Start ---
    this._startBtn.disabled = isRunning || isCompleted;
    this._startBtn.classList.remove('timer-btn-primary', 'timer-btn-secondary', 'timer-btn-disabled');
    if (!isRunning && !isCompleted) {
      this._startBtn.classList.add('timer-btn-primary');
    }

    // --- Stop ---
    this._stopBtn.disabled = !isRunning;
    this._stopBtn.classList.remove('timer-btn-primary', 'timer-btn-secondary', 'timer-btn-disabled');
    if (isRunning) {
      this._stopBtn.classList.add('timer-btn-primary');
    }

    // --- Reset ---
    this._resetBtn.disabled = isIdle;
    this._resetBtn.classList.remove('timer-btn-primary', 'timer-btn-secondary', 'timer-btn-disabled');
    if (!isIdle) {
      this._resetBtn.classList.add('timer-btn-secondary');
    }
  },

  // --- State machine methods ---

  /**
   * Starts the countdown. No-op if already running or completed.
   */
  start() {
    if (this._state.running) return;
    if (this._state.remaining <= 0) return; // FIX #2: prevent start at 00:00
    this._state.running = true;
    this._state.completed = false;
    this._intervalId = setInterval(() => this.tick(), 1000);
    this.updateButtonStates();
  },

  /**
   * Pauses the countdown, retaining the remaining time.
   */
  stop() {
    clearInterval(this._intervalId);
    this._intervalId = null;
    this._state.running = false;
    this.updateButtonStates();
  },

  /**
   * Stops any running countdown and restores the display to 25:00.
   */
  reset() {
    this.stop();
    this._state.remaining = 1500;
    this._state.completed = false;
    this.render();
    this.updateButtonStates();
  },

  /**
   * Called every second while running.
   */
  tick() {
    this._state.remaining = Math.max(0, this._state.remaining - 1);
    this.render();
    if (this._state.remaining <= 0) {
      this.onComplete();
    }
  },

  /**
   * Fires when the countdown reaches 00:00.
   */
  onComplete() {
    this.stop();
    this._state.completed = true;
    this.render();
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
      // Audio unavailable � fail silently
    }
    alert('Focus session complete!');
    this.updateButtonStates();
  },

  // --- render and init ---

  render() {
    if (this._displayEl) {
      this._displayEl.textContent = this.formatDisplay(this._state.remaining);
    }
  },

  init() {
    this._displayEl = document.getElementById('timer-display');
    this._startBtn  = document.getElementById('timer-start-btn');
    this._stopBtn   = document.getElementById('timer-stop-btn');
    this._resetBtn  = document.getElementById('timer-reset-btn');

    if (this._startBtn) this._startBtn.addEventListener('click', () => this.start());
    if (this._stopBtn)  this._stopBtn.addEventListener('click',  () => this.stop());
    if (this._resetBtn) this._resetBtn.addEventListener('click', () => this.reset());

    this.render();
    this.updateButtonStates(); // FIX #2: set initial button states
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
  // ID generation, isDuplicate, addTask
  // ---------------------------------------------------------------------------

  _generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString() + Math.random().toString(36).slice(2);
  },

  isDuplicate(title, tasks) {
    const lower = title.toLowerCase();
    return tasks.some(t => t.title.toLowerCase() === lower);
  },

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
  // editTask
  // ---------------------------------------------------------------------------

  editTask(id, newTitle) {
    const trimmed = newTitle.trim();
    if (trimmed.length === 0) {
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
  // toggleComplete, deleteTask, sortTasks, saveTasks, loadTasks
  // ---------------------------------------------------------------------------

  toggleComplete(id) {
    const task = this._tasks.find(t => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    this.saveTasks(this._tasks);
    this.render();
  },

  deleteTask(id) {
    this._tasks = this._tasks.filter(t => t.id !== id);
    this.saveTasks(this._tasks);
    this.render();
  },

  sortTasks(tasks) {
    const incomplete = tasks.filter(t => !t.completed);
    const completed  = tasks.filter(t =>  t.completed);
    return [...incomplete, ...completed];
  },

  saveTasks(tasks) {
    Storage.set('tld_tasks', tasks);
  },

  loadTasks() {
    const data = Storage.get('tld_tasks', []);
    return Array.isArray(data) ? data : [];
  },

  // ---------------------------------------------------------------------------
  // render, init
  // ---------------------------------------------------------------------------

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

      // FIX #4: Add title attribute for accessibility
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'todo-edit-btn';
      editBtn.setAttribute('aria-label', `Edit task: ${task.title}`);
      editBtn.setAttribute('title', `Edit task: ${task.title}`);
      editBtn.textContent = '\u270F\uFE0F';
      editBtn.addEventListener('click', () => this._openEditMode(li, task));

      // FIX #4: Add title attribute and visible red delete icon
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'todo-delete-btn';
      deleteBtn.setAttribute('aria-label', `Delete task: ${task.title}`);
      deleteBtn.setAttribute('title', `Delete task: ${task.title}`);
      deleteBtn.textContent = '\u2715'; // ? � clearly visible, turns red on hover
      deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

      viewDiv.appendChild(checkbox);
      viewDiv.appendChild(titleSpan);
      viewDiv.appendChild(editBtn);
      viewDiv.appendChild(deleteBtn);

      // --- FIX #1: Edit mode hidden by default ---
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
        // On success editTask calls render() which replaces the DOM.
        // On failure it surfaces the error message via [data-edit-id].
        this.editTask(task.id, editInput.value);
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
    const viewDiv   = li.querySelector('.todo-view');
    const editDiv   = li.querySelector('.todo-edit-form');
    const editInput = li.querySelector('.todo-edit-input');
    const editError = li.querySelector('.validation-message');

    if (viewDiv)   viewDiv.hidden   = true;
    if (editDiv)   editDiv.hidden   = false;
    if (editInput) {
      editInput.value = task.title;
      editInput.focus();
    }
    if (editError) editError.hidden = true;
  },

  init() {
    this._form       = document.getElementById('todo-add-form');
    this._input      = document.getElementById('todo-input');
    this._addError   = document.getElementById('todo-add-error');
    this._listEl     = document.getElementById('todo-list');
    this._sortSelect = document.getElementById('todo-sort');

    // Load persisted tasks
    this._tasks = this.loadTasks();

    // Restore persisted sort preference
    const savedSort = Storage.get('tld_sort_mode', 'default');
    this._sortMode = (savedSort === 'status') ? 'status' : 'default';
    if (this._sortSelect) this._sortSelect.value = this._sortMode;

    // Render initial list
    this.render();

    // Add-task form submit listener
    if (this._form) {
      this._form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = this._input ? this._input.value : '';
        const result = this.addTask(title);

        if (result === null) {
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
          if (this._input)    this._input.value = '';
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
        Storage.set('tld_sort_mode', this._sortMode);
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
  // normalizeUrl, addLink
  // ---------------------------------------------------------------------------

  /**
   * FIX #3: Prepends "https://" to a URL that lacks a protocol prefix.
   * @param {string} url
   * @returns {string}
   */
  normalizeUrl(url) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return 'https://' + url;
  },

  addLink(label, url) {
    const trimmedLabel = label.trim();
    const trimmedUrl   = url.trim();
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
  // deleteLink, saveLinks, loadLinks
  // ---------------------------------------------------------------------------

  deleteLink(id) {
    this._links = this._links.filter(l => l.id !== id);
    this.saveLinks(this._links);
    this.render();
  },

  saveLinks(links) {
    Storage.set('tld_links', links);
  },

  loadLinks() {
    return Storage.get('tld_links', []);
  },

  // ---------------------------------------------------------------------------
  // render, init
  // ---------------------------------------------------------------------------

  /**
   * Rebuilds the links panel DOM from in-memory state.
   * FIX #3: Shows empty state message when there are no links.
   * FIX #3: Opens links securely with noopener,noreferrer.
   */
  render() {
    if (!this._listEl) return;

    this._listEl.innerHTML = '';

    // FIX #3: Empty state
    if (this._links.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'quicklinks-empty';
      emptyMsg.textContent = 'No links yet. Add your favorite websites above.';
      this._listEl.appendChild(emptyMsg);
      return;
    }

    this._links.forEach(link => {
      const item = document.createElement('div');
      item.className = 'quicklinks-item';
      item.setAttribute('role', 'listitem');

      const linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'quicklinks-link-btn';
      linkBtn.textContent = link.label;
      linkBtn.setAttribute('aria-label', `Open ${link.label}`);
      // FIX #3: Secure new-tab opening
      linkBtn.addEventListener('click', () => window.open(link.url, '_blank', 'noopener,noreferrer'));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'quicklinks-delete-btn';
      deleteBtn.setAttribute('aria-label', `Delete link "${link.label}"`);
      deleteBtn.textContent = '\u00D7';
      deleteBtn.addEventListener('click', () => this.deleteLink(link.id));

      item.appendChild(linkBtn);
      item.appendChild(deleteBtn);
      this._listEl.appendChild(item);
    });
  },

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