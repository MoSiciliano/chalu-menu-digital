'use strict';

/*
 * El orden en que se dibuja la carta, escrito en un solo lugar.
 *
 * Cada paso toca el HTML que dejó el anterior: el explorador cambia nombres
 * por botones, y el editorial lee las descripciones que escribió la carta.
 * Antes el orden dependía de los <script> del HTML y, si uno faltaba, los
 * demás seguían como si nada. Los archivos ahora solo se registran; corren
 * acá, y lo que falte o falle queda dicho en la consola.
 *
 * Cuando los datos vengan de la API, el `await` va en `arrancar`, antes del
 * bucle: ningún paso puede correr sin datos.
 */
const Carta = (() => {
  const ORDEN = ['carta', 'cookies', 'tortas', 'explorador', 'editorial', 'narrativa'];
  const pasos = new Map();

  function avisar(mensaje, error = '') {
    console.error(`Carta: ${mensaje}`, error);
  }

  function arrancar() {
    for (const nombre of ORDEN) {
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
  }

  // Los <script defer> ya corrieron todos cuando llega este evento.
  document.addEventListener('DOMContentLoaded', arrancar, { once: true });

  return { paso: (nombre, dibujar) => pasos.set(nombre, dibujar), avisar };
})();
