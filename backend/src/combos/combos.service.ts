import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, FindOptionsRelations, In, Repository } from 'typeorm';
import { Combo } from './combo.entity';
import { ComboItemDto } from './dto/combo.dto';
import { Producto } from '../productos/producto.entity';
import { BaseTenantService } from '../common/tenant/base-tenant.service';
import { UsuarioActual } from '../common/tenant/usuario-actual';

type DatosCombo = DeepPartial<Combo> & { items?: ComboItemDto[] };

@Injectable()
export class CombosService extends BaseTenantService<Combo> {
  constructor(
    @InjectRepository(Combo) repo: Repository<Combo>,
    @InjectRepository(Producto) private readonly productos: Repository<Producto>,
  ) {
    super(repo, 'negocio', 'Combo');
  }

  protected relacionesPorDefecto(): FindOptionsRelations<Combo> {
    return { items: { producto: true } };
  }

  async create(u: UsuarioActual, datos: DatosCombo): Promise<Combo> {
    const combo = await super.create(u, await this.conProductosPropios(u, datos));
    return this.findOne(u, combo.id);
  }

  async update(u: UsuarioActual, id: string, datos: DatosCombo): Promise<Combo> {
    await super.update(u, id, await this.conProductosPropios(u, datos));
    return this.findOne(u, id);
  }

  /** Cambia cada productoId por su producto, comprobando que sea de este negocio. */
  private async conProductosPropios(u: UsuarioActual, { items, ...resto }: DatosCombo): Promise<DeepPartial<Combo>> {
    if (!items) return resto;
    const ids = [...new Set(items.flatMap((i) => (i.productoId ? [i.productoId] : [])))];
    const propios = await this.productos.count({
      where: { id: In(ids), categoria: { negocio: { id: u.negocioId } } },
    });
    if (propios !== ids.length) throw new NotFoundException('Producto no encontrado');
    return {
      ...resto,
      items: items.map(({ productoId, ...item }, orden) => ({
        orden,
        ...item,
        producto: productoId ? { id: productoId } : null,
      })),
    } as DeepPartial<Combo>;
  }
}
