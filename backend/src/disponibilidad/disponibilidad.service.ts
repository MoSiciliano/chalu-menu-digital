import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { DisponibilidadSucursal } from '../productos/disponibilidad-sucursal.entity';
import { UsuarioActual, mandaEnTodoElNegocio } from '../common/tenant/usuario-actual';
import { Sucursal } from '../sucursales/sucursal.entity';
import { Producto } from '../productos/producto.entity';

@Injectable()
export class DisponibilidadService {
  constructor(
    @InjectRepository(DisponibilidadSucursal)
    private readonly repo: Repository<DisponibilidadSucursal>,
    @InjectRepository(Sucursal)
    private readonly sucursales: Repository<Sucursal>,
    @InjectRepository(Producto)
    private readonly productos: Repository<Producto>,
  ) {}

  /**
   * Resuelve sobre qué sucursal puede operar este usuario.
   * El rol 'tablet' queda clavado a la suya aunque pida otra.
   */
  private async sucursalPermitida(u: UsuarioActual, pedida?: string): Promise<string> {
    if (!mandaEnTodoElNegocio(u)) {
      if (!u.sucursalId) throw new ForbiddenException('Este acceso no tiene sucursal asignada');
      if (pedida && pedida !== u.sucursalId) {
        throw new ForbiddenException('Este acceso solo opera sobre su propia sucursal');
      }
      return u.sucursalId;
    }
    if (!pedida) throw new ForbiddenException('Indicá sobre qué sucursal querés operar');
    const existe = await this.sucursales.findOne({
      where: { id: pedida, negocio: { id: u.negocioId } },
    });
    if (!existe) throw new ForbiddenException('Esa sucursal no es de este negocio');
    return pedida;
  }

  /** El estado actual de una sucursal: qué está agotado hoy. */
  async estadoDeSucursal(u: UsuarioActual, sucursalPedida?: string) {
    const sucursalId = await this.sucursalPermitida(u, sucursalPedida);
    const filas = await this.repo.find({
      where: {
        sucursal: { id: sucursalId },
        producto: { categoria: { negocio: { id: u.negocioId } } },
        agotado: true,
      },
      relations: { producto: true },
    });
    return {
      sucursalId,
      agotados: filas.map((f) => ({
        productoId: f.producto.id,
        nombre: f.producto.nombre,
        agotadoDesde: f.agotadoDesde,
        notaLocal: f.notaLocal,
      })),
    };
  }

  /**
   * La carta entera de una sucursal, para marcar qué se agotó. Sin precios:
   * es lo que ve una moza, y no los necesita.
   */
  async cartaDeSucursal(u: UsuarioActual, sucursalPedida?: string) {
    const sucursalId = await this.sucursalPermitida(u, sucursalPedida);
    const [sucursal, productos, agotados] = await Promise.all([
      this.sucursales.findOneByOrFail({ id: sucursalId, negocio: { id: u.negocioId } }),
      this.productos.find({
        where: { activo: true, categoria: { activa: true, negocio: { id: u.negocioId } } },
        relations: { categoria: true },
        order: { categoria: { orden: 'ASC' }, orden: 'ASC' },
      }),
      this.repo.find({ where: { sucursal: { id: sucursalId }, agotado: true }, relations: { producto: true } }),
    ]);
    const marcas = new Map(agotados.map((f) => [f.producto.id, f]));

    type Fila = { id: string; nombre: string; agotado: boolean; agotadoDesde: Date | null };
    const categorias = new Map<string, { id: string; nombre: string; grupo: string | null; productos: Fila[] }>();
    for (const p of productos) {
      const { id, nombre, grupo } = p.categoria;
      if (!categorias.has(id)) categorias.set(id, { id, nombre, grupo: grupo ?? null, productos: [] });
      const marca = marcas.get(p.id);
      categorias.get(id)!.productos.push({
        id: p.id, nombre: p.nombre, agotado: !!marca, agotadoDesde: marca?.agotadoDesde ?? null,
      });
    }
    return { sucursal: { id: sucursal.id, nombre: sucursal.nombre }, categorias: [...categorias.values()] };
  }

  /**
   * Marcar o desmarcar un producto como agotado en una sucursal.
   * Es la única operación que puede hacer una tablet.
   */
  async marcar(
    u: UsuarioActual,
    datos: { productoId: string; agotado: boolean; sucursalId?: string; notaLocal?: string },
  ) {
    const sucursalId = await this.sucursalPermitida(u, datos.sucursalId);

    const esPropio = await this.productos.existsBy({
      id: datos.productoId,
      categoria: { negocio: { id: u.negocioId } },
    });
    if (!esPropio) throw new NotFoundException('Producto no encontrado');

    let fila = await this.repo.findOne({
      where: { producto: { id: datos.productoId }, sucursal: { id: sucursalId } },
    });

    if (!fila) {
      // Que no exista fila significa "disponible". Si lo marcan disponible
      // de nuevo, no hace falta crear nada.
      if (!datos.agotado) return { productoId: datos.productoId, sucursalId, agotado: false };
      fila = this.repo.create({
        producto: { id: datos.productoId } as any,
        sucursal: { id: sucursalId } as any,
      });
    }

    fila.agotado = datos.agotado;
    fila.agotadoDesde = datos.agotado ? new Date() : null as any;
    if (datos.notaLocal !== undefined) fila.notaLocal = datos.notaLocal;
    await this.repo.save(fila);

    return { productoId: datos.productoId, sucursalId, agotado: fila.agotado };
  }

  /** Vuelve a poner todo disponible en una sucursal. */
  async restablecerSucursal(sucursalId: string): Promise<number> {
    const { affected } = await this.repo.update(
      { sucursal: { id: sucursalId }, agotado: true },
      { agotado: false, agotadoDesde: null as any },
    );
    return affected ?? 0;
  }

  async restablecerVarias(sucursalIds: string[]): Promise<number> {
    if (sucursalIds.length === 0) return 0;
    const { affected } = await this.repo.update(
      { sucursal: { id: In(sucursalIds) }, agotado: true },
      { agotado: false, agotadoDesde: null as any },
    );
    return affected ?? 0;
  }
}
