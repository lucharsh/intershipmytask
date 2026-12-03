"use strict";

const STORAGE_KEYS = {
  tasks: "daybook.tasks.v1",
  expenses: "daybook.expenses.v1"
};
const CATEGORIES = ["Food", "Travel", "Shopping", "Bills", "Other"];
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric"
});

const elements = {
  loginScreen: document.getElementById("login-screen"),
  appShell: document.getElementById("app-shell"),
  loginForm: document.getElementById("login-form"),
  loginMessage: document.getElementById("login-message"),
  appMessage: document.getElementById("app-message"),
  username: document.getElementById("username"),
  password: document.getElementById("password"),
  profileName: document.getElementById("profile-name"),
  userAvatar: document.getElementById("user-avatar"),
  welcomeCopy: document.getElementById("welcome-copy"),
  taskForm: document.getElementById("task-form"),
  taskTitle: document.getElementById("task-title"),
  taskDate: document.getElementById("task-date"),
  taskStatus: document.getElementById("task-status"),
  taskList: document.getElementById("task-list"),
  taskPreviewList: document.getElementById("task-preview-list"),
  taskListCount: document.getElementById("task-list-count"),
  navTaskCount: document.getElementById("nav-task-count"),
  expenseForm: document.getElementById("expense-form"),
  expenseTitle: document.getElementById("expense-title"),
  expenseAmount: document.getElementById("expense-amount"),
  expenseCategory: document.getElementById("expense-category"),
  expenseDate: document.getElementById("expense-date"),
  expenseTable: document.getElementById("expense-table"),
  expenseSearch: document.getElementById("expense-search"),
  categoryFilter: document.getElementById("category-filter"),
  expenseEmpty: document.getElementById("expense-empty"),
  expenseListCount: document.getElementById("expense-list-count"),
  filterSummary: document.getElementById("filter-summary")
};

let tasks = loadRecords(STORAGE_KEYS.tasks, isValidTask);
let expenses = loadRecords(STORAGE_KEYS.expenses, isValidExpense);
let currentUsername = "";
let messageTimer;

function loadRecords(key, isValidRecord) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return [];
    const records = JSON.parse(stored);
    if (!Array.isArray(records) || !records.every(isValidRecord)) {
      throw new Error("Saved data has an unexpected format.");
    }
    return records;
  } catch (error) {
    console.error("Could not load Daybook data:", error);
    window.addEventListener("DOMContentLoaded", () => {
      showAppMessage("Saved data could not be read. Your current session starts with an empty list.", true);
    }, { once: true });
    return [];
  }
}

function isValidTask(task) {
  return task && typeof task.id === "string" && typeof task.title === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(task.date) && ["Pending", "Completed"].includes(task.status);
}

function isValidExpense(expense) {
  return expense && typeof expense.id === "string" && typeof expense.title === "string" &&
    Number.isFinite(expense.amount) && expense.amount > 0 &&
    CATEGORIES.includes(expense.category) && /^\d{4}-\d{2}-\d{2}$/.test(expense.date);
}

function saveRecords(key, records) {
  try {
    localStorage.setItem(key, JSON.stringify(records));
    return true;
  } catch (error) {
    console.error("Could not save Daybook data:", error);
    showAppMessage("Your change is visible, but could not be saved in this browser.", true);
    return false;
  }
}

function showAppMessage(message, isError) {
  window.clearTimeout(messageTimer);
  elements.appMessage.textContent = message;
  elements.appMessage.classList.toggle("is-error", Boolean(isError));
  if (message) {
    messageTimer = window.setTimeout(() => {
      elements.appMessage.textContent = "";
      elements.appMessage.classList.remove("is-error");
    }, 4200);
  }
}

function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return dateFormatter.format(new Date(year, month - 1, day, 12));
}

function makeId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function showPage(pageName) {
  document.querySelectorAll(".page-section").forEach(section => {
    section.classList.toggle("is-hidden", section.id !== `page-${pageName}`);
  });
  document.querySelectorAll(".nav-link").forEach(button => {
    const isActive = button.dataset.page === pageName;
    button.classList.toggle("is-active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (pageName === "reports") renderReport();
}

elements.loginForm.addEventListener("submit", event => {
  event.preventDefault();
  const username = elements.username.value.trim();
  const password = elements.password.value;
  elements.loginMessage.textContent = "";

  if (!username) {
    elements.loginMessage.textContent = "Please enter your username.";
    elements.username.focus();
    return;
  }
  if (password.length < 6) {
    elements.loginMessage.textContent = "Your password must be at least 6 characters.";
    elements.password.focus();
    return;
  }

  currentUsername = username;
  elements.profileName.textContent = username;
  elements.userAvatar.textContent = Array.from(username)[0].toLocaleUpperCase();
  elements.welcomeCopy.textContent = `Welcome in, ${username}. A little progress is still progress.`;
  elements.loginScreen.classList.add("is-hidden");
  elements.appShell.classList.remove("is-hidden");
  elements.password.value = "";
  showPage("dashboard");
  renderAll();
});

document.getElementById("logout-button").addEventListener("click", () => {
  currentUsername = "";
  elements.appShell.classList.add("is-hidden");
  elements.loginScreen.classList.remove("is-hidden");
  elements.loginMessage.textContent = "";
  elements.username.value = "";
  elements.password.value = "";
  elements.username.focus();
});

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});
document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

elements.taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = elements.taskTitle.value.trim();
  const date = elements.taskDate.value;
  const status = elements.taskStatus.value;
  if (!title || !date) {
    showAppMessage("Enter a task title and due date before adding it.", true);
    return;
  }

  tasks.unshift({ id: makeId(), title, date, status });
  saveRecords(STORAGE_KEYS.tasks, tasks);
  elements.taskForm.reset();
  showAppMessage("Task added to your list.");
  renderAll();
});

elements.taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-task-action]");
  if (!button) return;
  const task = tasks.find(item => item.id === button.dataset.taskId);
  if (!task) return;

  if (button.dataset.taskAction === "toggle") {
    task.status = task.status === "Pending" ? "Completed" : "Pending";
    saveRecords(STORAGE_KEYS.tasks, tasks);
    showAppMessage(task.status === "Completed" ? "Task marked as completed." : "Task marked as pending.");
  } else if (button.dataset.taskAction === "delete") {
    tasks = tasks.filter(item => item.id !== task.id);
    saveRecords(STORAGE_KEYS.tasks, tasks);
    showAppMessage("Task deleted.");
  }
  renderAll();
});

elements.expenseForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = elements.expenseTitle.value.trim();
  const amount = Number(elements.expenseAmount.value);
  const category = elements.expenseCategory.value;
  const date = elements.expenseDate.value;
  if (!title || !date || !category || !Number.isFinite(amount) || amount <= 0) {
    showAppMessage("Enter an expense title, a positive amount, a category, and a date.", true);
    return;
  }

  expenses.unshift({ id: makeId(), title, amount, category, date });
  saveRecords(STORAGE_KEYS.expenses, expenses);
  elements.expenseForm.reset();
  showAppMessage("Expense added to your ledger.");
  renderAll();
});

elements.expenseTable.addEventListener("click", event => {
  const button = event.target.closest("button[data-expense-id]");
  if (!button) return;
  const expense = expenses.find(item => item.id === button.dataset.expenseId);
  if (!expense) return;
  expenses = expenses.filter(item => item.id !== expense.id);
  saveRecords(STORAGE_KEYS.expenses, expenses);
  showAppMessage("Expense deleted.");
  renderAll();
});

elements.expenseSearch.addEventListener("input", renderExpenses);
elements.categoryFilter.addEventListener("change", renderExpenses);
document.getElementById("generate-report").addEventListener("click", () => {
  renderReport();
  showAppMessage("Your spending report is up to date.");
});

function renderAll() {
  renderTasks();
  renderExpenses();
  renderDashboard();
  renderReport();
}

function renderTasks() {
  elements.taskList.replaceChildren();
  elements.taskListCount.textContent = String(tasks.length);
  const pendingCount = tasks.filter(task => task.status === "Pending").length;
  elements.navTaskCount.textContent = String(pendingCount);

  if (tasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-list";
    empty.textContent = "Your list is clear. Add a task to get started.";
    elements.taskList.append(empty);
  } else {
    tasks.forEach(task => {
      const row = document.createElement("div");
      row.className = "task-row";
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = `task-toggle${task.status === "Completed" ? " is-complete" : ""}`;
      toggle.dataset.taskAction = "toggle";
      toggle.dataset.taskId = task.id;
      toggle.setAttribute("aria-label", `${task.status === "Completed" ? "Mark pending" : "Mark completed"}: ${task.title}`);
      toggle.setAttribute("aria-pressed", String(task.status === "Completed"));
      toggle.textContent = task.status === "Completed" ? "✓" : "";

      const detail = document.createElement("div");
      detail.className = "task-detail";
      const title = document.createElement("strong");
      title.textContent = task.title;
      title.classList.toggle("is-complete", task.status === "Completed");
      const due = document.createElement("span");
      due.className = "task-due";
      due.textContent = `Due ${formatDate(task.date)}`;
      const status = document.createElement("span");
      status.className = `task-status${task.status === "Completed" ? " is-complete" : ""}`;
      status.textContent = task.status;
      detail.append(title, due, status);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-button";
      remove.dataset.taskAction = "delete";
      remove.dataset.taskId = task.id;
      remove.setAttribute("aria-label", `Delete task: ${task.title}`);
      remove.textContent = "×";
      row.append(toggle, detail, remove);
      elements.taskList.append(row);
    });
  }

  elements.taskPreviewList.replaceChildren();
  const upcoming = tasks.filter(task => task.status === "Pending").slice(0, 3);
  if (upcoming.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-inline";
    empty.textContent = tasks.length ? "Everything on your list is done. Nice work!" : "Your next small win starts with a task.";
    elements.taskPreviewList.append(empty);
  } else {
    upcoming.forEach(task => {
      const item = document.createElement("div");
      item.className = "preview-task";
      const check = document.createElement("span");
      check.className = "preview-check";
      check.setAttribute("aria-hidden", "true");
      const copy = document.createElement("div");
      copy.className = "preview-task-copy";
      const title = document.createElement("strong");
      title.textContent = task.title;
      const due = document.createElement("span");
      due.textContent = `Due ${formatDate(task.date)}`;
      copy.append(title, due);
      const badge = document.createElement("span");
      badge.className = "preview-status";
      badge.textContent = "Pending";
      item.append(check, copy, badge);
      elements.taskPreviewList.append(item);
    });
  }
}

function renderExpenses() {
  const searchTerm = elements.expenseSearch.value.trim().toLocaleLowerCase();
  const category = elements.categoryFilter.value;
  const filtered = expenses.filter(expense => {
    return expense.title.toLocaleLowerCase().includes(searchTerm) &&
      (!category || expense.category === category);
  });

  elements.expenseTable.replaceChildren();
  filtered.forEach(expense => {
    const row = document.createElement("tr");
    const title = document.createElement("td");
    title.textContent = expense.title;
    const categoryCell = document.createElement("td");
    const tag = document.createElement("span");
    tag.className = "category-tag";
    tag.textContent = expense.category;
    categoryCell.append(tag);
    const date = document.createElement("td");
    date.textContent = formatDate(expense.date);
    const amount = document.createElement("td");
    amount.className = "amount-cell";
    amount.textContent = formatCurrency(expense.amount);
    const action = document.createElement("td");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "row-action";
    remove.dataset.expenseId = expense.id;
    remove.setAttribute("aria-label", `Delete expense: ${expense.title}`);
    remove.textContent = "Delete";
    action.append(remove);
    row.append(title, categoryCell, date, amount, action);
    elements.expenseTable.append(row);
  });

  elements.expenseEmpty.classList.toggle("is-hidden", filtered.length > 0);
  elements.expenseListCount.textContent = String(filtered.length);
  elements.filterSummary.textContent = searchTerm || category
    ? `Showing ${filtered.length} of ${expenses.length} records`
    : `${expenses.length} ${expenses.length === 1 ? "record" : "records"}`;
}

function renderDashboard() {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthly = expenses
    .filter(expense => expense.date.startsWith(monthPrefix))
    .reduce((sum, expense) => sum + expense.amount, 0);
  const pending = tasks.filter(task => task.status === "Pending").length;
  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long" }).format(now).toUpperCase();

  document.getElementById("total-expenses").textContent = formatCurrency(total);
  document.getElementById("monthly-expenses").textContent = formatCurrency(monthly);
  document.getElementById("pending-tasks").textContent = String(pending);
  document.getElementById("total-records").textContent = String(expenses.length);
  document.getElementById("month-label").textContent = monthLabel;
  document.getElementById("dashboard-spending").textContent = formatCurrency(total);
  document.getElementById("spending-meter-fill").style.width = total === 0 ? "0%" : `${Math.max(8, Math.min(100, (monthly / total) * 100))}%`;
  document.getElementById("dashboard-spending-note").textContent = expenses.length
    ? `${expenses.length} ${expenses.length === 1 ? "expense" : "expenses"} in your ledger`
    : "Add an expense to start your overview.";
}

function renderReport() {
  const totalsByCategory = new Map(CATEGORIES.map(category => [category, 0]));
  expenses.forEach(expense => {
    totalsByCategory.set(expense.category, totalsByCategory.get(expense.category) + expense.amount);
  });
  const sortedCategories = [...totalsByCategory.entries()].sort((first, second) => second[1] - first[1]);
  const highestAmount = sortedCategories[0] ? sortedCategories[0][1] : 0;
  const highestCategories = highestAmount > 0
    ? sortedCategories.filter(([, amount]) => amount === highestAmount).map(([category]) => category)
    : [];
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  document.getElementById("report-total").textContent = formatCurrency(total);
  document.getElementById("report-records").textContent = String(expenses.length);
  document.getElementById("report-highest").textContent = highestCategories.length
    ? highestCategories.join(" / ")
    : "—";
  document.getElementById("report-updated").textContent = `Updated ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date())}`;

  const breakdown = document.getElementById("category-breakdown");
  breakdown.replaceChildren();
  if (expenses.length === 0) {
    const empty = document.createElement("p");
    empty.className = "report-empty";
    empty.textContent = "No expense data yet. Add an expense to see your breakdown.";
    breakdown.append(empty);
    return;
  }

  sortedCategories.forEach(([category, amount]) => {
    if (amount === 0) return;
    const row = document.createElement("div");
    row.className = "category-row";
    const name = document.createElement("span");
    name.className = "category-name";
    name.textContent = category;
    const track = document.createElement("div");
    track.className = "category-track";
    track.setAttribute("role", "img");
    track.setAttribute("aria-label", `${category}: ${formatCurrency(amount)}`);
    const fill = document.createElement("span");
    fill.style.width = `${Math.max(4, (amount / highestAmount) * 100)}%`;
    track.append(fill);
    const value = document.createElement("span");
    value.className = "category-amount";
    value.textContent = formatCurrency(amount);
    row.append(name, track, value);
    breakdown.append(row);
  });
}

const today = new Date();
const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
document.getElementById("today-label").textContent = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
}).format(today);
document.getElementById("task-date").value = todayISO;
document.getElementById("expense-date").value = todayISO;
document.getElementById("month-label").textContent = new Intl.DateTimeFormat("en-IN", { month: "long" }).format(today).toUpperCase();
renderAll();
