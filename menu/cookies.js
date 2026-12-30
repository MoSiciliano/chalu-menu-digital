'use strict';

Carta.paso('cookies', () => {
  const scene = document.querySelector('#cookies .cookie-scene');
  if (!scene) return;

  // Los punteros señalan cookies de esta foto: si una ya no está en la carta, no se ofrece.
  const buttons = [...scene.querySelectorAll('[data-cookie]')].filter(button => {
    const row = document.querySelector(`#cookies li[data-product="${button.dataset.clave}"]`);
    button.hidden = !row;
    if (!row) return false;
    row.id = 'cookie-' + button.dataset.cookie;
    button.setAttribute('aria-labelledby', row.id);
    return true;
  });
  if (!buttons.length) return;
  const annotation = scene.querySelector('.cookie-annotation');
  const name = annotation.querySelector('span');
  const price = annotation.querySelector('strong');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let ink;

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const row = document.getElementById(button.getAttribute('aria-labelledby'));
      name.textContent = row.querySelector('span').textContent;
      Carta.ponerPrecio(price, Carta.producto(row));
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
