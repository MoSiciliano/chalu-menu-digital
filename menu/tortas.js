'use strict';

Carta.paso('tortas', () => {
  const gallery = document.querySelector('#tortas .tortas-gallery');
  const track = gallery.querySelector('.tortas-track');
  const positions = gallery.querySelector('.tortas-positions');
  const autoplay = gallery.querySelector('.tortas-autoplay');
  const caption = gallery.querySelector('[data-tortas-caption]');
  const credit = gallery.querySelector('[data-tortas-credit]');
  // Primero las fotos reales; después las ilustrativas, en el orden de la carta.
  const shown = Carta.categoria('tortas').productos.filter(p => p.foto)
    .sort((x, y) => x.foto.ilustrativa - y.foto.ilustrativa);
  if (!shown.length) {
    gallery.hidden = true;
    return;
  }
  const slides = shown.map(({ foto }) => {
    const slide = document.createElement('li');
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.alt = foto.alt;
    image.style.objectPosition = foto.posicion ?? 'center';
    image.src = foto.url;
    slide.append(image);
    track.append(slide);
    return slide;
  });
  const buttons = slides.map((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Foto ' + (index + 1) + ' de ' + slides.length);
    button.setAttribute('aria-controls', track.id);
    if (index === 0) button.setAttribute('aria-current', 'true');
    positions.append(button);
    return button;
  });
  const varietyButtons = new Map();
  for (const row of gallery.closest('#tortas').querySelectorAll('li[data-product]')) {
    const label = row.querySelector('span');
    const index = shown.indexOf(Carta.producto(row));
    if (index < 0) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'product-choice';
    button.textContent = label.textContent;
    button.setAttribute('aria-controls', track.id);
    label.replaceWith(button);
    varietyButtons.set(index, button);
    button.addEventListener('click', () => {
      pauseForManual();
      show(index);
      const bounds = track.getBoundingClientRect();
      if (bounds.top < 68 || bounds.bottom > innerHeight) {
        scrollBy({ top: bounds.top - 105, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }
    });
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const firstCopy = slides[0].cloneNode(true);
  firstCopy.setAttribute('aria-hidden', 'true');
  track.append(firstCopy);
  const frames = [...slides, firstCopy];

  let current = 0;
  let physicalIndex = 0;
  let visible = false;
  let paused = false;
  let dragging = false;
  let automaticMove = false;
  let timer = 0;
  let settleTimer = 0;
  let pending = false;

  function offset(index) {
    return frames[index].offsetLeft - frames[0].offsetLeft;
  }

  function updatePosition() {
    pending = false;
    physicalIndex = 0;
    for (let index = 1; index < frames.length; index++) {
      if (Math.abs(offset(index) - track.scrollLeft) < Math.abs(offset(physicalIndex) - track.scrollLeft)) {
        physicalIndex = index;
      }
    }
    const next = physicalIndex % slides.length;
    if (next === current) return;
    buttons[current].removeAttribute('aria-current');
    buttons[next].setAttribute('aria-current', 'true');
    current = next;
    updateCaption();
  }

  function updateCaption() {
    caption.textContent = shown[current].nombre;
    credit.hidden = !shown[current].foto.ilustrativa;
    for (const [index, button] of varietyButtons) {
      button.setAttribute('aria-pressed', String(index === current));
    }
  }

  function show(index, instant = reducedMotion.matches) {
    track.scrollTo({ left: offset(index), behavior: instant ? 'instant' : 'smooth' });
  }

  function schedule() {
    window.clearTimeout(timer);
    const keyboardFocus = gallery.querySelector('.tortas-track:focus-visible, .tortas-positions :focus-visible');
    if (!visible || paused || dragging || keyboardFocus || document.hidden || reducedMotion.matches) return;
    timer = window.setTimeout(() => {
      automaticMove = true;
      show(current + 1);
      schedule();
    }, 4000);
  }

  function settle() {
    window.clearTimeout(settleTimer);
    updatePosition();
    if (dragging) return;
    if (physicalIndex === slides.length && Math.abs(offset(physicalIndex) - track.scrollLeft) < 2) {
      // Both frames show the same photo. Move back to the real first slide after snapping.
      show(0, true);
      physicalIndex = 0;
    }
    automaticMove = false;
  }

  function syncAutoplay() {
    autoplay.hidden = reducedMotion.matches || !('IntersectionObserver' in window);
    autoplay.toggleAttribute('data-paused', paused);
    autoplay.setAttribute('aria-label', paused ? 'Reanudar reproducción automática' : 'Pausar reproducción automática');
    schedule();
  }

  function pauseForManual() {
    paused = true;
    automaticMove = false;
    syncAutoplay();
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    pauseForManual();
    show(index);
  }));

  track.addEventListener('scroll', () => {
    if (!automaticMove) schedule();
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 140);
    if (pending) return;
    pending = true;
    requestAnimationFrame(updatePosition);
  }, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    pauseForManual();
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    show(Math.max(0, Math.min(frames.length - 1, current + step)));
    schedule();
  });
  track.addEventListener('wheel', event => {
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) pauseForManual();
  }, { passive: true });
  track.addEventListener('pointerdown', () => {
    dragging = true;
    pauseForManual();
  }, { passive: true });

  function releasePointer() {
    if (!dragging) return;
    dragging = false;
    schedule();
  }

  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  gallery.addEventListener('focusin', schedule);
  gallery.addEventListener('focusout', () => requestAnimationFrame(schedule));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', syncAutoplay);

  autoplay.addEventListener('click', () => {
    paused = !paused;
    syncAutoplay();
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .35;
      schedule();
    }, { threshold: [.35], rootMargin: '-68px 0px 0px' });
    observer.observe(track);
  }

  positions.hidden = false;
  syncAutoplay();
  updatePosition();
  updateCaption();
});
