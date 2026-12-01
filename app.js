(function () {
  "use strict";

  var NAME_KEY = "taskly.name";
  var TASKS_KEY = "taskly.tasks";
  var FOCUS_KEY = "taskly.focus";
  var THEME_KEY = "taskly.theme";

  var loginScreen = document.getElementById("loginScreen");
  var appScreen = document.getElementById("appScreen");
  var loginForm = document.getElementById("loginForm");
  var nameInput = document.getElementById("nameInput");
  var greeting = document.getElementById("greeting");
  var todayEl = document.getElementById("today");
  var changeName = document.getElementById("changeName");
  var addForm = document.getElementById("addForm");
  var taskInput = document.getElementById("taskInput");
  var list = document.getElementById("list");
  var empty = document.getElementById("empty");
  var count = document.getElementById("count");
  var barFill = document.getElementById("barFill");
  var clockEl = document.getElementById("clock");
  var focusToggle = document.getElementById("focusToggle");
  var focusDone = document.getElementById("focusDone");
  var focusTodayTotal = document.getElementById("focusTodayTotal");
  var historyList = document.getElementById("historyList");
  var historyEmpty = document.getElementById("historyEmpty");
  var themeButtons = document.querySelectorAll(".swatch");
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');

  var tasks = [];

  function readTasks() {
    try {
      var raw = localStorage.getItem(TASKS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch (err) {
      /* storage full or blocked: keep the session usable */
    }
  }

  function name() {
    try {
      return localStorage.getItem(NAME_KEY) || "";
    } catch (err) {
      return "";
    }
  }

  function storeName(value) {
    try {
      localStorage.setItem(NAME_KEY, value);
    } catch (err) {
      /* ignore */
    }
  }

  function capitalize(value) {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function showApp() {
    var who = capitalize(name().trim());
    greeting.textContent = who ? "Hi, " + who + " 👋" : "Hi there 👋";

    var now = new Date();
    todayEl.textContent = now.toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

    loginScreen.hidden = true;
    appScreen.hidden = false;
    render();
  }

  function showLogin(prefill) {
    appScreen.hidden = true;
    loginScreen.hidden = false;
    nameInput.value = prefill || "";
    nameInput.focus();
  }

  function makeItem(task) {
    var li = document.createElement("li");
    li.className = "item" + (task.done ? " done" : "");

    var tick = document.createElement("button");
    tick.type = "button";
    tick.className = "tick";
    tick.setAttribute("aria-label", task.done ? "Mark as not done" : "Mark as done");
    tick.addEventListener("click", function () {
      task.done = !task.done;
      saveTasks();
      render();
    });

    var text = document.createElement("span");
    text.className = "text";
    text.textContent = task.text;
    text.addEventListener("click", function () {
      task.done = !task.done;
      saveTasks();
      render();
    });

    var del = document.createElement("button");
    del.type = "button";
    del.className = "del";
    del.setAttribute("aria-label", "Delete task");
    del.textContent = "×";
    del.addEventListener("click", function () {
      tasks = tasks.filter(function (t) {
        return t.id !== task.id;
      });
      saveTasks();
      render();
    });

    li.appendChild(tick);
    li.appendChild(text);
    li.appendChild(del);
    return li;
  }

  function render() {
    list.textContent = "";

    var done = 0;
    tasks.forEach(function (task) {
      if (task.done) done += 1;
      list.appendChild(makeItem(task));
    });

    var total = tasks.length;
    count.textContent = done + " of " + total + " done";
    barFill.style.width = total ? Math.round((done / total) * 100) + "%" : "0%";
    empty.hidden = total > 0;
  }

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var value = nameInput.value.trim();
    if (!value) {
      nameInput.focus();
      return;
    }
    storeName(value);
    showApp();
    taskInput.focus();
  });

  addForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var value = taskInput.value.trim();
    if (!value) return;

    tasks.unshift({
      id: String(Date.now()) + Math.random().toString(16).slice(2),
      text: value,
      done: false
    });

    taskInput.value = "";
    saveTasks();
    render();
    taskInput.focus();
  });

  changeName.addEventListener("click", function () {
    showLogin(name());
  });

  /* ---------- Themes ---------- */

  var THEMES = {
    indigo: "#4f46e5",
    midnight: "#0f1020",
    ocean: "#0e7490",
    sunset: "#ea580c",
    forest: "#15803d"
  };

  function applyTheme(key) {
    var chosen = THEMES[key] ? key : "indigo";
    document.documentElement.setAttribute("data-theme", chosen);
    if (themeColorMeta) themeColorMeta.setAttribute("content", THEMES[chosen]);

    Array.prototype.forEach.call(themeButtons, function (button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-theme") === chosen ? "true" : "false"
      );
    });
  }

  function readTheme() {
    try {
      return localStorage.getItem(THEME_KEY) || "indigo";
    } catch (err) {
      return "indigo";
    }
  }

  Array.prototype.forEach.call(themeButtons, function (button) {
    button.addEventListener("click", function () {
      var key = button.getAttribute("data-theme");
      applyTheme(key);
      try {
        localStorage.setItem(THEME_KEY, key);
      } catch (err) {
        /* storage blocked: theme still applies for this session */
      }
    });
  });

  applyTheme(readTheme());

  /* ---------- Focus timer + per-day study history ---------- */

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function dayKey(date) {
    return (
      date.getFullYear() +
      "-" +
      pad2(date.getMonth() + 1) +
      "-" +
      pad2(date.getDate())
    );
  }

  function formatClock(totalSeconds) {
    var secs = Math.max(0, Math.floor(totalSeconds));
    var hours = Math.floor(secs / 3600);
    var minutes = Math.floor((secs % 3600) / 60);
    var seconds = secs % 60;
    return hours > 0
      ? hours + ":" + pad2(minutes) + ":" + pad2(seconds)
      : pad2(minutes) + ":" + pad2(seconds);
  }

  function formatDuration(totalSeconds) {
    var secs = Math.floor(totalSeconds);
    if (secs < 60) return secs + "s";
    var minutes = Math.floor(secs / 60);
    if (minutes < 60) return minutes + "m";
    var hours = Math.floor(minutes / 60);
    var rest = minutes % 60;
    return rest ? hours + "h " + rest + "m" : hours + "h";
  }

  function dayLabel(key) {
    var parts = key.split("-");
    var date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );
    var today = new Date();
    var yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (key === dayKey(today)) return "Today";
    if (key === dayKey(yesterday)) return "Yesterday";
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
  }

  var focus = { running: false, lastTick: 0, sessionSec: 0, history: {} };
  var lastHistoryRender = "";

  function readFocus() {
    var state = { running: false, lastTick: 0, sessionSec: 0, history: {} };
    try {
      var raw = localStorage.getItem(FOCUS_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object") {
        state.sessionSec = Number(parsed.sessionSec) || 0;
        state.running = parsed.running === true;
        if (parsed.history && typeof parsed.history === "object") {
          Object.keys(parsed.history).forEach(function (key) {
            var value = Number(parsed.history[key]);
            if (isFinite(value) && value > 0) state.history[key] = value;
          });
        }
      }
    } catch (err) {
      /* ignore broken storage */
    }
    /* A timer left running while the app was closed starts counting again now. */
    state.lastTick = Date.now();
    return state;
  }

  function saveFocus() {
    try {
      localStorage.setItem(FOCUS_KEY, JSON.stringify(focus));
    } catch (err) {
      /* storage full or blocked: timer still works this session */
    }
  }

  function todaySeconds() {
    return focus.history[dayKey(new Date())] || 0;
  }

  function renderFocusClock() {
    clockEl.textContent = formatClock(focus.sessionSec);
    focusTodayTotal.textContent = "Today " + formatDuration(todaySeconds());
    focusToggle.textContent = focus.running
      ? "Pause"
      : focus.sessionSec > 0
      ? "Resume"
      : "Start";
    clockEl.classList.toggle("live", focus.running);
  }

  function renderHistory() {
    var keys = Object.keys(focus.history)
      .filter(function (key) {
        return focus.history[key] >= 1;
      })
      .sort()
      .reverse()
      .slice(0, 30);

    historyList.textContent = "";
    keys.forEach(function (key) {
      var li = document.createElement("li");
      li.className = "history-item" + (key === dayKey(new Date()) ? " today" : "");

      var label = document.createElement("span");
      label.className = "history-day";
      label.textContent = dayLabel(key);

      var value = document.createElement("span");
      value.className = "history-time";
      value.textContent = formatDuration(focus.history[key]);

      li.appendChild(label);
      li.appendChild(value);
      historyList.appendChild(li);
    });

    historyEmpty.hidden = keys.length > 0;
  }

  function tick() {
    if (!focus.running) return;
    var now = Date.now();
    var delta = (now - focus.lastTick) / 1000;
    focus.lastTick = now;
    if (delta <= 0) return;

    if (delta > 3600) delta = 3600; // ignore huge jumps (e.g. clock changed)
    focus.sessionSec += delta;

    var key = dayKey(new Date(now));
    focus.history[key] = (focus.history[key] || 0) + delta;

    renderFocusClock();

    var renderKey = key + ":" + Math.floor(focus.history[key] / 60);
    if (renderKey !== lastHistoryRender) {
      lastHistoryRender = renderKey;
      renderHistory();
    }
  }

  function setRunning(running) {
    if (focus.running) tick();
    focus.running = running;
    focus.lastTick = Date.now();
    saveFocus();
    renderFocusClock();
    renderHistory();
    lastHistoryRender = dayKey(new Date()) + ":" + Math.floor(todaySeconds() / 60);
  }

  focusToggle.addEventListener("click", function () {
    setRunning(!focus.running);
  });

  focusDone.addEventListener("click", function () {
    if (focus.running) tick();
    focus.running = false;
    focus.sessionSec = 0;
    saveFocus();
    renderFocusClock();
    renderHistory();
  });

  document.addEventListener("visibilitychange", function () {
    tick();
    if (document.visibilityState === "hidden") saveFocus();
  });

  window.addEventListener("pagehide", function () {
    tick();
    saveFocus();
  });

  focus = readFocus();
  renderFocusClock();
  renderHistory();
  lastHistoryRender = dayKey(new Date()) + ":" + Math.floor(todaySeconds() / 60);
  window.setInterval(tick, 1000);

  tasks = readTasks();
  if (name()) {
    showApp();
  } else {
    showLogin("");
  }
})();
