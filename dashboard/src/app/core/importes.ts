import { Pipe, PipeTransform } from '@angular/core';

const formato = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function pesos(valor: string | number): string {
  const n = Number(valor);
  // Centavos: o ninguno o los dos. "$ 5.500,5" no es un precio.
  return `$\u00a0${Number.isInteger(n) ? formato.format(n) : n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

@Pipe({ name: 'pesos', standalone: true })
export class PesosPipe implements PipeTransform {
  transform(valor: string | number): string {
    return pesos(valor);
  }
}

/**
 * Lo que escribe una persona → lo que guarda la API.
 * "7.900", "$7900" y "7900" son lo mismo; "7.900,50" lleva centavos.
 * null = vacío. undefined = no se entiende, y entonces no se guarda nada.
 */
export function leerImporte(texto: string): string | null | undefined {
  const t = texto.replace(/[$\s]/g, '');
  if (!t) return null;
  const partes = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(t);
  if (!partes) return undefined;
  const entero = partes[1].replace(/\./g, '');
  if (entero.length > 8 || Number(entero) === 0) return undefined;
  return partes[2] ? `${entero}.${partes[2]}` : entero;
}

/** Al revés, para mostrarlo en el campo: "7900.50" → "7.900,50". */
export function escribirImporte(valor: string | null): string {
  return valor === null ? '' : pesos(valor).slice(2);
}

/** "Café de filtro" → "cafe-de-filtro" */
export function aSlug(nombre: string): string {
  return nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '');
}
