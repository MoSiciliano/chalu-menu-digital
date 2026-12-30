'use strict';

Carta.paso('carta', () => {
const $=s=>document.querySelector(s);const reduced=matchMedia('(prefers-reduced-motion: reduce)');const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));const range=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
$('#quick-list').innerHTML='<table><caption class="sr-only">Cafés y precios por tamaño</caption><thead><tr><th scope="col">Café</th><th scope="col">S</th><th scope="col">M</th><th scope="col">L</th></tr></thead><tbody>'+cafe.map(([name,,price])=>{if(name==='Espresso')return `<tr><th scope="row">Espresso</th><td colspan="3">${price}<small class="espresso-note">Dos opciones · consultá tamaño</small></td></tr>`;const values=Object.fromEntries([...price.matchAll(/([SML]) (\$[\d.]+)/g)].map(m=>[m[1],m[2]]));return `<tr><th scope="row">${name==='Flat white'?'Flat White':name==='Capuccino'?'Cappuccino':name}</th>${['S','M','L'].map(size=>`<td>${values[size]||'—'}</td>`).join('')}</tr>`;}).join('')+'</tbody></table>';
function list(items){return '<ul class="menu-list">'+items.map(([name,description,price])=>`<li><h4>${name}</h4><span class="price">${price}</span>${description?`<p>${description}</p>`:''}</li>`).join('')+'</ul>';}
const pastryItems=[["Clásica", "", "$5.200"], ["Brownie", "", "$5.200"], ["Pistachos con centro de crema de pistachos", "", "$6.800"], ["Red velvet con centro de queso crema", "", "$6.300"], ["Húmeda de pistachos", "", "Precio pendiente"], ["Matilda", "", "Precio pendiente"], ["Carrot cake", "", "Precio pendiente"], ["Red velvet", "", "Precio pendiente"], ["Amanda", "", "Precio pendiente"], ["Banoffee", "", "Precio pendiente"], ["Croissant", "", "$5.500"], ["Medialuna XL", "", "$3.900"], ["Danesa con pastelera y frutas", "", "$7.300"], ["Pan de chocolate", "", "$7.300"], ["Roll de pistacho con pastelera", "", "$7.000"], ["Roll de frambuesa con pastelera", "", "$7.000"], ["Croissant con pastelera", "", "$7.800"], ["Croissant con dulce de leche", "", "$7.800"], ["Croissant con nutella", "", "$8.500"]];
$('#full-menu').innerHTML=[['bebidas','Café',cafe,''],['especiales','Especiales',especiales,'Tamaño L'],['sin-cafe','Sin café',sinCafe,''],['te','Té',te,'Fríos o calientes'],['temporada','De temporada',temporada,'Tamaño L'],['pasteleria','Pastelería y laminados',pastryItems,''],['dulce','Dulce',dulce,'']].map(([id,title,items,note])=>`<details id="menu-${id}"><summary>${title}</summary>${note?`<p class="menu-note">${note}</p>`:''}${list(items)}</details>`).join('');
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
const cupLayers=[['café','#704637 0 100%','espresso'],['café + agua','#704637 0 35%,#c6d9db 35% 100%',''],['café + un toque de leche','#704637 0 72%,#f5dec2 72% 100%',''],['más café que leche','#704637 0 60%,#f5dec2 60% 100%',''],['café + leche, mitad y mitad','#704637 0 50%,#f5dec2 50% 100%',''],['más leche que café','#704637 0 25%,#f5dec2 25% 100%',''],['café + leche + chocolate','#50302e 0 18%,#704637 18% 58%,#f5dec2 58% 100%','']];
let coffeeActive=0;
const coffeeButtons=cafe.map((x,i)=>{const b=document.createElement('button');b.className='cup-option61';b.setAttribute('aria-label','Elegir '+(i===4?'Cappuccino':x[0]));b.innerHTML=`<span class="side-cup61 ${cupLayers[i][2]}" aria-hidden="true"><span class="liquid61" style="background:linear-gradient(to top,${cupLayers[i][1]})"></span></span><span class="cup-label61">${i===4?'Cappuccino':x[0]}</span>`;$('#coffee-options').append(b);b.addEventListener('click',()=>selectCoffee(i));return b;});
function selectCoffee(i){coffeeActive=(i+7)%7;coffeeButtons.forEach((b,j)=>{let d=j-coffeeActive;if(d>3)d-=7;if(d< -3)d+=7;const wrap=Math.abs(Number(b.dataset.position??d)-d)>1;b.dataset.position=d;b.style.transition=wrap||reduced.matches?'none':'';b.style.visibility=Math.abs(d)>1?'hidden':'visible';b.tabIndex=Math.abs(d)>1?-1:0;b.setAttribute('aria-hidden',String(Math.abs(d)>1));b.setAttribute('aria-pressed',String(d===0));b.style.transform=`translate(calc(-50% + ${d*132}px),${Math.abs(d)*25}px) scale(${d===0?1:.76})`;b.style.zIndex=d===0?3:1;});const x=cafe[coffeeActive];$('#selected-coffee').textContent=coffeeActive===4?'Cappuccino':x[0];$('#selected-description').textContent=x[1];$('#selected-price').textContent=x[2];$('#cup-legend').textContent=cupLayers[coffeeActive][0];}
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
