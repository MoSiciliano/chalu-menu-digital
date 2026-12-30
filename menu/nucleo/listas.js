'use strict';

/*
 * Llena el HTML con los datos. Lo que entiende:
 *
 *   data-categoria="te"       una lista: una fila por producto de esa categoría
 *     data-forma="tamanos"    ídem, pero tabla con columnas S / M / L
 *     data-detalle="clase"    clase del <p> de la descripción
 *   data-nombre="te"          el nombre de la categoría
 *   data-aviso="te"           su aviso ("Tamaño L"); si no tiene, se esconde
 *   data-bloque               se esconde si todas sus listas quedaron vacías
 *   <template data-nueva="para_comer" data-destino="#x">
 *                             molde para las categorías que la página no
 *                             conoce: algo creado en el panel nunca se pierde
 *
 * Todo entra con textContent: un nombre con HTML se ve, no se ejecuta.
 */
(() => {
  const DIAS = { miercoles: 'miércoles', sabado: 'sábado' };
  const dia = (d) => DIAS[d] ?? d;
  const productoDeFila = new WeakMap();

  /** Centavos enteros → "$5.200". */
  function pesos(centavos) {
    const [entero, decimal] = (centavos / 100).toFixed(2).split('.');
    return '$' + entero.replace(/\B(?=(\d{3})+$)/g, '.') + (decimal === '00' ? '' : ',' + decimal);
  }

  function nota(p) {
    if (p.motivoNoDisponible !== 'otro_dia') return 'se acabó';
    return p.vuelve ? `vuelve el ${dia(p.vuelve)}` : 'hoy no hay';
  }

  /** Lo que va en el lugar del precio. Sin precio confirmado, lo dice. */
  function precio(p) {
    const { unico, S, M, L, sinEtiquetar, pendiente } = p.precios;
    if (!p.disponible) return nota(p);
    if (pendiente) return 'Precio pendiente';
    if (sinEtiquetar) return sinEtiquetar.map(pesos).join(' / ');
    if (unico !== null) return pesos(unico);
    return Object.entries({ S, M, L }).filter(([, v]) => v !== null).map(([t, v]) => `${t} ${pesos(v)}`).join(' · ');
  }

  function nodo(etiqueta, texto = '', clase = '') {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    n.textContent = texto;
    return n;
  }

  /** Escribe el precio, o la nota a mano si hoy no hay. */
  function ponerPrecio(lugar, p) {
    lugar.textContent = precio(p);
    lugar.classList.toggle('nota-no-hay', !p.disponible);
    return lugar;
  }

  /**
   * Pone la foto en un <img>: el celu elige la medida que le sirve y la baja
   * recién cuando está por verse. `ancho` es lo que ocupa en pantalla.
   */
  function ponerFoto(img, foto, ancho = '100vw') {
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = foto.alt;
    img.style.objectPosition = foto.posicion ?? 'center';
    // Antes que src: si no, algunos navegadores bajan dos.
    if (foto.srcset) {
      img.sizes = `auto, ${ancho}`;
      img.srcset = foto.srcset;
    }
    img.src = foto.url;
  }

  function fila(p, claseDetalle) {
    const li = nodo('li');
    li.dataset.product = p.clave;
    li.append(nodo('span', p.nombre), ponerPrecio(nodo('strong'), p));
    for (const texto of [p.descripcion, p.notaDisponibilidad]) if (texto) li.append(nodo('p', texto, claseDetalle));
    productoDeFila.set(li, p);
    return li;
  }

  function tablaDeTamanos(c, titulo) {
    const tabla = nodo('table');
    tabla.append(nodo('caption', titulo, 'sr-only'));
    const cabeza = tabla.createTHead().insertRow();
    for (const t of [c.nombre, 'S', 'M', 'L']) cabeza.append(Object.assign(nodo('th', t), { scope: 'col' }));
    const cuerpo = tabla.createTBody();
    for (const p of c.productos) {
      const tr = cuerpo.insertRow();
      tr.append(Object.assign(nodo('th', p.nombre), { scope: 'row' }));
      const { S, M, L, sinEtiquetar } = p.precios;
      const porTamano = p.disponible && [S, M, L].some((v) => v !== null);
      if (porTamano) {
        for (const v of [S, M, L]) tr.append(nodo('td', v === null ? '—' : pesos(v)));
        continue;
      }
      const td = Object.assign(nodo('td'), { colSpan: 3 });
      if (p.disponible) td.textContent = precio(p);
      else td.append(ponerPrecio(nodo('span'), p));
      if (p.disponible && sinEtiquetar) td.append(nodo('small', 'Dos opciones · consultá tamaño', 'espresso-note'));
      tr.append(td);
    }
    return tabla;
  }

  const todas = (selector) => document.querySelectorAll(selector);

  /** Devuelve las categorías que la página no esperaba, ya dibujadas. */
  function agregarNuevas() {
    const conocidas = new Set([...todas('[data-categoria]')].map((n) => n.dataset.categoria));
    const nuevas = Carta.categorias.filter((c) => c.productos.length && !conocidas.has(c.slug));
    return nuevas.filter((c) => {
      const molde = document.querySelector(`template[data-nueva="${CSS.escape(c.recorrido ?? '')}"]`) ?? document.querySelector('template[data-nueva]');
      const destino = molde && document.querySelector(molde.dataset.destino);
      if (!destino) {
        Carta.avisar(`la categoría "${c.slug}" no tiene dónde mostrarse`);
        return false;
      }
      const copia = molde.content.firstElementChild.cloneNode(true);
      copia.id = `categoria-${c.slug}`;
      for (const que of ['nombre', 'aviso', 'categoria']) {
        for (const n of copia.querySelectorAll(`[data-${que}]`)) n.dataset[que] = c.slug;
      }
      destino.append(copia);
      return true;
    });
  }

  Carta.paso('listas', () => {
    const porSlug = new Map(Carta.categorias.map((c) => [c.slug, c]));
    Carta.categoria = (slug) => porSlug.get(slug) ?? { slug, nombre: '', avisoDisponibilidad: null, productos: [] };
    Carta.nuevas = agregarNuevas();

    for (const lista of todas('[data-categoria]')) {
      const c = Carta.categoria(lista.dataset.categoria);
      if (lista.dataset.forma === 'tamanos') lista.replaceChildren(tablaDeTamanos(c, lista.dataset.titulo));
      else lista.replaceChildren(...c.productos.map((p) => fila(p, lista.dataset.detalle)));
      lista.hidden = !c.productos.length;
    }
    for (const n of todas('[data-nombre]')) {
      const c = Carta.categoria(n.dataset.nombre);
      n.textContent = c.nombre;
      n.hidden = !c.productos.length;
    }
    for (const n of todas('[data-aviso]')) {
      n.textContent = Carta.categoria(n.dataset.aviso).avisoDisponibilidad ?? '';
      n.hidden = !n.textContent;
    }
    for (const n of todas('[data-bloque]')) n.hidden = !n.querySelector('[data-categoria]:not([hidden])');
  });

  Object.assign(Carta, { pesos, precio, ponerPrecio, ponerFoto, dia, producto: (li) => productoDeFila.get(li) });
})();
