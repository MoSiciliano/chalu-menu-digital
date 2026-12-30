'use strict';

Carta.paso('carta', () => {
const $=s=>document.querySelector(s);const reduced=matchMedia('(prefers-reduced-motion: reduce)');const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));const range=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
const { categoria, precio } = Carta;
const cafe = categoria('cafe').productos;
// El diseño aprobado escribe "Flat White" en la tabla y "Flat white" en las tazas.
for (const th of document.querySelectorAll('#quick-list tbody th')) if (th.textContent === 'Flat white') th.textContent = 'Flat White';

const [, horario, incluye] = categoria('desayunos').avisoDisponibilidad?.match(/^(.*?\bhs\.)?\s*(.*)$/s) ?? [];
$('.breakfast-time62').textContent = horario ?? '';
$('.breakfast-includes62').replaceChildren(...(incluye ?? '').split(/(\([^)]*\))/).map(parte => {
  if (!parte.startsWith('(')) return parte;
  const fuerte = document.createElement('strong');
  fuerte.textContent = parte;
  return fuerte;
}));

// La carta corrida del índice. El paso editorial la esconde; queda por si ese paso falla.
$('#full-menu').replaceChildren(...[
  ['bebidas', 'Café', ['cafe'], ''], ['especiales', 'Especiales', ['especiales'], 'Tamaño L'], ['sin-cafe', 'Sin café', ['sin-cafe'], ''],
  ['te', 'Té', ['te'], 'Fríos o calientes'], ['temporada', 'De temporada', ['temporada'], 'Tamaño L'],
  ['pasteleria', 'Pastelería y laminados', ['cookies', 'tortas', 'laminados'], ''],
  ['dulce', 'Dulce', ['dulce-de-cocina-para-empezar', 'dulce-de-cocina-algo-mas-dulce'], ''],
].map(([id, titulo, slugs, nota]) => {
  const nodo = (etiqueta, texto, clase = '') => Object.assign(document.createElement(etiqueta), { textContent: texto, className: clase });
  const details = nodo('details', '');
  details.id = 'menu-' + id;
  const lista = nodo('ul', '', 'menu-list');
  for (const p of slugs.flatMap(slug => categoria(slug).productos)) {
    const li = nodo('li', '');
    li.append(nodo('h4', p.nombre), nodo('span', precio(p), 'price'));
    if (p.descripcion) li.append(nodo('p', p.descripcion));
    lista.append(li);
  }
  details.append(nodo('summary', titulo), ...(nota ? [nodo('p', nota, 'menu-note')] : []), lista);
  return details;
}));
const dialog=$('#indice');
function openMenu(category){if(!dialog.open)dialog.showModal();document.body.classList.add('modal-open');$('#open-index').setAttribute('aria-expanded','true');if(category){const details=$('#menu-'+category);details.open=true;requestAnimationFrame(()=>details.scrollIntoView({block:'start'}));}}
$('#open-index').addEventListener('click',()=>{openMenu();dialog.scrollTop=0;});
document.querySelectorAll('[data-menu]').forEach(b=>b.addEventListener('click',()=>['especiales','sin-cafe','te'].includes(b.dataset.menu)?navigate(b.dataset.menu):openMenu(b.dataset.menu)));
$('[data-close]').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');$('#open-index').setAttribute('aria-expanded','false');});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)dialog.close();}});

const routes = {
  drinks: { target: 'cafe', order: ['drinks-route', 'combos-route', 'food-route', 'mesa'] },
  food: { target: 'comida', order: ['food-route', 'combos-route', 'drinks-route', 'mesa'] },
  combos: { target: 'desayunos', order: ['combos-route', 'food-route', 'drinks-route', 'mesa'] }
};
const routeButtons = document.querySelectorAll('[data-route]');
const foodButtons = document.querySelectorAll('[data-food-first]');
let activeRoute;
let activeFood;

function chooseRoute(route, jump = true) {
  const selected = Object.hasOwn(routes, route) ? route : 'drinks';
  const { target, order } = routes[selected];
  activeRoute = selected;
  const content = $('#route-content');
  content.append(...order.map(id => document.getElementById(id)));
  routeButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.route === selected));
  });
  try { sessionStorage.setItem('chalu-start', selected); } catch {}
  if (jump) navigate(target, selected !== 'drinks');
  queue();
}

function chooseFood(first, jump = true) {
  const order = first === 'salado' ? ['salado', 'dulce'] : ['dulce', 'salado'];
  activeFood = order[0];
  $('#food-groups').append(...order.map(id => document.getElementById(id)));
  foodButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.foodFirst === order[0]));
  });
  try { sessionStorage.setItem('chalu-food-first', order[0]); } catch {}
  if (jump) navigate(order[0], true);
  queue();
}

routeButtons.forEach(button => button.addEventListener('click', () => chooseRoute(button.dataset.route)));
foodButtons.forEach(button => button.addEventListener('click', () => chooseFood(button.dataset.foodFirst)));

function navigate(id, focus = false, record = true) {
  if (dialog.open) dialog.close();
  const aliases = { temporada: 'season-host', explorar: 'cafe', tamanos: 'cafe' };
  const target = document.getElementById(Object.hasOwn(aliases, id) ? aliases[id] : id);
  if (!target) return;
  if (focus) {
    const destination = target.matches('h1,h2,h3,[tabindex]') ? target : target.querySelector('h1,h2,h3') ?? target;
    if (!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex', '-1');
    destination.focus({ preventScroll: true });
  }
  const top = target.getBoundingClientRect().top + scrollY - (id === 'comida' ? 0 : 70);
  window.scrollTo({ top: Math.max(0, top), behavior: reduced.matches ? 'instant' : 'smooth' });
  if (record) {
    const state = { route: activeRoute, food: activeFood };
    if (location.hash === '#' + id) history.replaceState(state, '');
    else history.pushState(state, '', '#' + id);
  }
}
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();navigate(a.hash.slice(1),a.hasAttribute('data-focus-target'));}));
function gesture(el,change){let start=null,suppress=false;el.addEventListener('pointerdown',e=>{suppress=false;start={x:e.clientX,y:e.clientY,id:e.pointerId};});el.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.25){suppress=true;change(dx<0?1:-1);}});el.addEventListener('pointercancel',()=>start=null);el.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();suppress=false;}},true);el.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowRight'?1:-1);}});}

// The side-view illustrations are explanatory, never measured recipes.
// Cada taza va por la clave del producto, no por su lugar en la lista.
const cupLayers = {
  espresso: ['café', '#704637 0 100%', 'espresso'],
  americano: ['café + agua', '#704637 0 35%,#c6d9db 35% 100%'],
  cortado: ['café + un toque de leche', '#704637 0 72%,#f5dec2 72% 100%'],
  'flat-white': ['más café que leche', '#704637 0 60%,#f5dec2 60% 100%'],
  cappuccino: ['café + leche, mitad y mitad', '#704637 0 50%,#f5dec2 50% 100%'],
  latte: ['más leche que café', '#704637 0 25%,#f5dec2 25% 100%'],
  mocaccino: ['café + leche + chocolate', '#50302e 0 18%,#704637 18% 58%,#f5dec2 58% 100%'],
};
// Un café nuevo todavía no tiene dibujo: taza de café, sin inventar la receta.
const cupOf = p => cupLayers[p.clave] ?? ['', '#704637 0 100%'];
let coffeeActive = 0;
const coffeeButtons = cafe.map((p, i) => {
  const [, liquid, shape = ''] = cupOf(p);
  const b = document.createElement('button');
  b.className = 'cup-option61';
  b.setAttribute('aria-label', 'Elegir ' + p.nombre);
  b.innerHTML = `<span class="side-cup61 ${shape}" aria-hidden="true"><span class="liquid61" style="background:linear-gradient(to top,${liquid})"></span></span><span class="cup-label61"></span>`;
  b.querySelector('.cup-label61').textContent = p.nombre;
  $('#coffee-options').append(b);
  b.addEventListener('click', () => selectCoffee(i));
  return b;
});
function selectCoffee(i) {
  const n = cafe.length;
  if (!n) return;
  coffeeActive = (i + n) % n;
  coffeeButtons.forEach((b, j) => {
    // Distancia más corta dando la vuelta.
    let d = j - coffeeActive;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    const wrap = Math.abs(Number(b.dataset.position ?? d) - d) > 1;
    const far = Math.abs(d) > 1;
    b.dataset.position = d;
    b.style.transition = wrap || reduced.matches ? 'none' : '';
    b.style.visibility = far ? 'hidden' : 'visible';
    b.tabIndex = far ? -1 : 0;
    b.setAttribute('aria-hidden', String(far));
    b.setAttribute('aria-pressed', String(d === 0));
    b.style.transform = `translate(calc(-50% + ${d * 132}px),${Math.abs(d) * 25}px) scale(${d === 0 ? 1 : .76})`;
    b.style.zIndex = d === 0 ? 3 : 1;
  });
  const p = cafe[coffeeActive];
  $('#selected-coffee').textContent = p.nombre;
  $('#selected-description').textContent = p.descripcion ?? '';
  Carta.ponerPrecio($('#selected-price'), p);
  $('#cup-legend').textContent = cupOf(p)[0];
}
gesture($('#coffee-arc'),d=>selectCoffee(coffeeActive+d));$('#previous-coffee').addEventListener('click',()=>selectCoffee(coffeeActive-1));$('#next-coffee').addEventListener('click',()=>selectCoffee(coffeeActive+1));selectCoffee(0);
let pending=false;
function render(){pending=false;const sr=$('#season-host').getBoundingClientRect();document.body.classList.toggle('on-wine',sr.top<60&&sr.bottom>60);const pr=$('#pasteleria').getBoundingClientRect();document.body.classList.toggle('on-pink',pr.top<60&&pr.bottom>60);$('.journey-progress').hidden=true;}
function queue(){if(!pending){pending=true;requestAnimationFrame(render);}}addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);reduced.addEventListener('change',queue);
let initialRoute;
let initialFood;
try {
  initialRoute = sessionStorage.getItem('chalu-start');
  initialFood = sessionStorage.getItem('chalu-food-first');
} catch {}
chooseRoute(initialRoute, false);
chooseFood(initialFood, false);
history.replaceState({ route: activeRoute, food: activeFood }, '');
addEventListener('popstate', event => {
  const state = event.state;
  if (state?.route && state.route !== activeRoute) chooseRoute(state.route, false);
  if (state?.food && state.food !== activeFood) chooseFood(state.food, false);
  navigate(location.hash.slice(1) || 'inicio', false, false);
});
if (location.hash) requestAnimationFrame(() => navigate(location.hash.slice(1), false, false));

// Lo único que usan los demás pasos.
Carta.navegar = navigate;
});
