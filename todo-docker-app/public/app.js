const todoForm = document.getElementById('todo-form');
const todoTitleInput = document.getElementById('todo-title');
const todoDescInput = document.getElementById('todo-description');
const todoTitleError = document.getElementById('todo-title-error');
const addTodoBtn = document.getElementById('add-todo-btn');

const todoListEl = document.getElementById('todo-list');
const emptyStateEl = document.getElementById('empty-state');
const taskSummaryEl = document.getElementById('task-summary');
const announcerEl = document.getElementById('status-announcer');
const errorBannerEl = document.getElementById('error-banner');
const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));

const editDialog = document.getElementById('edit-dialog');
const editForm = document.getElementById('edit-form');
const editTitleInput = document.getElementById('edit-title');
const editDescInput = document.getElementById('edit-description');
const editTitleError = document.getElementById('edit-title-error');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const saveEditBtn = document.getElementById('save-edit-btn');

let todos = [];
let activeFilter = 'all';
let editingTodoId = null;
let lastEditTrigger = null;

function announce(message) {
  announcerEl.textContent = '';
  requestAnimationFrame(() => {
    announcerEl.textContent = message;
  });
}

function showBannerError(message) {
  if (!message) {
    errorBannerEl.hidden = true;
    errorBannerEl.textContent = '';
    return;
  }
  errorBannerEl.textContent = message;
  errorBannerEl.hidden = false;
}

function setFieldError(input, errorEl, message) {
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.hidden = false;
  } else {
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
}

function validateTitleInput(input, errorEl) {
  const value = input.value.trim();
  if (!value) {
    setFieldError(input, errorEl, 'Please enter a task title.');
    return false;
  }
  setFieldError(input, errorEl, '');
  return true;
}

todoTitleInput.addEventListener('blur', () => {
  if (todoTitleInput.dataset.touched === 'true') {
    validateTitleInput(todoTitleInput, todoTitleError);
  }
});

todoTitleInput.addEventListener('input', () => {
  todoTitleInput.dataset.touched = 'true';
  if (todoTitleInput.value.trim()) {
    setFieldError(todoTitleInput, todoTitleError, '');
  }
});

editTitleInput.addEventListener('input', () => {
  if (editTitleInput.value.trim()) {
    setFieldError(editTitleInput, editTitleError, '');
  }
});

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

function getFilteredTodos() {
  if (activeFilter === 'active') return todos.filter((t) => !t.completed);
  if (activeFilter === 'completed') return todos.filter((t) => t.completed);
  return todos;
}

function renderSummary() {
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  const active = total - completed;
  taskSummaryEl.textContent = `${total} total (${active} active, ${completed} completed)`;
}

function createTodoElement(todo) {
  const li = document.createElement('li');
  li.className = `todo-item${todo.completed ? ' is-completed' : ''}`;

  const mainDiv = document.createElement('div');
  mainDiv.className = 'todo-main';

  const checkboxId = `todo-check-${todo.id}`;
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.id = checkboxId;
  checkbox.className = 'todo-checkbox';
  checkbox.checked = Boolean(todo.completed);
  checkbox.addEventListener('change', () => toggleTodo(todo.id, checkbox.checked));

  const textDiv = document.createElement('div');
  textDiv.className = 'todo-text';

  const label = document.createElement('label');
  label.htmlFor = checkboxId;
  label.className = 'todo-title';
  label.textContent = todo.title;
  textDiv.appendChild(label);

  if (todo.description) {
    const desc = document.createElement('p');
    desc.className = 'todo-desc';
    desc.textContent = todo.description;
    textDiv.appendChild(desc);
  }

  const meta = document.createElement('p');
  meta.className = 'todo-meta';
  const statusText = todo.completed ? 'Completed' : 'Active';
  const updatedDate = new Date(todo.updatedAt || todo.createdAt).toLocaleString();
  meta.textContent = `${statusText} • Updated ${updatedDate}`;
  textDiv.appendChild(meta);

  mainDiv.append(checkbox, textDiv);

  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'todo-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-secondary';
  editBtn.textContent = 'Edit';
  editBtn.setAttribute('aria-label', `Edit ${todo.title}`);
  editBtn.addEventListener('click', () => openEditDialog(todo, editBtn));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger';
  deleteBtn.textContent = 'Delete';
  deleteBtn.setAttribute('aria-label', `Delete ${todo.title}`);
  deleteBtn.addEventListener('click', () => deleteTodo(todo));

  actionsDiv.append(editBtn, deleteBtn);
  li.append(mainDiv, actionsDiv);
  return li;
}

function renderTodos() {
  renderSummary();
  const visibleTodos = getFilteredTodos();
  todoListEl.replaceChildren(...visibleTodos.map(createTodoElement));
  emptyStateEl.hidden = visibleTodos.length > 0;
}

async function loadTodos() {
  try {
    showBannerError('');
    const data = await apiRequest('/api/todos');
    todos = data.todos || [];
    renderTodos();
  } catch (err) {
    showBannerError(`Could not load tasks: ${err.message}`);
    taskSummaryEl.textContent = 'Unable to load tasks.';
  }
}

todoForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  todoTitleInput.dataset.touched = 'true';

  if (!validateTitleInput(todoTitleInput, todoTitleError)) {
    todoTitleInput.focus();
    return;
  }

  addTodoBtn.disabled = true;
  showBannerError('');
  try {
    const data = await apiRequest('/api/todos', {
      method: 'POST',
      body: JSON.stringify({
        title: todoTitleInput.value.trim(),
        description: todoDescInput.value.trim(),
      }),
    });
    todos.unshift(data.todo);
    todoForm.reset();
    delete todoTitleInput.dataset.touched;
    setFieldError(todoTitleInput, todoTitleError, '');
    renderTodos();
    announce(`Added task: ${data.todo.title}`);
    todoTitleInput.focus();
  } catch (err) {
    showBannerError(`Could not add task: ${err.message}`);
  } finally {
    addTodoBtn.disabled = false;
  }
});

async function toggleTodo(id, completed) {
  showBannerError('');
  try {
    const data = await apiRequest(`/api/todos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    });
    todos = todos.map((t) => (t.id === id ? data.todo : t));
    renderTodos();
    announce(
      `Marked "${data.todo.title}" as ${data.todo.completed ? 'completed' : 'active'}.`
    );
  } catch (err) {
    showBannerError(`Could not update task: ${err.message}`);
    renderTodos();
  }
}

function openEditDialog(todo, triggerBtn) {
  editingTodoId = todo.id;
  lastEditTrigger = triggerBtn;
  editTitleInput.value = todo.title;
  editDescInput.value = todo.description || '';
  setFieldError(editTitleInput, editTitleError, '');
  editDialog.showModal();
  editTitleInput.focus();
}

function closeEditDialog() {
  editDialog.close();
  editingTodoId = null;
  if (lastEditTrigger && document.contains(lastEditTrigger)) {
    lastEditTrigger.focus();
  }
  lastEditTrigger = null;
}

cancelEditBtn.addEventListener('click', closeEditDialog);
editDialog.addEventListener('cancel', () => {
  editingTodoId = null;
});

editForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!editingTodoId) return;

  if (!validateTitleInput(editTitleInput, editTitleError)) {
    editTitleInput.focus();
    return;
  }

  saveEditBtn.disabled = true;
  showBannerError('');
  try {
    const data = await apiRequest(`/api/todos/${encodeURIComponent(editingTodoId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: editTitleInput.value.trim(),
        description: editDescInput.value.trim(),
      }),
    });
    todos = todos.map((t) => (t.id === editingTodoId ? data.todo : t));
    renderTodos();
    announce(`Updated task: ${data.todo.title}`);
    closeEditDialog();
  } catch (err) {
    showBannerError(`Could not save changes: ${err.message}`);
  } finally {
    saveEditBtn.disabled = false;
  }
});

async function deleteTodo(todo) {
  showBannerError('');
  try {
    await apiRequest(`/api/todos/${encodeURIComponent(todo.id)}`, {
      method: 'DELETE',
    });
    todos = todos.filter((t) => t.id !== todo.id);
    renderTodos();
    announce(`Deleted task: ${todo.title}`);
  } catch (err) {
    showBannerError(`Could not delete task: ${err.message}`);
  }
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn === button));
    });
    renderTodos();
  });
});

loadTodos();
