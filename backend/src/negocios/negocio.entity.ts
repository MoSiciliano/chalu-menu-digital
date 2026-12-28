import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Categoria } from '../categorias/categoria.entity';
import { Sucursal } from '../sucursales/sucursal.entity';

/**
 * Un negocio = un cliente. Chálu es el primero, pero el modelo está
 * pensado para servir a varias cafeterías desde el mismo backend.
 *
 * Un negocio tiene N sucursales con CATÁLOGO COMPARTIDO: los precios,
 * productos y combos son los mismos en todas; lo único local es si algo
 * se agotó hoy (ver DisponibilidadSucursal).
 */
@Entity('negocios')
export class Negocio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  instagram?: string;

  @Column({ nullable: true })
  direccion?: string;

  @Column({ nullable: true })
  horario?: string;

  // --- Restablecimiento diario de disponibilidad ---
  // El presupuesto lo promete "configurable": a la hora indicada se
  // limpian los "agotado" de todas las sucursales, para que el local
  // arranque el día con la carta entera y nadie tenga que destildar
  // producto por producto.
  @Column({ default: true })
  resetDiarioActivo: boolean;

  /** "HH:MM" en la zona horaria del negocio. */
  @Column({ type: 'varchar', length: 5, default: '07:00' })
  resetDiarioHora: string;

  @Column({ default: 'America/Argentina/Buenos_Aires' })
  zonaHoraria: string;

  @OneToMany(() => Sucursal, (sucursal) => sucursal.negocio)
  sucursales: Sucursal[];

  @OneToMany(() => Categoria, (categoria) => categoria.negocio)
  categorias: Categoria[];
}
