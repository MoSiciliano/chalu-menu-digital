import { NotFoundException } from '@nestjs/common';
import { DeepPartial, FindOptionsRelations, FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';
import { UsuarioActual } from './usuario-actual';

/**
 * Base de todos los servicios que tocan datos de un negocio.
 *
 * El punto de que esto exista: el filtro por negocio NO es opcional y no
 * depende de que alguien se acuerde de escribirlo en cada query. Está acá,
 * una sola vez, y las subclases no pueden saltearlo sin notarse.
 *
 * Es lo que hace que el sistema sea multitenant de verdad y no "mono-cliente
 * con una columna negocioId que nadie usa".
 */
export abstract class BaseTenantService<T extends ObjectLiteral> {
  protected constructor(
    protected readonly repo: Repository<T>,
    /** Nombre de la propiedad que ata la entidad al negocio. */
    protected readonly campoNegocio: string = 'negocio',
    protected readonly etiqueta: string = 'Recurso',
  ) {}

  /** El where base de todo: este negocio y nada más. */
  protected scope(u: UsuarioActual, extra: FindOptionsWhere<T> = {}): FindOptionsWhere<T> {
    return { [this.campoNegocio]: { id: u.negocioId }, ...extra } as FindOptionsWhere<T>;
  }

  protected relacionesPorDefecto(): FindOptionsRelations<T> | undefined {
    return undefined;
  }

  async findAll(u: UsuarioActual, extra: FindOptionsWhere<T> = {}): Promise<T[]> {
    return this.repo.find({
      where: this.scope(u, extra),
      relations: this.relacionesPorDefecto(),
      order: { orden: 'ASC' } as any,
    });
  }

  async findOne(u: UsuarioActual, id: string): Promise<T> {
    const fila = await this.repo.findOne({
      where: this.scope(u, { id } as unknown as FindOptionsWhere<T>),
      relations: this.relacionesPorDefecto(),
    });
    if (!fila) throw new NotFoundException(`${this.etiqueta} no encontrado`);
    return fila;
  }

  async create(u: UsuarioActual, datos: DeepPartial<T>): Promise<T> {
    const fila = this.repo.create({
      ...datos,
      [this.campoNegocio]: { id: u.negocioId },
    } as DeepPartial<T>);
    return this.repo.save(fila);
  }

  async update(u: UsuarioActual, id: string, datos: DeepPartial<T>): Promise<T> {
    const fila = await this.findOne(u, id);
    // Nunca dejamos que el payload mueva algo de negocio.
    const { [this.campoNegocio]: _ignorado, ...limpio } = datos as Record<string, unknown>;
    Object.assign(fila, limpio);
    return this.repo.save(fila);
  }

  async remove(u: UsuarioActual, id: string): Promise<void> {
    const fila = await this.findOne(u, id);
    await this.repo.remove(fila);
  }
}
