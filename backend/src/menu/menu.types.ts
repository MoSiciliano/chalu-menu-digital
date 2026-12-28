import { DiaSemana } from '../common/dias-semana';

/** Por qué algo no está hoy. El front lo usa para el texto del cartelito. */
export type MotivoNoDisponible = 'agotado_hoy' | 'otro_dia' | 'sin_stock';

export interface PreciosPublicos {
  /** En centavos. null = no hay precio confirmado. */
  unico: number | null;
  S: number | null;
  M: number | null;
  L: number | null;
  /** true = mostrar "Precio pendiente", nunca inventar un número. */
  pendiente: boolean;
}

export interface ProductoPublico {
  id: string;
  nombre: string;
  descripcion: string | null;
  precios: PreciosPublicos;
  foto: { url: string; alt: string } | null;
  /**
   * REGLA DEL PRODUCTO: un producto no disponible NO se saca de la carta.
   * Viaja igual, con disponible=false, y el front lo marca. El cliente
   * quiere saber que existe aunque hoy no esté.
   */
  disponible: boolean;
  motivoNoDisponible: MotivoNoDisponible | null;
  notaDisponibilidad: string | null;
  diasDisponibles: DiaSemana[] | null;
}

export interface CategoriaPublica {
  id: string;
  nombre: string;
  slug: string;
  recorrido: string | null;
  grupo: string | null;
  avisoDisponibilidad: string | null;
  productos: ProductoPublico[];
}

export interface ComboPublico {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  precio: number | null;
  precioPendiente: boolean;
  franja: { desde: string; hasta: string } | null;
  enFranjaAhora: boolean;
  items: { nombre: string; cantidad: number }[];
}

export interface MenuPublico {
  negocio: { nombre: string; slug: string; instagram: string | null };
  sucursal: { id: string; nombre: string; slug: string; direccion: string | null; horario: string | null } | null;
  generadoEn: string;
  categorias: CategoriaPublica[];
  combos: ComboPublico[];
}
