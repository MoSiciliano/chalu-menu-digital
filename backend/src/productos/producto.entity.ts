import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Categoria } from '../categorias/categoria.entity';
import { DiaSemana } from '../common/dias-semana';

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

  // --- Disponibilidad ---
  @Column({ type: 'varchar', default: 'siempre' })
  disponibilidad: Disponibilidad;

  @Column('simple-array', { nullable: true })
  diasDisponibles?: DiaSemana[] | null;

  @Column({ type: 'text', nullable: true })
  notaDisponibilidad?: string;

  // --- Foto ---
  // Mientras tieneFotoReal sea false, el front muestra un placeholder
  // prolijo (bloque con color de marca) en vez de romper el layout
  // esperando una imagen que todavía no llegó.
  @Column({ nullable: true })
  fotoUrl?: string;

  @Column({ default: false })
  tieneFotoReal: boolean;

  @Column({ default: true })
  activo: boolean;

  @ManyToOne(() => Categoria, (categoria) => categoria.productos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'categoriaId' })
  categoria: Categoria;

  @Column()
  categoriaId: string;
}
