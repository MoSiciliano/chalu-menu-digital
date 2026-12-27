import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Categoria } from '../categorias/categoria.entity';

/**
 * Pensado para que el día de mañana este mismo backend sirva el menú de
 * otro local (objetivo declarado: convertir esto en un producto para
 * cualquier cafetería). Hoy, en v1, existe una sola fila (Chalu) y nada
 * del resto del código filtra por negocio todavía — pero el modelo ya está,
 * así que activarlo multi-cliente no implica rehacer el esquema.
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

  @OneToMany(() => Categoria, (categoria) => categoria.negocio)
  categorias: Categoria[];
}
