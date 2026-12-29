(() => {
  'use strict';
  const key = 'compose-studio.theme';
  const choices = ['light', 'dark'];
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let explicit = choices.includes(saved);
  function apply(theme, remember = false) {
    if (!choices.includes(theme)) return;
    document.documentElement.dataset.theme = theme;
    if (remember) {
      explicit = true;
      try {
        localStorage.setItem(key, theme);
      } catch {}
    }
    for (const button of document.querySelectorAll('[data-theme-choice]')) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
    }
  }
  apply(explicit ? saved : media.matches ? 'dark' : 'light');
  document.addEventListener('DOMContentLoaded', () => {
    apply(document.documentElement.dataset.theme);
    for (const button of document.querySelectorAll('[data-theme-choice]')) {
      button.addEventListener('click', () => apply(button.dataset.themeChoice, true));
    }
  });
  media.addEventListener('change', (event) => {
    if (!explicit) apply(event.matches ? 'dark' : 'light');
  });
})();
