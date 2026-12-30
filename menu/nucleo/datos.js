'use strict';

/*
 * Trae la carta de UN negocio, el que declara la página. El negocio nunca
 * sale de la URL: si no, cualquiera mostraría otra carta con esta fachada.
 * La sucursal sí: es lo que trae el QR de cada mesa.
 */
Carta.datos = (() => {
  const ESPERA_MS = 8000;

  async function traer(api, negocio, sucursal) {
    const consulta = new URLSearchParams({ negocio, ...(sucursal ? { sucursal } : {}) });
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), ESPERA_MS);
    try {
      const r = await fetch(`${api}/menu?${consulta}`, { signal: corte.signal, credentials: 'omit' });
      if (!r.ok) throw Object.assign(new Error(`la API respondió ${r.status}`), { status: r.status });
      const carta = await r.json();
      if (!Array.isArray(carta.categorias) || !Array.isArray(carta.combos)) throw new Error('la respuesta no es una carta');
      return carta;
    } finally {
      clearTimeout(reloj);
    }
  }

  async function pedir({ api, negocio, sucursal }) {
    const lugar = `carta:${negocio}:${sucursal ?? ''}`;
    try {
      const carta = await traer(api, negocio, sucursal);
      try { localStorage.setItem(lugar, JSON.stringify(carta)); } catch { /* sin lugar o en privado */ }
      return { carta, guardada: false };
    } catch (error) {
      // Un QR viejo, de una sucursal que ya no está: la carta igual se ve.
      if (error.status === 404 && sucursal) {
        Carta.avisar(`no existe la sucursal "${sucursal}"`);
        return pedir({ api, negocio, sucursal: null });
      }
      // Sin internet o con la API caída, mejor la última que se vio que nada.
      try {
        const carta = JSON.parse(localStorage.getItem(lugar));
        if (carta) return { carta, guardada: true };
      } catch { /* sigue el error original */ }
      throw error;
    }
  }

  return { pedir };
})();
