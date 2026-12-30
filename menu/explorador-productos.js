'use strict';

Carta.paso('explorador', () => {
  const topbar = document.querySelector('.topbar');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function prepareProduct(section, row, photo) {
    const label = row.querySelector('span');
    const button = document.createElement('button');
    const panel = document.createElement('div');
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    const note = document.createElement('figcaption');

    panel.id = section.id + '-foto-' + row.dataset.product;
    panel.className = 'product-inline-panel';
    panel.hidden = true;
    image.alt = photo.alt;
    image.decoding = 'async';
    image.style.objectPosition = photo.position ?? 'center';
    note.textContent = 'Foto ilustrativa.';
    note.hidden = !photo.illustrative;
    image.addEventListener('error', () => {
      image.hidden = true;
      note.hidden = false;
      note.textContent = 'La foto no se pudo cargar.';
    });
    figure.append(image, note);
    panel.append(figure);

    button.type = 'button';
    button.className = 'product-choice';
    button.textContent = label.textContent;
    button.setAttribute('aria-label', label.textContent);
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    const details = Array.from(row.querySelectorAll(':scope > strong, :scope > p'));
    details.forEach((detail, index) => { detail.id = panel.id + '-dato-' + index; });
    if (details.length) button.setAttribute('aria-describedby', details.map(detail => detail.id).join(' '));
    label.replaceWith(button);
    row.prepend(panel);

    return {
      row, button, panel, image,
      setOpen(open) {
        panel.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        if (open && !image.hasAttribute('src')) image.src = photo.src;
      },
    };
  }

  for (const [id, photos] of Object.entries(productPhotos)) {
    const section = document.getElementById(id);
    if (!section) continue;
    const products = [];
    section.classList.add('product-explorer');

    for (const row of section.querySelectorAll('[data-product]')) {
      const photo = photos[row.dataset.product];
      if (photo) products.push(prepareProduct(section, row, photo));
    }

    let active = products[0];
    active?.setOpen(true);

    for (const product of products) {
      product.button.addEventListener('click', () => {
        const previousTop = product.row.getBoundingClientRect().top;
        active?.setOpen(false);
        if (active === product) {
          active = undefined;
          return;
        }

        active = product;
        product.setOpen(true);
        const newTop = product.row.getBoundingClientRect().top;
        const topShift = newTop - previousTop;
        // Keep the tapped row in place when an earlier photo collapses.
        if (Math.abs(topShift) > 1) window.scrollBy({ top: topShift, behavior: 'instant' });

        const photoBounds = product.panel.getBoundingClientRect();
        const upperEdge = topbar.getBoundingClientRect().bottom + 10;
        const room = innerHeight - photoBounds.top;
        const minimumRoom = Math.min(photoBounds.height, 128);
        const nudge = photoBounds.top < upperEdge
          ? photoBounds.top - upperEdge
          : Math.max(0, minimumRoom + 14 - room);

        if (Math.abs(nudge) > 1) {
          window.scrollBy({ top: nudge, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        }
        if (!reducedMotion.matches) {
          product.image.animate([{ opacity: .68 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
        }
      });
    }
  }
});
