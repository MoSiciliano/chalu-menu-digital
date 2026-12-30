Carta.paso('editorial', () => {
  const route = document.querySelector('#route-content');
  const drinks = document.querySelector('#drinks-route');
  const combos = document.querySelector('#combos-route');
  const food = document.querySelector('#food-route');
  const closing = document.querySelector('#mesa');
  const breakfast = combos?.querySelector('#desayunos');
  const pastry = food?.querySelector('#pasteleria');
  const sweet = food?.querySelector('#dulce');
  const savory = food?.querySelector('#salado');
  const coffee = drinks?.querySelector('#cafe');
  const season = drinks?.querySelector('#season-host');
  if (![route, drinks, combos, food, closing, breakfast, pastry, sweet, savory, coffee, season].every(Boolean)) throw new Error('falta una sección del HTML');
  if (route.dataset.editorialReady) return;

  const index = document.querySelector('#indice');
  const indexButton = document.querySelector('#open-index');
  const media = JSON.parse(document.querySelector('#chalu-editorial-media')?.textContent ?? '{}');

  function element(tag, className = '', content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }

  function jump(label, id, className = '') {
    const link = element('a', className, label);
    link.href = `#${id}`;
    link.dataset.editorialJump = id;
    return link;
  }

  function photo(src, alt, className = '') {
    const figure = element('figure', `chalu-photo ${className}`);
    const image = element('img');
    image.src = src;
    image.alt = alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    figure.append(image);
    return figure;
  }

  function portrait(src, className) {
    const image = element('img', className);
    image.src = src;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    return image;
  }

  // Cada combo del panel es un bloque. El id "brunch" es el que usan los enlaces ya aprobados.
  const comboId = combo => combo.slug === 'brunch-para-dos' ? 'brunch' : `combo-${combo.slug}`;
  function comboHours({ franja, diasDisponibles }) {
    const hour = value => value.replace(/^0/, '').replace(/:00$/, '');
    const time = franja ? `${hour(franja.desde)} a ${hour(franja.hasta)} hs.` : 'Todo el día';
    return diasDisponibles ? `${diasDisponibles.map(Carta.dia).join(', ')} · ${time}`.replace(/^./, c => c.toUpperCase()) : time;
  }
  let lastCombo = breakfast;
  for (const combo of Carta.combos) {
    const block = element('section', 'chalu-brunch');
    block.id = comboId(combo);
    block.setAttribute('aria-labelledby', `${block.id}-title`);
    const heading = element('h3', '', combo.nombre);
    heading.id = `${block.id}-title`;
    const inclusions = element('ul', 'chalu-brunch-inclusions');
    for (const { cantidad, nombre } of combo.items) inclusions.append(element('li', '', `${cantidad} ${nombre}`));
    const info = element('div', 'chalu-brunch-info');
    info.append(element('p', '', comboHours(combo)), element('strong', '', combo.precio === null || combo.precioPendiente ? 'Precio pendiente' : Carta.pesos(combo.precio)));
    block.append(heading, info);
    if (combo.descripcion) block.append(element('p', '', combo.descripcion));
    block.append(inclusions);
    if (media[combo.slug]) {
      const table = photo(media[combo.slug], 'Bandeja con dos cafés y pastelería', 'chalu-photo--brunch');
      table.append(element('figcaption', '', 'Foto de referencia.'));
      info.before(table);
    }
    lastCombo.after(block);
    lastCombo = block;
  }
  breakfast.querySelector('.food-kicker62').textContent = 'COMBOS';
  breakfast.querySelector('.food-list62').before(photo(
    'assets/editorial/toston-palta.webp', 'Tostón con palta y huevo de Chálu', 'chalu-photo--breakfast'
  ));

  const pastryTitle = pastry.querySelector('#pastry62-title');
  pastry.classList.add('chalu-pastry');
  pastryTitle.textContent = 'Pastelería';
  pastry.querySelectorAll('.food-entry62 p, .food-caption62, #tortas > p:not(.food-caption62)').forEach(node => node.remove());
  savory.classList.add('chalu-savory');
  savory.querySelector('.food-continuation62')?.remove();

  const visualAnchors = [
    ['special', '#especiales ul', 'Dos bebidas de Chálu en tazas roja y azul', 'chalu-photo--drink'],
    ['cold', '#sin-cafe ul', 'Bebida fría de Chálu', 'chalu-photo--drink'],
  ];
  for (const [key, anchor, alt, className] of visualAnchors) {
    if (media[key]) document.querySelector(anchor)?.before(photo(media[key], alt, className));
  }

  const tea = document.getElementById('te');
  const teaNote = tea.querySelector('.beverage-note63');
  const teaAside = element('div', 'chalu-tea-aside');
  const teaQuote = element('p', 'chalu-tea-quote ink-note', teaNote.textContent);
  const teaGuest = portrait('assets/chica-tazon.webp', 'chalu-tea-portrait');
  teaAside.dataset.narrative = 'sip';
  teaAside.append(teaGuest, teaQuote);
  teaNote.replaceWith(teaAside);
  tea.querySelector('ul').before(photo(
    'assets/editorial/matcha-manos.webp', 'Taza de matcha sostenida entre las manos', 'chalu-photo--tea'
  ));

  for (const id of ['especiales', 'sin-cafe', 'te', 'temporada']) {
    const chapter = id === 'temporada' ? season : document.getElementById(id);
    chapter?.classList.add('chalu-beverage');
  }
  season.querySelectorAll('.season-girl63, .season-hands63').forEach(image => image.remove());
  document.querySelector('#indice .all-menu')?.remove();
  document.querySelector('#full-menu')?.setAttribute('hidden', '');
  document.querySelector('.route-switch61')?.remove();
  const seasonPhoto = season.querySelector('figure img');
  if (seasonPhoto) seasonPhoto.alt = 'Bebidas de Chálu, fotografía de referencia';

  const coffeePairing = element('div', 'chalu-coffee-pairing');
  coffeePairing.append(
    jump('Algo dulce para acompañar', 'pasteleria', 'chalu-chapter-jump'),
    portrait('assets/chico-medialuna.webp', 'chalu-pairing-portrait'),
  );
  coffeePairing.querySelector('img').dataset.narrative = 'delight';
  coffee.after(coffeePairing);
  sweet.append(jump('Café y bebidas', 'cafe', 'chalu-chapter-jump'));
  const sweetCross = jump('Ir a Salado', 'salado', 'chalu-chapter-jump');
  const savoryCross = jump('Ir a Dulce', 'pasteleria', 'chalu-chapter-jump');
  const savoryDrinks = jump('Ir a Café y bebidas', 'cafe', 'chalu-chapter-jump');
  sweet.append(sweetCross);
  savory.append(savoryCross, savoryDrinks);

  const combosLinks = element('nav', 'chalu-combos-links');
  combosLinks.setAttribute('aria-label', 'Seguir desde Combos');
  const combosFood = jump('Dulce y Salado', 'comida');
  const combosDrinks = jump('Café y bebidas', 'cafe');
  combosLinks.append(combosFood, combosDrinks);
  lastCombo.after(combosLinks);
  const seasonCross = jump('Ir a Combos', 'desayunos', 'chalu-season-jump');
  season.append(seasonCross);

  const lastScene = closing.querySelector('.table-scene');
  closing.classList.add('chalu-closing');
  lastScene.querySelector('.scene-kicker')?.remove();
  const closingTitle = lastScene.querySelector('#table-title');
  closingTitle.textContent = '¿Nos quedamos?';
  lastScene.querySelector('.table-note')?.remove();
  const closingActions = element('div', 'chalu-closing-actions');
  const openIndex = element('button', '', 'Abrir índice');
  openIndex.type = 'button';
  openIndex.addEventListener('click', () => indexButton?.click());
  closingActions.append(openIndex, jump('Volver al inicio', 'inicio'));
  lastScene.querySelector('.return-start')?.remove();
  const instagram = element('a', 'chalu-instagram', 'Chálu en Instagram');
  instagram.href = 'https://www.instagram.com/chalu.pasteleria';
  instagram.target = '_blank';
  instagram.rel = 'noopener noreferrer';
  const closingInfo = element('div', 'chalu-closing-info');
  closingInfo.append(
    element('p', 'chalu-closing-note', '10% de descuento abonando en efectivo, excepto en Combos.'),
    element('p', 'chalu-closing-note', 'Tortas enteras y mesas dulces para eventos.'),
    instagram,
  );
  lastScene.querySelector('.table-chapters').replaceWith(closingInfo, closingActions);

  const indexNav = index?.querySelector('.index-links');
  if (indexNav) {
    indexNav.classList.add('chalu-index-links');
    indexNav.replaceChildren();
    const groups = [
      ['Para comer', [['Pastelería', 'pasteleria'], ['Cookies', 'cookies'], ['Tortas', 'tortas'], ['Laminados', 'laminados'], ['Dulce de cocina', 'dulce-de-cocina'], ['Salado de mostrador', 'salado-de-mostrador'], ['Pan', 'pan'], ['Almuerzos', 'almuerzos'], ['De cocina', 'de-cocina']]],
      ['Para tomar algo', [['Café', 'cafe'], ['Especiales', 'especiales'], ['Sin café', 'sin-cafe'], ['Té', 'te'], ['De temporada', 'season-host']]],
      ['Combos', [['Desayunos', 'desayunos'], ...Carta.combos.map(combo => [combo.nombre, comboId(combo)])]],
    ];
    const groupOf = { para_tomar_algo: groups[1], combos: groups[2] };
    for (const c of Carta.nuevas) (groupOf[c.recorrido] ?? groups[0])[1].push([c.nombre, `categoria-${c.slug}`]);
    for (const [title, all] of groups) {
      const entries = all.filter(([, id]) => document.getElementById(id)?.closest('[hidden]') === null);
      if (!entries.length) continue;
      const group = element('section', 'chalu-index-group');
      group.append(element('h3', '', title));
      for (const [label, id] of entries) group.append(jump(label, id));
      indexNav.append(group);
    }
    indexNav.append(jump('Volver al inicio', 'inicio'));
  }

  function refreshContinuations() {
    const next = combos.nextElementSibling;
    combosFood.hidden = next === food;
    combosDrinks.hidden = next === drinks;
    seasonCross.hidden = drinks.nextElementSibling === combos;
    sweetCross.hidden = sweet.nextElementSibling === savory;
    savoryCross.hidden = savory.nextElementSibling === sweet;
    savoryDrinks.hidden = !savory.nextElementSibling && food.nextElementSibling === drinks;
    combosLinks.hidden = combosFood.hidden && combosDrinks.hidden;
  }

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-editorial-jump]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    Carta.navegar(link.dataset.editorialJump, true);
  });

  route.dataset.editorialReady = 'true';
  refreshContinuations();
  const routeChanges = new MutationObserver(refreshContinuations);
  routeChanges.observe(route, { childList: true });
  routeChanges.observe(sweet.parentElement, { childList: true });

});
