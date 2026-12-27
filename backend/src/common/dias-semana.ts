// Días de la semana en español, en minúsculas y sin acentos, para usar como
// valores consistentes en diasDisponibles (Producto) y para calcular
// disponibilidad "hoy".

export const DIAS_SEMANA = [
  'domingo',
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number];

/** Día de la semana de hoy, en el mismo formato que DIAS_SEMANA. */
export function diaDeHoy(fecha: Date = new Date()): DiaSemana {
  return DIAS_SEMANA[fecha.getDay()];
}
