const STORAGE_KEY = "todoCursor.tasks";
const THEME_KEY = "todoCursor.theme";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const remainingCount = document.getElementById("remaining-count");
const clearCompletedBtn = document.getElementById("clear-completed");
const themeToggle = document.getElementById("theme-toggle");
const motionOK = window.matchMedia
  ? window.matchMedia("(prefers-reduced-motion: no-preference)")
  : { matches: true };

let todos = loadTodos();
render();
applyStoredTheme();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const newTodo = {
    id: crypto.randomUUID(),
    text,
    completed: false,
    createdAt: Date.now(),
  };

  todos = [newTodo, ...todos];
  persist();
  render({ animateId: newTodo.id });
  form.reset();
});

list.addEventListener("click", (event) => {
  const target = event.target;
  if (target.matches("[data-action='toggle']")) {
    toggleTodo(target.dataset.id);
  }
  if (target.matches("[data-action='delete']")) {
    deleteTodo(target.dataset.id);
  }
});

clearCompletedBtn.addEventListener("click", () => {
  const completedItems = list.querySelectorAll(".todo-item.completed");
  if (!completedItems.length) return;

  if (motionOK.matches) {
    let remaining = completedItems.length;
    completedItems.forEach((item) => {
      item.classList.add("exit");
      item.addEventListener(
        "animationend",
        () => {
          remaining -= 1;
          if (remaining === 0) {
            clearCompletedTodos();
          }
        },
        { once: true }
      );
    });
  } else {
    clearCompletedTodos();
  }
});

themeToggle.addEventListener("click", toggleTheme);

function applyStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored) {
    setTheme(stored);
  } else {
    const prefersDark = window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false;
    setTheme(prefersDark ? "dark" : "light");
  }
}

function toggleTheme() {
  const next = document.body.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
}

function setTheme(mode) {
  document.body.dataset.theme = mode;
  localStorage.setItem(THEME_KEY, mode);
}

function clearCompletedTodos() {
  todos = todos.filter((todo) => !todo.completed);
  persist();
  render();
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error("Failed to parse todos", error);
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function toggleTodo(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  persist();
  render();
}

function deleteTodo(id) {
  const item = list.querySelector(`[data-id='${id}']`);
  if (item && motionOK.matches) {
    item.classList.add("exit");
    item.addEventListener(
      "animationend",
      () => removeTodo(id),
      { once: true }
    );
  } else {
    removeTodo(id);
  }
}

function removeTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  persist();
  render();
}

function render(options = {}) {
  list.innerHTML = "";
  if (!todos.length) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty";
    emptyState.textContent = "Nothing here yet. Add a task!";
    list.appendChild(emptyState);
  } else {
    const fragment = document.createDocumentFragment();
    todos.forEach((todo) => {
      const item = document.createElement("li");
      item.className = `todo-item ${todo.completed ? "completed" : ""}`;
      item.dataset.id = todo.id;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = todo.completed;
      checkbox.dataset.action = "toggle";
      checkbox.dataset.id = todo.id;

      const label = document.createElement("label");
      label.textContent = todo.text;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.dataset.action = "delete";
      removeBtn.dataset.id = todo.id;
      removeBtn.setAttribute("aria-label", `Delete ${todo.text}`);
      removeBtn.textContent = "✕";

      item.append(checkbox, label, removeBtn);
      fragment.appendChild(item);
    });
    list.appendChild(fragment);
  }

  remainingCount.textContent = todos.filter((todo) => !todo.completed).length;
  if (options.animateId && motionOK.matches) {
    const target = list.querySelector(`[data-id='${options.animateId}']`);
    if (target) {
      target.classList.add("enter");
      target.addEventListener(
        "animationend",
        () => target.classList.remove("enter"),
        { once: true }
      );
    }
  }
}

