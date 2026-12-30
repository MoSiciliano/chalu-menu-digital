import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Producto } from './producto.entity';
import { Categoria } from '../categorias/categoria.entity';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { AumentoMasivoDto } from './dto/aumento-masivo.dto';

/**
 * Producto no cuelga del negocio directamente: cuelga de una Categoría,
 * que sí es del negocio. Así que el acotado de tenant se hace siempre a
 * través de la categoría, nunca confiando en lo que mande el cliente.
 */
@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto) private readonly repo: Repository<Producto>,
    @InjectRepository(Categoria) private readonly categorias: Repository<Categoria>,
  ) {}

  /** Verifica que la categoría sea de ESTE negocio antes de tocar nada. */
  private async categoriaDelNegocio(u: UsuarioActual, categoriaId: string): Promise<Categoria> {
    const cat = await this.categorias.findOne({
      where: { id: categoriaId, negocio: { id: u.negocioId } },
    });
    if (!cat) throw new NotFoundException('Esa categoría no es de este negocio');
    return cat;
  }

  async findAll(u: UsuarioActual, categoriaId?: string): Promise<Producto[]> {
    return this.repo.find({
      where: {
        categoria: { negocio: { id: u.negocioId }, ...(categoriaId ? { id: categoriaId } : {}) },
      },
      relations: { categoria: true },
      order: { orden: 'ASC' },
    });
  }

  async findOne(u: UsuarioActual, id: string): Promise<Producto> {
    const p = await this.repo.findOne({
      where: { id, categoria: { negocio: { id: u.negocioId } } },
      relations: { categoria: true },
    });
    if (!p) throw new NotFoundException('Producto no encontrado');
    return p;
  }

  async create(u: UsuarioActual, dto: any): Promise<Producto> {
    await this.categoriaDelNegocio(u, dto.categoriaId);
    const p = this.repo.create({
      ...dto,
      precioActualizadoEn: this.tocaPrecio(dto) ? new Date() : null,
    } as any);
    return this.repo.save(p as any);
  }

  async update(u: UsuarioActual, id: string, dto: any): Promise<Producto> {
    const p = await this.findOne(u, id);
    if (dto.categoriaId && dto.categoriaId !== p.categoriaId) {
      // La relación cargada le gana al id suelto: hay que cambiar las dos.
      p.categoria = await this.categoriaDelNegocio(u, dto.categoriaId);
    }
    if (this.tocaPrecio(dto)) {
      dto.precioActualizadoEn = new Date();
      // Si una persona editó el precio a mano, queda confirmado.
      if (dto.precioConfirmado === undefined) dto.precioConfirmado = true;
    }
    Object.assign(p, dto);
    return this.repo.save(p);
  }

  async remove(u: UsuarioActual, id: string): Promise<void> {
    const p = await this.findOne(u, id);
    await this.repo.remove(p);
  }

  private tocaPrecio(dto: any): boolean {
    return ['precio', 'precioS', 'precioM', 'precioL'].some((k) => dto[k] !== undefined);
  }

  /** Precios que hace mucho que nadie confirma. Para el aviso del panel. */
  async sinConfirmar(u: UsuarioActual): Promise<Producto[]> {
    return this.repo.find({
      where: { categoria: { negocio: { id: u.negocioId } }, precioConfirmado: false },
      relations: { categoria: true },
      order: { orden: 'ASC' },
    });
  }

  /**
   * "Subir todos los cafés un 12%." Con la inflación esta es LA operación
   * del panel: si hay que editar 40 productos de a uno, no se usa.
   */
  async aumentoMasivo(u: UsuarioActual, dto: AumentoMasivoDto) {
    if (dto.categoriaIds?.length) {
      const propias = await this.categorias.count({
        where: { id: In(dto.categoriaIds), negocio: { id: u.negocioId } },
      });
      if (propias !== dto.categoriaIds.length) {
        throw new BadRequestException('Alguna de esas categorías no es de este negocio');
      }
    }

    const productos = await this.repo.find({
      where: {
        categoria: {
          negocio: { id: u.negocioId },
          ...(dto.categoriaIds?.length ? { id: In(dto.categoriaIds) } : {}),
        },
      },
      relations: { categoria: true },
    });

    const factor = 1 + dto.porcentaje / 100;
    const campos: (keyof Producto)[] = ['precio', 'precioS', 'precioM', 'precioL'];
    const cambios: { id: string; nombre: string; antes: Record<string, number>; despues: Record<string, number> }[] = [];

    for (const p of productos) {
      const antes: Record<string, number> = {};
      const despues: Record<string, number> = {};
      let tocado = false;

      for (const campo of campos) {
        const actual = p[campo] as unknown as string | null;
        if (actual === null || actual === undefined) continue;
        const n = Number(actual);
        if (!Number.isFinite(n) || n === 0) continue;
        const nuevo = this.redondear(n * factor, dto.redondearA ?? 0);
        antes[campo] = n;
        despues[campo] = nuevo;
        if (!dto.simular) (p as any)[campo] = nuevo;
        tocado = true;
      }

      if (tocado) {
        cambios.push({ id: p.id, nombre: p.nombre, antes, despues });
        if (!dto.simular) {
          p.precioActualizadoEn = new Date();
          p.precioConfirmado = true;
        }
      }
    }

    if (!dto.simular && cambios.length) {
      await this.repo.save(productos.filter((p) => cambios.some((c) => c.id === p.id)));
    }

    return {
      simulado: !!dto.simular,
      porcentaje: dto.porcentaje,
      productosAfectados: cambios.length,
      cambios,
    };
  }

  private redondear(valor: number, a: number): number {
    if (!a) return Math.round(valor * 100) / 100;
    return Math.round(valor / a) * a;
  }
}
