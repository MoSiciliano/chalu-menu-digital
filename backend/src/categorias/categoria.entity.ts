import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { Producto } from '../productos/producto.entity';

export type Recorrido = 'para_comer' | 'para_tomar_algo' | 'combos';

@Entity('categorias')
@Unique(['negocio', 'slug'])
export class Categoria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nombre: string;

  /** Único dentro del negocio: dos clientes pueden tener su "cafe". */
  @Column()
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

  // --- Jerarquía ---
  // El menú real tiene tres niveles en dos ramas:
  //   Salado > De cocina > Prensados     Dulce > Pastelería > Cookies
  // Con un campo plano se perdían justo "Salado" y "Dulce", que son los
  // dos botones de la entrada bifurcada. Por eso es un árbol.
  @ManyToOne(() => Categoria, (c) => c.hijas, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'padreId' })
  padre?: Categoria | null;

  @Column({ nullable: true })
  padreId?: string | null;

  @OneToMany(() => Categoria, (c) => c.padre)
  hijas: Categoria[];

  // --- Franja horaria ---
  // Desayunos 7:30-11, Almuerzos 12-16. Antes esto vivía como texto suelto
  // dentro de avisoDisponibilidad, que es justo el problema del que
  // estamos saliendo: así no se puede filtrar "qué puedo pedir ahora".
  @Column({ type: 'varchar', length: 5, nullable: true })
  desdeHora?: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  hastaHora?: string | null;

  /** Para los casos que no son una franja, como "todo el día". */
  @Column({ nullable: true })
  notaHorario?: string;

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
