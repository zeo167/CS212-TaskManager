// Phase 1 (Cody): code shared by every page (navigation, loader, date helpers).

// Navigation menu items stored in an array (same pattern as HW9)
const navItems = [
  { label: 'Dashboard', target: 'index.html' },
  { label: 'Statistics', target: 'stats.html' }
];

// Theme choices for the dropdown next to Statistics
const THEME_KEY = 'taskManager.theme';
const themes = [
  { label: 'Default', value: 'default' },
  { label: 'Inverted', value: 'inverted' },
  { label: 'Dark', value: 'dark' }
];

function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return themes.some(function (theme) { return theme.value === saved; }) ? saved : 'default';
  } catch (error) {
    return 'default';
  }
}

// Set the theme on the <html> element (CSS in styles.css does the rest).
// 'dark' also turns on Bootstrap's own dark mode for the cards, forms and tables.
function applyTheme(name) {
  const root = document.documentElement;
  root.setAttribute('data-theme', name);

  if (name === 'dark') {
    root.setAttribute('data-bs-theme', 'dark');
  } else {
    root.removeAttribute('data-bs-theme');
  }
}

// Apply the saved theme right away so every page opens in the chosen theme
applyTheme(getSavedTheme());

// Build the Theme dropdown (a button with a menu) and put it after the menu items
function renderThemeMenu($navList) {
  const $menu = $('<ul>').addClass('dropdown-menu dropdown-menu-dark');
  const $button = $('<button>')
    .attr({ type: 'button', 'data-bs-toggle': 'dropdown', 'aria-expanded': 'false', id: 'theme-button' })
    .addClass('btn btn-sm btn-outline-light dropdown-toggle');

  function markSelected(name) {
    $menu.find('.dropdown-item').removeClass('active');
    $menu.find('[data-theme-value="' + name + '"]').addClass('active');
    $button.text('Theme: ' + themes.filter(function (theme) { return theme.value === name; })[0].label);
  }

  for (let i = 0; i < themes.length; i++) {
    const $item = $('<button>')
      .attr({ type: 'button', 'data-theme-value': themes[i].value })
      .addClass('dropdown-item')
      .text(themes[i].label);

    $menu.append($('<li>').append($item));
  }

  $menu.on('click', '.dropdown-item', function () {
    const name = $(this).attr('data-theme-value');
    applyTheme(name);
    try {
      localStorage.setItem(THEME_KEY, name);
    } catch (error) {
      console.error('Could not save theme:', error);
    }
    markSelected(name);
  });

  markSelected(getSavedTheme());
  $navList.append($('<li>').addClass('nav-item dropdown ms-lg-2 d-flex align-items-center').append($button, $menu));
}

// Render the menu items from the navItems array and highlight the current page
function renderNav(items) {
  const $navList = $('#nav-list').empty();
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  for (let i = 0; i < items.length; i++) {
    const $link = $('<a>')
      .addClass('nav-link')
      .attr('href', items[i].target)
      .text(items[i].label);

    if (items[i].target === currentPage) {
      $link.addClass('active').attr('aria-current', 'page');
    }

    $navList.append($('<li>').addClass('nav-item').append($link));
  }

  renderThemeMenu($navList);
}

// Turn a 'YYYY-MM-DD' string into a Date at local midnight.
// (new Date('2026-11-20') would be read as UTC and can show up as the day before.)
function parseDueDate(dateString) {
  const parts = String(dateString).split('-');
  if (parts.length !== 3) {
    return null;
  }

  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return isNaN(date.getTime()) ? null : date;
}

// Whole days from today until the due date (negative = overdue)
function daysUntilDue(dateString) {
  const MS_PER_DAY = 1000 * 60 * 60 * 24;

  const due = parseDueDate(dateString);
  if (due === null) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round((due - today) / MS_PER_DAY);
}

document.addEventListener('DOMContentLoaded', function () {
  renderNav(navItems);
});

window.addEventListener('load', function () {
  document.getElementById('loader').style.display = 'none';
});
