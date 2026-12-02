// Phase 1 (Cody): save and load tasks with the browser's localStorage so they
// are still there after the page is refreshed or the browser is closed.
//
// Shared task shape (everyone's code should use this):
// {
//   id: 'string or number, unique',
//   title: 'string',
//   description: 'string',
//   dueDate: 'YYYY-MM-DD',
//   priority: 'High' | 'Medium' | 'Low' | 'None',
//   category: 'string',
//   completed: true | false
// }
//
// Whenever a task is added, changed or removed, call saveTasks(tasks).

const STORAGE_KEY = 'taskManager.tasks';

// Write the whole tasks array to localStorage. Returns true if it worked.
function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error('Could not save tasks:', error);
    return false;
  }
}

// Read the tasks array back. Always returns an array (empty if nothing is
// saved yet or the saved data is damaged), so callers never have to check.
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Could not load tasks:', error);
    return [];
  }
}

// True only if nothing has ever been saved (not even an empty list).
function hasSavedTasks() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch (error) {
    return false;
  }
}
