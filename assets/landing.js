import { applyLanguage, bindLanguage } from './lang.js';

bindLanguage(applyLanguage);

const contact = document.querySelector('#contact');
const email = document.querySelector('#email');
contact.hidden = false;
contact.addEventListener('click', () => {
  const address = ['alinapijaszepesi', ['gmail', 'com'].join('.')].join('@');
  email.textContent = address;
  email.href = 'mailto:' + address;
  email.hidden = false;
  email.focus();
  contact.hidden = true;
});

const visual = document.querySelector('.hero-visual');
const canvas = document.createElement('canvas');
const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
if (context) {
  import('./table-hero.js')
    .then(({ renderHero }) => renderHero(visual, canvas, context))
    .catch(() => { delete visual.dataset.live; });
}
