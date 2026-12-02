// Phase 1 (Cody): statistics page. Reads the saved tasks and shows how many are
// total, pending and completed, plus progress, overdue count and breakdowns.

const priorityHeaders = ['Priority', 'Total', 'Pending', 'Completed'];
const categoryHeaders = ['Category', 'Total', 'Pending', 'Completed'];

// Group the tasks by one field (priority or category) and count each group
function buildBreakdownRows(taskList, field) {
  const groups = {};

  for (let i = 0; i < taskList.length; i++) {
    const key = taskList[i][field] || 'Not set';
    if (!groups[key]) {
      groups[key] = { total: 0, pending: 0, completed: 0 };
    }

    groups[key].total++;
    if (taskList[i].completed) {
      groups[key].completed++;
    } else {
      groups[key].pending++;
    }
  }

  const rows = [];
  $.each(groups, function (key, counts) {
    rows.push([key, counts.total, counts.pending, counts.completed]);
  });

  return rows;
}

// Build a table inside a container (same pattern as HW9 createTable)
function createTable(containerId, headers, rows, emptyMessage) {
  const $container = $('#' + containerId).empty();

  if (rows.length === 0) {
    $container.append($('<p>').addClass('text-muted').text(emptyMessage));
    return;
  }

  const $head = $('<tr>');
  for (let i = 0; i < headers.length; i++) {
    $head.append($('<th>').attr('scope', 'col').text(headers[i]));
  }

  const $body = $('<tbody>');
  for (let i = 0; i < rows.length; i++) {
    const $row = $('<tr>');
    for (let j = 0; j < rows[i].length; j++) {
      $row.append($('<td>').text(rows[i][j]));
    }
    $body.append($row);
  }

  $container.append(
    $('<table>')
      .addClass('table table-bordered table-striped table-hover align-middle')
      .append($('<thead>').addClass('table-success').append($head), $body)
  );
}

// Count up to a number so the stats feel alive (jQuery animate, like the HW9 scrolling)
function animateNumber($element, target) {
  const start = parseInt($element.text(), 10) || 0;

  $({ value: start }).stop(true).animate({ value: target }, {
    duration: 500,
    step: function (now) {
      $element.text(Math.round(now));
    },
    complete: function () {
      $element.text(target);
    }
  });
}

function renderStats() {
  const tasks = loadTasks();

  const total = tasks.length;
  const completed = tasks.filter(function (task) { return task.completed; }).length;
  const pending = total - completed;
  const overdue = tasks.filter(function (task) {
    const daysLeft = daysUntilDue(task.dueDate);
    return !task.completed && daysLeft !== null && daysLeft < 0;
  }).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  animateNumber($('#stat-total'), total);
  animateNumber($('#stat-pending'), pending);
  animateNumber($('#stat-completed'), completed);
  animateNumber($('#stat-overdue'), overdue);

  $('#progress-bar').css('width', percent + '%').text(percent + '%');
  $('#progress-wrapper').attr('aria-valuenow', percent);
  $('#progress-text').text(
    total === 0
      ? 'No tasks yet. Add some on the Dashboard.'
      : completed + ' of ' + total + ' tasks completed.'
  );

  createTable('priority-table', priorityHeaders, buildBreakdownRows(tasks, 'priority'), 'No tasks to show yet.');
  createTable('category-table', categoryHeaders, buildBreakdownRows(tasks, 'category'), 'No tasks to show yet.');
}

$(document).ready(function () {
  renderStats();

  // Keep the numbers current if tasks change in another tab
  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY) {
      renderStats();
    }
  });
});
