const storageKey = 'lycee-billard-language';
const isLanguage = value => value === 'fr' || value === 'en';
const frenchText = new WeakMap();

export function initialLanguage(fallback = 'fr') {
  const requested = new URLSearchParams(location.search).get('lang');
  if (isLanguage(requested)) return requested;
  try {
    const saved = localStorage.getItem(storageKey);
    if (isLanguage(saved)) return saved;
  } catch {
    // Private browsing or browser settings can prevent storage access.
  }
  return fallback;
}

export function languageURL(path, language) {
  const url = new URL(path, location.href);
  url.searchParams.set('lang', language);
  return url;
}

export function applyLanguage(language) {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // Links and the current URL still carry the preference.
  }
  const url = languageURL(location.href, language);
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  document.documentElement.lang = language;
  for (const button of document.querySelectorAll('button[data-language]')) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
  for (const group of document.querySelectorAll('[data-language-group]')) {
    group.setAttribute('aria-label', language === 'fr' ? 'Langue' : 'Language');
  }
  for (const element of document.querySelectorAll('[data-en]')) {
    if (!frenchText.has(element)) frenchText.set(element, element.textContent);
    element.textContent = language === 'en' ? element.dataset.en : frenchText.get(element);
  }
  for (const link of document.querySelectorAll('[data-local-link]')) {
    link.href = languageURL(link.dataset.localLink.replace('{lang}', language), language);
  }
}

export function bindLanguage(render, fallback) {
  for (const button of document.querySelectorAll('button[data-language]')) {
    button.addEventListener('click', () => render(button.dataset.language));
  }
  render(initialLanguage(fallback));
}
