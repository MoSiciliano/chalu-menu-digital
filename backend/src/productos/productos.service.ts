import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Producto } from './producto.entity';
import { Categoria } from '../categorias/categoria.entity';
import { aSlug } from '../common/slug';
import { CloudinaryService } from '../fotos/cloudinary.service';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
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
    private readonly nube: CloudinaryService,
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

  async create(u: UsuarioActual, dto: CreateProductoDto): Promise<Producto> {
    await this.categoriaDelNegocio(u, dto.categoriaId);
    const p = this.repo.create(dto);
    p.clave = await this.claveLibre(dto.categoriaId, aSlug(dto.nombre));
    this.ponerAlDiaElPrecio(p, dto);
    return this.repo.save(p);
  }

  async update(u: UsuarioActual, id: string, dto: UpdateProductoDto): Promise<Producto> {
    if (dto.categoriaId === null) throw new BadRequestException('El producto tiene que estar en una categoría');
    const p = await this.findOne(u, id);
    if (dto.categoriaId && dto.categoriaId !== p.categoriaId) {
      // La relación cargada le gana al id suelto: hay que cambiar las dos.
      p.categoria = await this.categoriaDelNegocio(u, dto.categoriaId);
      p.clave = await this.claveLibre(dto.categoriaId, p.clave ?? aSlug(p.nombre));
    }
    Object.assign(p, dto);
    if (this.tocaPrecio(dto)) this.ponerAlDiaElPrecio(p, dto);
    if (!this.tienePrecio(p)) p.precioConfirmado = false;
    return this.repo.save(p);
  }

  private async claveLibre(categoriaId: string, base: string): Promise<string> {
    const usadas = new Set((await this.repo.findBy({ categoriaId })).map((p) => p.clave ?? aSlug(p.nombre)));
    let clave = base;
    for (let n = 2; usadas.has(clave); n++) clave = `${base}-${n}`;
    return clave;
  }

  /**
   * Si una persona escribió el precio, queda confirmado. Si lo dejó vacío,
   * queda pendiente: la carta dice "Precio pendiente" en vez de inventar.
   */
  private ponerAlDiaElPrecio(p: Producto, dto: UpdateProductoDto): void {
    if (this.hayImporte(p)) p.preciosSinEtiquetar = null;
    const tiene = this.tienePrecio(p);
    p.precioPendiente = !tiene || dto.precioPendiente === true;
    p.precioConfirmado = tiene;
    p.precioActualizadoEn = tiene ? new Date() : null;
  }

  private hayImporte(p: Producto): boolean {
    return [p.precio, p.precioS, p.precioM, p.precioL].some((v) => v !== null && v !== undefined);
  }

  private tienePrecio(p: Producto): boolean {
    return this.hayImporte(p) || !!p.preciosSinEtiquetar?.length;
  }

  async remove(u: UsuarioActual, id: string): Promise<void> {
    const p = await this.findOne(u, id);
    const { fotoPublicId } = p;
    await this.repo.remove(p);
    await this.nube.borrar([fotoPublicId]);
  }

  private tocaPrecio(dto: UpdateProductoDto): boolean {
    return (['precio', 'precioS', 'precioM', 'precioL'] as const).some((k) => dto[k] !== undefined);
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
        // precioConfirmado no se toca: subirle un 10% a un precio que nadie
        // revisó no lo vuelve cierto.
        if (!dto.simular) p.precioActualizadoEn = new Date();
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
    // Un precio barato bajado y redondeado "a $ 1000" daría $ 0: ahí no se redondea.
    return (a && Math.round(valor / a) * a) || Math.round(valor * 100) / 100;
  }
}
