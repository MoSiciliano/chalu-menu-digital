export type Rol = 'duena' | 'encargada' | 'tablet';
export type Recorrido = 'para_comer' | 'para_tomar_algo' | 'combos';
export type ReglaDisponibilidad = 'siempre' | 'dias_especificos' | 'variable_stock';

export const DIAS = [
  { valor: 'lunes', nombre: 'Lunes' },
  { valor: 'martes', nombre: 'Martes' },
  { valor: 'miercoles', nombre: 'Miércoles' },
  { valor: 'jueves', nombre: 'Jueves' },
  { valor: 'viernes', nombre: 'Viernes' },
  { valor: 'sabado', nombre: 'Sábado' },
  { valor: 'domingo', nombre: 'Domingo' },
];

export interface Sesion {
  token: string;
  usuario: { nombre: string | null; email: string; rol: Rol; sucursal: { id: string; nombre: string } | null };
}

export interface Negocio {
  id: string;
  nombre: string;
  slug: string;
  resetDiarioActivo: boolean;
  resetDiarioHora: string;
}

export interface Sucursal {
  id: string;
  nombre: string;
  slug: string;
  direccion: string | null;
  horario: string | null;
  orden: number;
  activa: boolean;
}

export interface Categoria {
  id: string;
  nombre: string;
  slug: string;
  recorrido: Recorrido | null;
  grupo: string | null;
  orden: number;
  avisoDisponibilidad: string | null;
  activa: boolean;
  productos?: Producto[];
}

export interface Foto {
  url: string;
  /** Vino con el diseño y no es de este producto. */
  ilustrativa: boolean;
}

/** Los importes viajan como string decimal: "7600.00". */
export interface Producto {
  id: string;
  nombre: string;
  descripcion: string | null;
  orden: number;
  precio: string | null;
  precioS: string | null;
  precioM: string | null;
  precioL: string | null;
  precioPendiente: boolean;
  precioConfirmado: boolean;
  preciosSinEtiquetar: string[] | null;
  disponibilidad: ReglaDisponibilidad;
  diasDisponibles: string[] | null;
  notaDisponibilidad: string | null;
  activo: boolean;
  categoriaId: string;
  foto: Foto | null;
}

export interface ComboItem {
  producto: { id: string; nombre: string } | null;
  textoLibre: string | null;
  cantidad: number;
  orden: number;
}

export interface Combo {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string | null;
  precio: string | null;
  precioPendiente: boolean;
  desdeHora: string | null;
  hastaHora: string | null;
  diasDisponibles: string[] | null;
  activo: boolean;
  orden: number;
  items: ComboItem[];
}

export interface Usuario {
  id: string;
  email: string;
  nombre: string | null;
  rol: Rol;
  activo: boolean;
  sucursal: { id: string; nombre: string } | null;
}

export interface CartaDeSucursal {
  sucursal: { id: string; nombre: string };
  categorias: {
    id: string;
    nombre: string;
    grupo: string | null;
    productos: { id: string; nombre: string; agotado: boolean; agotadoDesde: string | null }[];
  }[];
}

export interface ResultadoAumento {
  simulado: boolean;
  productosAfectados: number;
  cambios: { id: string; nombre: string; antes: Record<string, number>; despues: Record<string, number> }[];
}
