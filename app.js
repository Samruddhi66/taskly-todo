(function () {
  "use strict";

  var NAME_KEY = "taskly.name";
  var TASKS_KEY = "taskly.tasks";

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

  tasks = readTasks();
  if (name()) {
    showApp();
  } else {
    showLogin("");
  }
})();
