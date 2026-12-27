import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { Producto } from '../productos/producto.entity';

export type Recorrido = 'para_comer' | 'para_tomar_algo';

@Entity('categorias')
export class Categoria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  @Column({ unique: true })
  slug: string;

  /**
   * A qué mitad del recorrido bifurcado pertenece ("¿Por dónde empezás?
   * Para comer / Para tomar algo"), según la arquitectura ya definida
   * para Chalu. Una categoría nueva de otro negocio puede no usar esto
   * (queda null) sin romper nada.
   */
  @Column({ type: 'varchar', nullable: true })
  recorrido?: Recorrido | null;

  /**
   * Agrupador liviano para categorías que se muestran juntas en el menú
   * (ej: "Pastelería y laminados" agrupa a Cookies/Tortas/Laminados/
   * Salado/Pan) sin necesidad de un árbol de categorías anidadas.
   */
  @Column({ nullable: true })
  grupo?: string;

  /** Orden de aparición dentro de su recorrido/grupo. */
  @Column({ default: 0 })
  orden: number;

  /**
   * Texto libre de disponibilidad a nivel categoría, ej. "Los fines de
   * semana sacamos especiales — consultá y no te los pierdas" o
   * "El stock va variando cada día, acercate a nuestra heladera".
   */
  @Column({ type: 'text', nullable: true })
  avisoDisponibilidad?: string;

  @Column({ default: true })
  activa: boolean;

  @ManyToOne(() => Negocio, (negocio) => negocio.categorias, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'negocioId' })
  negocio: Negocio;

  @Column()
  negocioId: string;

  @OneToMany(() => Producto, (producto) => producto.categoria)
  productos: Producto[];
}
