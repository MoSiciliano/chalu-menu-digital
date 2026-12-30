import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { Sucursal } from '../sucursales/sucursal.entity';

/**
 * Roles del presupuesto:
 *  - duena / encargada: gestionan todo, en ambos locales.
 *  - tablet: acceso compartido en la tablet de cada local. Solo puede
 *    cambiar la disponibilidad de SU sucursal. Nada más.
 */
export type RolUsuario = 'duena' | 'encargada' | 'tablet';

@Entity()
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column({ nullable: true })
  nombre?: string;

  @Column({ type: 'varchar', default: 'encargada' })
  rol: RolUsuario;

  /**
   * Obligatorio para rol 'tablet' — es la sucursal que ese acceso puede
   * tocar. Null para duena y encargada, que ven ambas.
   */
  @ManyToOne(() => Sucursal, { nullable: true, onDelete: 'SET NULL' })
  sucursal?: Sucursal | null;

  @ManyToOne(() => Negocio, { onDelete: 'CASCADE' })
  negocio: Negocio;

  /** Los tokens firmados antes de esto ya no sirven. Se mueve al cambiar la contraseña. */
  @Column({ type: 'timestamptz', nullable: true })
  sesionesDesde?: Date | null;

  @Column({ default: true })
  activo: boolean;
}
