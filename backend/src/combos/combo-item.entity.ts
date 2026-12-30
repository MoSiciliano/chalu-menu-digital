import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Combo } from './combo.entity';
import { Producto } from '../productos/producto.entity';

/**
 * Lo que trae un combo. Preferimos referenciar un Producto real para
 * que el combo no quede desactualizado cuando cambia un nombre.
 * `textoLibre` queda para lo que no es un producto del catálogo
 * ("infusión a elección", "jugo del día").
 */
@Entity()
export class ComboItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Combo, (c) => c.items, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  combo: Combo;

  @ManyToOne(() => Producto, { nullable: true, onDelete: 'SET NULL' })
  producto?: Producto | null;

  @Column({ nullable: true })
  textoLibre?: string;

  @Column({ default: 1 })
  cantidad: number;

  @Column({ default: 0 })
  orden: number;
}
