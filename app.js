// Phase 1 (Cody): dashboard page. Shows the saved tasks with a due date element
// and the pending-task style.
//
// NOTE FOR TEAM: createTaskCard() below is a bare-bones placeholder so Cody's
// parts can be seen working. Franklin's task "frame" and Zevyn's task list will
// replace it. Keep these three things when merging:
//   1. $card.append(createDueDateElement(task))   -> the due date element
//   2. the 'task-pending' class when !task.completed -> the pending style
//   3. loadTasks() / saveTasks() from js/storage.js -> tasks survive a refresh

let tasks = [];
// phase 2 addtion for the editable task 
let editingTaskId = null;
// Filter dropdown: 'category' (one line per category) or 'status' (In Progress / Scheduled / Completed)
let currentFilter = 'category';
// Phase 2: id of the task waiting for the delete pop-up's Yes / No answer
let pendingDeleteId = null;

// Text and badge color for how close the due date is
function getDueText(daysLeft) {
  if (daysLeft === null) {
    return 'No valid due date';
  } else if (daysLeft > 1) {
    return daysLeft + ' days left';
  } else if (daysLeft === 1) {
    return 'Due tomorrow';
  } else if (daysLeft === 0) {
    return 'Due today!';
  } else if (daysLeft === -1) {
    return '1 day overdue';
  }
  return Math.abs(daysLeft) + ' days overdue';
}

function getDueBadgeClass(daysLeft) {
  if (daysLeft === null) {
    return 'text-bg-secondary';
  } else if (daysLeft < 0) {
    return 'text-bg-danger';
  } else if (daysLeft <= 2) {
    return 'text-bg-warning';
  }
  return 'text-bg-success';
}

// Phase 1: the due date element every task card shows
function createDueDateElement(task) {
  const due = parseDueDate(task.dueDate);
  const dueText = due === null ? 'Not set' : due.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const $due = $('<p>').addClass('task-due card-text').append($('<b>').text('Due:'), ' ' + dueText);

  // Completed tasks don't need an urgency badge
  if (!task.completed) {
    const daysLeft = daysUntilDue(task.dueDate);
    $due.append(
      $('<span>').addClass('badge due-badge ' + getDueBadgeClass(daysLeft)).text(getDueText(daysLeft))
    );
  }

  return $due;
}

// Placeholder card (see note at top of file)
function createTaskCard(task) {
  const $card = $('<div>').addClass('card h-100 shadow-sm hover-lift task-card');

  // Phase 1: pending tasks get their own style
  if (!task.completed) {
    $card.addClass('task-pending');
  }

  // Scheduled = not in progress (no red). In progress = red underline style.
  // Completed (task.done, set by the Complete button) = green label.
  // A done task also has completed = true, so the due badge / pending style / stats still work.
  const inProgress = !task.completed;
  const status = task.done ? 'Completed' : (inProgress ? 'In Progress' : 'Scheduled');
  const statusClass = task.done ? 'text-bg-success' : (inProgress ? 'pending-badge' : 'text-bg-primary');

  const $toggle = $('<button>')
    .attr('type', 'button')
    .addClass('btn btn-sm status-toggle ' + (inProgress ? 'btn-outline-secondary' : 'btn-outline-success'))
    .attr('data-task-id', task.id)
    .text(inProgress ? 'Schedule' : 'Begin Progress');
    // Phase 2: added button that allows for editbale 
  const $edit = $('<button>')
    .attr('type', 'button')
    .addClass('btn btn-sm btn-outline-primary edit-task')
    .attr('data-task-id', task.id)
    .text('Edit');

  // Phase 2: Complete button (takes the old Delete spot in the top row)
  const $complete = $('<button>')
    .attr('type', 'button')
    .addClass('btn btn-sm btn-success complete-task')
    .attr('data-task-id', task.id)
    .text('Complete');

  // Phase 2 (Cody): delete button (now at the bottom right of the card)
  const $delete = $('<button>')
    .attr('type', 'button')
    .addClass('btn btn-sm btn-outline-danger delete-task')
    .attr('data-task-id', task.id)
    .text('Delete');

  $card.append(
    $('<div>').addClass('card-body d-flex flex-column').append(
      $('<div>').addClass('d-flex justify-content-between align-items-start mb-2').append(
        $('<span>').addClass('badge ' + statusClass).text(status),
        // the Complete button only shows while the task is In Progress
        $('<div>').addClass('d-flex gap-2').append($edit, $toggle, inProgress ? $complete : null)
      ),
      $('<h4>').addClass('card-title h5').text(task.title),
      $('<p>').addClass('card-text task-description').text(task.description),
      createDueDateElement(task),
      $('<p>').addClass('card-text small text-muted mb-0').text((task.priority === 'None' ? 'No' : task.priority) + ' priority \u00B7 ' + task.category),
      $('<div>').addClass('d-flex justify-content-end mt-auto pt-3').append($delete)
    )
  );

  return $('<div>').addClass('task-col').append($card);
}

// Phase 2 (Cody): sorting. Array.prototype.sort is a stable O(n log n) sort
// (TimSort in modern browsers), which suits this: a task list is small, and
// stability means tasks that tie keep their existing order. It sorts a COPY so
// the saved tasks array is never reordered.
const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2, None: 3 };

function compareByDueDate(a, b) {
  const dateA = parseDueDate(a.dueDate);
  const dateB = parseDueDate(b.dueDate);

  // Tasks without a valid due date go last
  if (dateA === null && dateB === null) { return 0; }
  if (dateA === null) { return 1; }
  if (dateB === null) { return -1; }
  return dateA - dateB;
}

function compareByPriority(a, b) {
  const rankA = PRIORITY_RANK[a.priority] === undefined ? 3 : PRIORITY_RANK[a.priority];
  const rankB = PRIORITY_RANK[b.priority] === undefined ? 3 : PRIORITY_RANK[b.priority];
  return rankA - rankB;
}

// Sort a list of tasks by the chosen option ('date' or 'priority')
function sortTasks(taskList, mode) {
  const sorted = taskList.slice();

  if (mode === 'date') {
    sorted.sort(function (a, b) { return compareByDueDate(a, b) || compareByPriority(a, b); });
  } else if (mode === 'priority') {
    sorted.sort(function (a, b) { return compareByPriority(a, b) || compareByDueDate(a, b); });
  }

  return sorted;
}

// Phase 2 (Cody): search. Every word typed must appear in the title,
// description or category (not case sensitive).
function matchesSearch(task, searchText) {
  const words = searchText.toLowerCase().split(/\s+/).filter(Boolean);
  const text = (task.title + ' ' + task.description + ' ' + task.category).toLowerCase();

  return words.every(function (word) { return text.indexOf(word) !== -1; });
}

// Loop over the tasks array and build the cards with jQuery (same pattern as HW9 projects)
function renderTasks() {
  const $taskList = $('#task-list').empty();

  if (tasks.length === 0) {
    $taskList.append($('<div>').addClass('col-12').append(
      $('<div>').addClass('alert alert-success mb-0').text('No tasks yet. Add one to get started!')
    ));
    return;
  }

  // Phase 2 (Cody): apply the search, then show a message if nothing matches
  const searchText = $('#task-search').val().trim();
  const visibleTasks = tasks.filter(function (task) { return matchesSearch(task, searchText); });

  if (visibleTasks.length === 0) {
    $taskList.append($('<div>').addClass('col-12').append(
      $('<div>').addClass('alert alert-warning mb-0 no-results').text('No tasks match "' + searchText + '".')
    ));
    return;
  }

  // Split the visible tasks into lines depending on the filter dropdown
  const taskGroups = getTaskGroups(visibleTasks);

  taskGroups.forEach(function (group) {
    if (group.tasks.length === 0) {
      return;
    }
    // One line per group: a title, then the cards in a horizontal scrolling row.
    // Phase 2 (Cody): the sort dropdown orders the cards in every line, left to right
    const sortedTasks = sortTasks(group.tasks, $('#task-sort').val());
    const $row = $('<div>').addClass('task-row');

    // for each card in the group render the card
    for (let i = 0; i < sortedTasks.length; i++) {
      $row.append(createTaskCard(sortedTasks[i]));
    }

    $taskList.append(
      $('<div>').addClass('task-line mb-4').append(
        $('<h4>').addClass('task-line-title h5 mb-2').text(group.title + ' (' + group.tasks.length + ')'),
        $row
      )
    );
  });
}

// Group the tasks for the filter dropdown: by category (default) or by status
function getTaskGroups(taskList) {
  if (currentFilter === 'status') {
    return [
      { title: 'In Progress', tasks: taskList.filter(function (task) { return !task.completed; }) },
      { title: 'Scheduled', tasks: taskList.filter(function (task) { return task.completed && !task.done; }) },
      { title: 'Completed', tasks: taskList.filter(function (task) { return task.done; }) }
    ];
  }

  // One line per category, in the order the categories first appear
  const groups = [];
  const byName = {};
  for (let i = 0; i < taskList.length; i++) {
    const name = (taskList[i].category || '').trim() || 'General';
    const key = name.toLowerCase();
    if (!byName[key]) {
      byName[key] = { title: name, tasks: [] };
      groups.push(byName[key]);
    }
    byName[key].tasks.push(taskList[i]);
  }
  return groups;
}

// Sample tasks so the page isn't empty the very first time it is opened.
// TEMPORARY: delete this once Zevyn's create-task form is merged.
function getSampleTasks() {
  function dateFromToday(offsetDays) {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }

  return [
    { id: 1, title: 'Finish CS 212 project report', description: 'Fill in the Phase 1 report and attach screenshots.', dueDate: dateFromToday(-2), priority: 'High', category: 'School', completed: false },
    { id: 2, title: 'Study for midterm', description: 'Review JavaScript arrays, objects and the DOM.', dueDate: dateFromToday(1), priority: 'High', category: 'School', completed: false },
    { id: 3, title: 'Buy groceries', description: 'Milk, eggs, bread and fruit.', dueDate: dateFromToday(7), priority: 'Low', category: 'Personal', completed: false },
    { id: 4, title: 'Submit project proposal', description: 'Proposal was uploaded to Canvas.', dueDate: dateFromToday(-10), priority: 'Medium', category: 'School', completed: true }
  ];
}

// Top-right button on each card: switch between In Progress and Scheduled
// (on a Completed task it moves the task back to In Progress)
function setupStatusToggle() {
  $('#task-list').on('click', '.status-toggle', function () {
    const id = String($(this).attr('data-task-id'));

    for (let i = 0; i < tasks.length; i++) {
      if (String(tasks[i].id) === id) {
        if (tasks[i].done) {
          tasks[i].done = false;
          tasks[i].completed = false;
        } else {
          tasks[i].completed = !tasks[i].completed;
        }
        break;
      }
    }

    saveTasks(tasks);
    renderTasks();
  });
}

// Create New Task pop-up: validate, save, redraw
// Phase 2: modifcations made to add functionailty to the edit existing tasks
function setupTaskForm() {
  const modalEl = document.getElementById('taskModal');
  const form = document.getElementById('task-form');
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
  const modalTitle = document.getElementById('taskModalLabel');
  const submitButton = form.querySelector('button[type="submit"]');

  // Start with a clean form each time the pop-up opens
  // Phase 2: small chnge to make nwe task when the user wants a NEW task 
  modalEl.addEventListener('show.bs.modal', function () {
    if (editingTaskId === null) {
      form.reset();
      form.classList.remove('was-validated');
      modalTitle.textContent = 'Create New Task';
      submitButton.textContent = 'Add Task';
    }
  });
  modalEl.addEventListener('shown.bs.modal', function () {
    document.getElementById('task-title').focus();
  });
  
  // reset the modal so that it's usable after the screen is closed 
  modalEl.addEventListener('hidden.bs.modal', function () {
    editingTaskId = null;
    form.reset();
    form.classList.remove('was-validated');
    modalTitle.textContent = 'Create New Task';
    submitButton.textContent = 'Add Task';
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const title = document.getElementById('task-title').value.trim();
    document.getElementById('task-title').value = title;

    if (!form.checkValidity() || title === '') {
      form.classList.add('was-validated');
      return;
    }

    const taskData = {
      title: title,
      description: document.getElementById('task-description').value.trim(),
      dueDate: document.getElementById('task-due').value,
      priority: document.getElementById('task-priority').value,
      category: document.getElementById('task-category').value.trim() || 'General',
    };

    if (editingTaskId === null) {
      // new tasks start out as Scheduled (completed: true = not In Progress)
      tasks.push(Object.assign({
        id: Date.now(),
        completed: true
      }, taskData));
    } else {
      const task = tasks.find(function (item) {
        return String(item.id) === editingTaskId;
      });

      if (!task) {
        return;
      }

      Object.assign(task, taskData);
    }

    saveTasks(tasks);
    renderTasks();
    modal.hide();
  });
}
// Phase 2: the fun function that actuvlly allows the user to edit the values 
// in the modal and the update the storage that's related to the tasks ID 

function setupTaskEditing() {
  $('#task-list').on('click', '.edit-task', function () {
    const id = String($(this).attr('data-task-id'));
    const task = tasks.find(function (item) {
      return String(item.id) === id;
    });

    if (task == false) {
      return;
    }

    editingTaskId = id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-description').value = task.description;
    document.getElementById('task-priority').value = task.priority;
    // Category is a dropdown now; if an older task has a category that isn't one
    // of the four options, add it temporarily so editing doesn't wipe it out.
    const categorySelect = document.getElementById('task-category');
    $(categorySelect).find('option[data-legacy]').remove();
    if (!Array.prototype.some.call(categorySelect.options, function (o) { return o.value === task.category; })) {
      $('<option>').attr('data-legacy', 'true').val(task.category).text(task.category).appendTo(categorySelect);
    }
    categorySelect.value = task.category;
    document.getElementById('task-due').value = task.dueDate;
    document.getElementById('task-form').classList.remove('was-validated');
    document.getElementById('taskModalLabel').textContent = 'Edit Task';
    document.querySelector('#task-form button[type="submit"]').textContent = 'Save Changes';

    bootstrap.Modal.getOrCreateInstance(document.getElementById('taskModal')).show();
  });
}

// Phase 2: Complete button. Marks the task Completed (green label at the top left)
function setupTaskComplete() {
  $('#task-list').on('click', '.complete-task', function () {
    const id = String($(this).attr('data-task-id'));

    for (let i = 0; i < tasks.length; i++) {
      if (String(tasks[i].id) === id) {
        tasks[i].done = true;
        tasks[i].completed = true;
        break;
      }
    }

    saveTasks(tasks);
    renderTasks();
  });
}

// Phase 2 (Cody): delete a task. A Yes / No pop-up asks first, then save and redraw
function setupTaskDelete() {
  const deleteModalEl = document.getElementById('deleteModal');
  const deleteModal = bootstrap.Modal.getOrCreateInstance(deleteModalEl);

  $('#task-list').on('click', '.delete-task', function () {
    pendingDeleteId = String($(this).attr('data-task-id'));
    deleteModal.show();
  });

  // Yes: delete the task
  $('#confirm-delete-btn').on('click', function () {
    if (pendingDeleteId !== null) {
      const id = pendingDeleteId;
      tasks = tasks.filter(function (task) { return String(task.id) !== id; });
      saveTasks(tasks);
      renderTasks();
    }
    deleteModal.hide();
  });

  // No (or closing the pop-up): forget which task was picked
  deleteModalEl.addEventListener('hidden.bs.modal', function () {
    pendingDeleteId = null;
  });
}

// Phase 2 (Cody): redraw the list when the sort option or search text changes
function setupSortAndSearch() {
  $('#task-sort').on('change', renderTasks);
  $('#task-search').on('input', renderTasks);
}

// Redraw the list when the filter dropdown (by category / by status) changes
function setupFilter() {
  $('#task-filter').on('change', function () {
    currentFilter = $(this).val();
    renderTasks();
  });
}

$(document).ready(function () {
  // Phase 1: load saved tasks when the app starts
  if (!hasSavedTasks()) {
    saveTasks(getSampleTasks());
  }
  tasks = loadTasks();

  renderTasks();
  setupTaskForm();
  setupStatusToggle();
  setupTaskEditing();
  setupTaskComplete();
  setupTaskDelete();
  setupSortAndSearch();
  setupFilter();

  // If another tab changes the tasks, redraw this one
  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY) {
      tasks = loadTasks();
      renderTasks();
    }
  });
});
