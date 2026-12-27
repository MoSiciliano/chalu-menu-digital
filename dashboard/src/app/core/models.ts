export type Recorrido = 'para_comer' | 'para_tomar_algo';
export type Disponibilidad = 'siempre' | 'dias_especificos' | 'variable_stock';

export interface Negocio {
  id: string;
  nombre: string;
  slug: string;
  instagram?: string;
  direccion?: string;
  horario?: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  slug: string;
  recorrido: Recorrido | null;
  grupo: string | null;
  orden: number;
  avisoDisponibilidad?: string;
  activa: boolean;
  negocioId: string;
  productos?: Producto[];
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  precio?: string | null;
  precioS?: string | null;
  precioM?: string | null;
  precioL?: string | null;
  precioPendiente: boolean;
  disponibilidad: Disponibilidad;
  diasDisponibles?: string[] | null;
  notaDisponibilidad?: string;
  fotoUrl?: string;
  tieneFotoReal: boolean;
  activo: boolean;
  categoriaId: string;
}

export const DIAS_SEMANA = [
  'domingo',
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
] as const;
