'use strict';

/*
 * El núcleo de cualquier carta. No sabe nada de Chálu.
 *
 * La página dice quién es y qué dibuja en el <body>:
 *
 *   <body data-negocio="chalu" data-api="https://api.ejemplo.com"
 *         data-pasos="listas carta cookies">
 *
 * Pide los datos (datos.js) y corre los pasos en ese orden: cada uno toca el
 * HTML que dejó el anterior. Los archivos solo se registran con Carta.paso();
 * lo que falte o falle queda dicho en la consola y no frena al resto.
 *
 * Mientras tanto, <html data-carta> vale "cargando", "lista" o "error".
 */
const Carta = (() => {
  const pasos = new Map();
  let tocado;

  function avisar(mensaje, error = '') {
    console.error(`Carta: ${mensaje}`, error);
  }

  const estado = (valor) => { document.documentElement.dataset.carta = valor; };

  /** Un cartel corto en [data-cartel]. Con `accion`, suma un botón. */
  function cartel(texto, accion) {
    const lugar = document.querySelector('[data-cartel]');
    lugar.replaceChildren();
    lugar.hidden = !texto;
    if (!texto) return;
    const p = document.createElement('p');
    p.textContent = texto;
    lugar.append(p);
    if (!accion) return;
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = accion.texto;
    boton.addEventListener('click', accion.hacer);
    lugar.append(boton);
  }

  // Un toque antes de que lleguen los datos no se pierde: se repite después.
  function recordarToque(evento) {
    const boton = evento.target.closest('button');
    if (boton && !boton.closest('[data-cartel]')) tocado = boton;
  }

  async function arrancar() {
    const { negocio, pasos: orden } = document.body.dataset;
    estado('cargando');
    cartel('');
    const demora = setTimeout(() => cartel('Trayendo la carta…'), 1200);
    try {
      const { carta, guardada } = await Carta.datos.pedir({
        api: document.body.dataset.api, negocio, sucursal: new URLSearchParams(location.search).get('sucursal'),
      });
      Object.assign(Carta, carta);
      clearTimeout(demora);
      cartel(guardada ? 'Sin conexión: ves la última carta que abriste. Confirmá precios en el local.' : '');
    } catch (error) {
      clearTimeout(demora);
      avisar('no llegaron los datos', error);
      estado('error');
      cartel('No pudimos traer la carta.', { texto: 'Probar de nuevo', hacer: arrancar });
      return;
    }
    // Visible antes de dibujar: hay pasos que miden lo que está en pantalla.
    estado('lista');
    for (const nombre of orden.split(/\s+/)) {
      const dibujar = pasos.get(nombre);
      if (!dibujar) {
        avisar(`falta el paso "${nombre}"`);
        continue;
      }
      try {
        dibujar();
      } catch (error) {
        avisar(`falló el paso "${nombre}"`, error);
      }
    }
    document.removeEventListener('click', recordarToque, true);
    tocado?.click();
  }

  document.addEventListener('click', recordarToque, true);
  // Los <script defer> ya corrieron todos cuando llega este evento.
  document.addEventListener('DOMContentLoaded', arrancar, { once: true });

  return { paso: (nombre, dibujar) => pasos.set(nombre, dibujar), avisar };
})();
