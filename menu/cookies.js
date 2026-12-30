'use strict';

Carta.paso('cookies', () => {
  const scene = document.querySelector('#cookies .cookie-scene');
  if (!scene) return;

  const buttons = [...scene.querySelectorAll('[data-cookie]')];
  const annotation = scene.querySelector('.cookie-annotation');
  const name = annotation.querySelector('span');
  const price = annotation.querySelector('strong');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let ink;

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const row = document.getElementById(button.getAttribute('aria-labelledby'));
      name.textContent = row.querySelector('span').textContent;
      price.textContent = row.querySelector('strong').textContent;
      scene.dataset.selected = button.dataset.cookie;
      ink?.cancel();
      if (!reducedMotion.matches) {
        ink = annotation.animate([
          { clipPath: 'inset(-.4rem 100% -.4rem -.4rem)', opacity: .6 },
          { clipPath: 'inset(-.4rem -.4rem -.4rem -.4rem)', opacity: 1 },
        ], { duration: 480, easing: 'cubic-bezier(.23,.64,.36,1)' });
      }
      for (const choice of buttons) {
        choice.setAttribute('aria-pressed', String(choice === button));
      }
    });
  }

  scene.querySelector('.cookie-guide').hidden = false;
  scene.querySelector('.cookie-hotspots').hidden = false;
});
