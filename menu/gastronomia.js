'use strict';

Carta.paso('narrativa', () => {
  if (!('IntersectionObserver' in window)) return;

  const home = document.getElementById('inicio');
  let hostReset;
  const welcome = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      clearTimeout(hostReset);
      if (entry.intersectionRatio >= .2) home.classList.remove('host-away');
      return;
    }
    hostReset = setTimeout(() => home.classList.add('host-away'), 430);
  }, { threshold: [0, .2], rootMargin: '-68px 0px 0px' });
  welcome.observe(home.querySelector('.entry-brand'));

  const resets = new WeakMap();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      if (isIntersecting) {
        clearTimeout(resets.get(target));
        if (intersectionRatio >= .35) target.classList.add('gastro-enter');
      } else {
        resets.set(target, setTimeout(() => target.classList.remove('gastro-enter'), 430));
      }
    }
  }, { threshold: [0, .35], rootMargin: '-68px 0px 0px' });

  for (const actor of document.querySelectorAll('[data-narrative]:not([data-narrative="welcome"])')) {
    observer.observe(actor);
  }
});
