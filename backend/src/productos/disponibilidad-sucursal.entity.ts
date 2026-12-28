import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Producto } from './producto.entity';
import { Sucursal } from '../sucursales/sucursal.entity';

/**
 * El estado "se agotó" de UN producto en UNA sucursal.
 *
 * Importante: la REGLA de disponibilidad (siempre / días específicos /
 * stock variable) vive en Producto y es compartida entre sucursales.
 * Acá vive solo el estado del día, que es local: si en San Telmo se
 * acabaron las medialunas, en Wilde siguen estando.
 *
 * Que no exista fila para un par (producto, sucursal) significa
 * "disponible": no hace falta crear filas para todo el catálogo.
 */
@Entity()
@Index(['producto', 'sucursal'], { unique: true })
export class DisponibilidadSucursal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Producto, (p) => p.disponibilidades, { onDelete: 'CASCADE' })
  producto: Producto;

  @ManyToOne(() => Sucursal, (s) => s.disponibilidades, { onDelete: 'CASCADE' })
  sucursal: Sucursal;

  @Column({ default: false })
  agotado: boolean;

  /** Cuándo lo marcaron. Lo usa el restablecimiento diario. */
  @Column({ type: 'timestamptz', nullable: true })
  agotadoDesde?: Date;

  /** Nota corta visible en la carta de ese local. Ej: "vuelve el jueves" */
  @Column({ nullable: true })
  notaLocal?: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  actualizadoEn: Date;
}
