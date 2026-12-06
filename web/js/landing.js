import { initialLanguage, setLanguage } from './i18n.js';

function showLanguage(language) {
  setLanguage(language);
  for (const link of document.querySelectorAll('[data-lang-link]')) {
    link.href = link.dataset.langLink + '?lang=' + language;
  }
  document.getElementById('docs-link').href = 'docs/' + language + '/index.html';
}

for (const button of document.querySelectorAll('[data-language]')) {
  button.addEventListener('click', () => showLanguage(button.dataset.language));
}
showLanguage(initialLanguage());
