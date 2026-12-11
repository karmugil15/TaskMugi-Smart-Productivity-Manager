
// =====================================
// TASKNOVA - PRODUCTIVITY MANAGER
// =====================================

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categoryInput = document.getElementById("categoryInput");
const priorityInput = document.getElementById("priorityInput");
const dueDateInput = document.getElementById("dueDateInput");
const editId = document.getElementById("editId");
const submitBtn = document.getElementById("submitBtn");

const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");

// =====================================
// LOCAL STORAGE
// =====================================

let tasks = [];

try {
    tasks = JSON.parse(
        localStorage.getItem("taskNovaTasks")
    ) || [];

    if (!Array.isArray(tasks)) tasks = [];
} catch {
    tasks = [];
}

let currentFilter = "all";

function saveTasks() {
    localStorage.setItem(
        "taskNovaTasks",
        JSON.stringify(tasks)
    );
}

// =====================================
// HELPER FUNCTIONS
// =====================================

function getToday() {
    const d = new Date();

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function generateId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString();
}

// =====================================
// ADD AND EDIT TASK
// =====================================

taskForm.addEventListener("submit", function(e) {

    e.preventDefault();

    const title = taskInput.value.trim();

    if (!title) {
        alert("Please enter a task!");
        return;
    }

    if (editId.value) {

        const task = tasks.find(
            t => t.id === editId.value
        );

        if (task) {
            task.title = title;
            task.category = categoryInput.value;
            task.priority = priorityInput.value;
            task.dueDate = dueDateInput.value;
        }

        editId.value = "";
        submitBtn.textContent = "+ Add Task";

    } else {

        const newTask = {
            id: generateId(),
            title,
            category: categoryInput.value,
            priority: priorityInput.value,
            dueDate: dueDateInput.value,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        tasks.unshift(newTask);
    }

    saveTasks();
    taskForm.reset();
    renderTasks();
});

// =====================================
// DISPLAY TASKS
// =====================================

function renderTasks() {

    taskList.innerHTML = "";

    const today = getToday();

    let filteredTasks = tasks.filter(task => {

        if (currentFilter === "pending" && task.completed) {
            return false;
        }

        if (currentFilter === "completed" && !task.completed) {
            return false;
        }

        return task.title.toLowerCase().includes(
            searchInput.value.toLowerCase()
        );
    });

    // Sorting
    if (sortSelect.value === "newest") {
        filteredTasks.sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );
    }

    if (sortSelect.value === "oldest") {
        filteredTasks.sort((a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );
    }

    if (sortSelect.value === "priority") {
        const order = { High: 1, Medium: 2, Low: 3 };

        filteredTasks.sort((a, b) =>
            order[a.priority] - order[b.priority]
        );
    }

    if (sortSelect.value === "deadline") {
        filteredTasks.sort((a, b) =>
            (a.dueDate || "9999-12-31").localeCompare(
                b.dueDate || "9999-12-31"
            )
        );
    }

    emptyState.style.display =
        filteredTasks.length ? "none" : "block";

    filteredTasks.forEach(task => {

        const card = document.createElement("div");
        card.className = "task-card";

        const overdue =
            task.dueDate &&
            task.dueDate < today &&
            !task.completed;

        card.innerHTML = `
            <input
                type="checkbox"
                class="task-check"
                data-action="toggle"
                data-id="${escapeHTML(task.id)}"
                ${task.completed ? "checked" : ""}
                aria-label="Complete task"
            >

            <div class="task-details ${task.completed ? "completed" : ""}">

                <h3>${escapeHTML(task.title)}</h3>

                <div class="task-meta">

                    <span class="tag">
                        ${escapeHTML(task.category)}
                    </span>

                    <span class="tag priority-${task.priority.toLowerCase()}">
                        ${escapeHTML(task.priority)}
                    </span>

                    <span class="tag ${overdue ? "overdue" : ""}">
                        ${overdue ? "⚠ Overdue: " : ""}
                        ${task.dueDate
                            ? escapeHTML(task.dueDate)
                            : "No deadline"}
                    </span>

                </div>
            </div>

            <div class="task-actions">

                <button class="action-btn"
                    data-action="edit"
                    data-id="${escapeHTML(task.id)}">
                    ✎ Edit
                </button>

                <button class="action-btn"
                    data-action="delete"
                    data-id="${escapeHTML(task.id)}">
                    🗑 Delete
                </button>

            </div>
        `;

        taskList.appendChild(card);
    });

    updateStatistics();
}

// =====================================
// EDIT AND DELETE
// =====================================

taskList.addEventListener("click", function(e) {

    const button = e.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;

    if (button.dataset.action === "edit") {
        editTask(id);
    }

    if (button.dataset.action === "delete") {
        deleteTask(id);
    }
});

function editTask(id) {

    const task = tasks.find(t => t.id === id);

    if (!task) return;

    taskInput.value = task.title;
    categoryInput.value = task.category;
    priorityInput.value = task.priority;
    dueDateInput.value = task.dueDate || "";

    editId.value = id;
    submitBtn.textContent = "Update Task";

    taskInput.focus();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function deleteTask(id) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    tasks = tasks.filter(t => t.id !== id);

    saveTasks();
    renderTasks();
}

// =====================================
// COMPLETE TASK
// =====================================

taskList.addEventListener("change", function(e) {

    if (!e.target.matches('input[data-action="toggle"]')) {
        return;
    }

    const task = tasks.find(
        t => t.id === e.target.dataset.id
    );

    if (!task) return;

    task.completed = e.target.checked;

    task.completedAt = task.completed
        ? new Date().toISOString()
        : null;

    saveTasks();
    renderTasks();
});

// =====================================
// FILTER TASKS
// =====================================

function setFilter(filter) {

    currentFilter = filter;

    document.querySelectorAll("[data-filter]")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.filter === filter
            );

        });

    renderTasks();
}

document.querySelectorAll("[data-filter]")
    .forEach(button => {

        button.addEventListener("click", () => {
            setFilter(button.dataset.filter);
        });

    });

// =====================================
// SEARCH AND SORT
// =====================================

searchInput.addEventListener("input", renderTasks);

sortSelect.addEventListener("change", renderTasks);

// =====================================
// STATISTICS
// =====================================

function updateStatistics() {

    const total = tasks.length;

    const completed = tasks.filter(
        t => t.completed
    ).length;

    const pending = total - completed;

    const today = getToday();

    const overdue = tasks.filter(t =>
        !t.completed &&
        t.dueDate &&
        t.dueDate < today
    ).length;

    const score = total
        ? Math.round(completed / total * 100)
        : 0;

    document.getElementById("totalCount").textContent = total;

    document.getElementById("pendingCount").textContent = pending;

    document.getElementById("completedCount").textContent = completed;

    document.getElementById("overdueCount").textContent = overdue;

    document.getElementById("progressPercent").textContent =
        score + "%";

    document.getElementById("progressBar").style.width =
        score + "%";

    updateStreak();
}

// =====================================
// DAILY STREAK
// =====================================

function updateStreak() {

    const dates = new Set(
        tasks
            .filter(t => t.completed && t.completedAt)
            .map(t => t.completedAt.slice(0, 10))
    );

    let date = new Date(getToday() + "T12:00:00");

    if (!dates.has(getToday())) {
        date.setDate(date.getDate() - 1);
    }

    let streak = 0;

    while (true) {

        const key = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        if (!dates.has(key)) break;

        streak++;
        date.setDate(date.getDate() - 1);
    }

    document.getElementById("streakCount").textContent = streak;
}

// =====================================
// DARK / LIGHT MODE
// =====================================

const themeBtn = document.getElementById("themeBtn");

function applyTheme(theme) {

    document.body.classList.toggle(
        "dark",
        theme === "dark"
    );

    themeBtn.textContent = theme === "dark"
        ? "☀ Light Mode"
        : "☾ Dark Mode";

    localStorage.setItem("taskNovaTheme", theme);
}

themeBtn.addEventListener("click", function() {

    const theme = document.body.classList.contains("dark")
        ? "light"
        : "dark";

    applyTheme(theme);
});

applyTheme(
    localStorage.getItem("taskNovaTheme") || "light"
);

// =====================================
// GREETING AND DATE
// =====================================

const now = new Date();

let greeting = "Good Evening!";

if (now.getHours() < 12) {
    greeting = "Good Morning!";
} else if (now.getHours() < 17) {
    greeting = "Good Afternoon!";
}

document.getElementById("greeting").textContent = greeting;

document.getElementById("todayDate").textContent =
    now.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// =====================================
// MOTIVATIONAL QUOTES
// =====================================

const quotes = [
    "Small steps lead to big achievements.",
    "Dream big. Start small. Act now.",
    "Consistency is the key to success.",
    "Focus on progress, not perfection.",
    "Every completed task is a small victory."
];

const index = Math.floor(
    Date.now() / 86400000
) % quotes.length;

document.getElementById("quote").textContent =
    quotes[index];

// =====================================
// INITIALIZE APPLICATION
// =====================================

renderTasks();
