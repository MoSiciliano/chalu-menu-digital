import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Categoria } from '../categorias/categoria.entity';
import { DiaSemana } from '../common/dias-semana';
import { DisponibilidadSucursal } from './disponibilidad-sucursal.entity';

export type Disponibilidad =
  // Está siempre que el local esté abierto.
  | 'siempre'
  // Solo ciertos días de la semana (usar diasDisponibles).
  | 'dias_especificos'
  // Depende del stock del día (ej. Tortas: "va variando cada día"),
  // no de un día fijo de la semana.
  | 'variable_stock';

@Entity('productos')
export class Producto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  /**
   * Nombre técnico, fijo desde que se crea y único en su categoría. Las
   * cartas cuelgan de acá sus dibujos (la taza del latte, el puntero de cada
   * cookie), así cambiar el nombre desde el panel no los rompe.
   */
  @Column({ type: 'varchar', nullable: true })
  clave?: string | null;

  @Column({ type: 'text', nullable: true })
  descripcion?: string;

  @Column({ default: 0 })
  orden: number;

  // --- Precio ---
  // La mayoría de los productos usan un único "precio". Los de
  // tamaño S/M/L (cafés) usan los tres precioS/M/L en su lugar y
  // dejan "precio" en null. Si no hay precio real confirmado todavía
  // (ej. Tortas), se deja precio null + precioPendiente = true: el
  // front tiene que mostrar "Precio pendiente", nunca inventar un
  // número ni ocultar el producto.
  @Column('numeric', { precision: 10, scale: 2, nullable: true })
  precio?: string | null;

  @Column('numeric', { precision: 10, scale: 2, nullable: true })
  precioS?: string | null;

  @Column('numeric', { precision: 10, scale: 2, nullable: true })
  precioM?: string | null;

  @Column('numeric', { precision: 10, scale: 2, nullable: true })
  precioL?: string | null;

  @Column({ default: false })
  precioPendiente: boolean;

  // --- Trazabilidad del precio ---
  // Muchos precios vienen del site viejo y pueden estar desactualizados.
  // Se cargan como ÚLTIMO VALOR CONOCIDO, nunca como verdad. Con esto el
  // panel puede listar "estos N precios no se tocan desde noviembre"
  // para que la dueña sepa qué revisar, en vez de acordarse de memoria.
  @Column({ default: false })
  precioConfirmado: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  precioActualizadoEn?: Date | null;

  // --- Disponibilidad ---
  // Ojo: esto es la REGLA, compartida entre sucursales. El estado
  // "se agotó hoy" es local y vive en DisponibilidadSucursal.
  @Column({ type: 'varchar', default: 'siempre' })
  disponibilidad: Disponibilidad;

  @Column('simple-array', { nullable: true })
  diasDisponibles?: DiaSemana[] | null;

  @Column({ type: 'text', nullable: true })
  notaDisponibilidad?: string;

  // --- Foto ---
  // fotoUrl y las que siguen son las que vinieron con el diseño.
  // Con tieneFotoReal en false, la carta la muestra como ilustrativa.
  // Sin fotoUrl, el producto va sin foto.
  @Column({ nullable: true })
  fotoUrl?: string;

  /** La foto subida desde el panel: su nombre en Cloudinary, "negocio/id". El archivo nunca está acá. */
  @Column({ type: 'varchar', nullable: true })
  fotoPublicId?: string | null;

  @Column({ type: 'text', nullable: true })
  fotoAlt?: string;

  @Column({ default: false })
  tieneFotoReal: boolean;

  /**
   * El object-position del recorte. Sin esto, 41 fotos del diseño aprobado
   * se recortan distinto de como están hoy — y el diseño ya está aprobado.
   */
  @Column({ nullable: true })
  fotoPosicion?: string;

  /**
   * Caso Espresso: el menú impreso dice "$4.300 / $4.800" sin decir a qué
   * tamaño corresponde cada uno. No se inventa: quedan los dos números
   * acá hasta que Lucía aclare si es S/M, simple/doble, o acá/para llevar.
   */
  @Column('simple-array', { nullable: true })
  preciosSinEtiquetar?: string[] | null;

  @Column({ default: true })
  activo: boolean;

  @ManyToOne(() => Categoria, (categoria) => categoria.productos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'categoriaId' })
  categoria: Categoria;

  @Column()
  categoriaId: string;

  @OneToMany(() => DisponibilidadSucursal, (d) => d.producto)
  disponibilidades: DisponibilidadSucursal[];
}
