import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { DisponibilidadSucursal } from '../productos/disponibilidad-sucursal.entity';

/**
 * Una sucursal del negocio. Chálu tiene dos (San Telmo y Wilde) y el
 * presupuesto promete: catálogo compartido, disponibilidad por local.
 * El QR de cada mesa apunta a /menu?sucursal=<slug>.
 */
@Entity()
@Unique(['negocio', 'slug'])
export class Sucursal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  /** Va en la URL del QR: san-telmo, wilde. Único dentro del negocio. */
  @Column()
  slug: string;

  @Column({ nullable: true })
  direccion?: string;

  @Column({ nullable: true })
  horario?: string;

  @Column({ default: 0 })
  orden: number;

  @Column({ default: true })
  activa: boolean;

  @ManyToOne(() => Negocio, (n) => n.sucursales, { onDelete: 'CASCADE' })
  negocio: Negocio;

  @OneToMany(() => DisponibilidadSucursal, (d) => d.sucursal)
  disponibilidades: DisponibilidadSucursal[];
}
