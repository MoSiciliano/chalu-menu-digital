import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { ComboItem } from './combo-item.entity';
import { DiaSemana } from '../common/dias-semana';

/**
 * Un combo es un paquete con precio propio y cerrado: si sube el
 * capuccino, el precio del combo NO sube solo. Pero lo que el combo
 * dice que incluye sí sigue al día, porque referencia productos
 * (ver ComboItem) en vez de repetir los nombres escritos a mano.
 *
 * En Chálu: Desayunos (7:30-11) y Brunch para dos.
 */
@Entity()
@Unique(['negocio', 'slug'])
export class Combo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  /** Único dentro del negocio: dos clientes pueden tener el mismo. */
  @Column()
  slug: string;

  @Column({ nullable: true })
  descripcion?: string;

  @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
  precio?: number;

  @Column({ default: false })
  precioPendiente: boolean;

  /** Franja horaria, formato "HH:MM". Null = todo el día. */
  @Column({ type: 'varchar', length: 5, nullable: true })
  desdeHora?: string;

  @Column({ type: 'varchar', length: 5, nullable: true })
  hastaHora?: string;

  @Column({ type: 'simple-array', nullable: true })
  diasDisponibles?: DiaSemana[];

  @Column({ default: 0 })
  orden: number;

  @Column({ default: true })
  activo: boolean;

  @ManyToOne(() => Negocio, { onDelete: 'CASCADE' })
  negocio: Negocio;

  @OneToMany(() => ComboItem, (i) => i.combo, { cascade: true })
  items: ComboItem[];
}
