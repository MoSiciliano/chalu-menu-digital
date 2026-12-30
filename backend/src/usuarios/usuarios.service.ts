import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Usuario } from './usuario.entity';
import { Sucursal } from '../sucursales/sucursal.entity';
import { UsuarioActual } from '../common/tenant/usuario-actual';

/** Lo que sale por la API: nunca el hash. */
export type UsuarioPublico = Pick<Usuario, 'id' | 'email' | 'nombre' | 'rol' | 'activo'> & {
  sucursal: { id: string; nombre: string } | null;
};

const aPublico = (x: Usuario): UsuarioPublico => ({
  id: x.id,
  email: x.email,
  nombre: x.nombre,
  rol: x.rol,
  activo: x.activo,
  sucursal: x.sucursal ? { id: x.sucursal.id, nombre: x.sucursal.nombre } : null,
});

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
    @InjectRepository(Sucursal) private readonly sucursales: Repository<Sucursal>,
  ) {}

  /** Para el login: busca por email sin contexto de tenant todavía. */
  async porEmail(email: string): Promise<Usuario | null> {
    return this.repo.findOne({
      where: { email: email.toLowerCase().trim(), activo: true },
      relations: { negocio: true, sucursal: true },
    });
  }

  /** Para validar cada request con token. */
  async activoPorId(id: string): Promise<Usuario | null> {
    return this.repo.findOne({ where: { id, activo: true }, relations: { negocio: true, sucursal: true } });
  }

  async listar(u: UsuarioActual): Promise<UsuarioPublico[]> {
    const usuarios = await this.repo.find({
      where: { negocio: { id: u.negocioId } },
      relations: { sucursal: true },
      order: { rol: 'ASC', email: 'ASC' },
    });
    return usuarios.map(aPublico);
  }

  async crear(
    u: UsuarioActual,
    datos: { email: string; password: string; nombre?: string; rol: Usuario['rol']; sucursalId?: string | null },
  ): Promise<UsuarioPublico> {
    const email = datos.email.toLowerCase().trim();
    if (await this.repo.findOne({ where: { email } })) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }
    if (datos.rol === 'tablet' && !datos.sucursalId) {
      throw new ConflictException('Un acceso de tablet necesita una sucursal asignada');
    }
    const sucursal = datos.sucursalId
      ? await this.sucursales.findOne({ where: { id: datos.sucursalId, negocio: { id: u.negocioId } } })
      : null;
    if (datos.sucursalId && !sucursal) throw new NotFoundException('Sucursal no encontrada');
    const usuario = this.repo.create({
      email,
      nombre: datos.nombre,
      rol: datos.rol,
      passwordHash: await bcrypt.hash(datos.password, 10),
      negocio: { id: u.negocioId } as any,
      sucursal,
    });
    return aPublico(await this.repo.save(usuario));
  }

  async cambiarPassword(u: UsuarioActual, id: string, password: string): Promise<void> {
    const usuario = await this.repo.findOne({ where: { id, negocio: { id: u.negocioId } } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    usuario.passwordHash = await bcrypt.hash(password, 10);
    usuario.sesionesDesde = new Date();
    await this.repo.save(usuario);
  }

  async reactivar(u: UsuarioActual, id: string): Promise<void> {
    const usuario = await this.repo.findOne({ where: { id, negocio: { id: u.negocioId } } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    usuario.activo = true;
    await this.repo.save(usuario);
  }

  async desactivar(u: UsuarioActual, id: string): Promise<void> {
    if (id === u.id) throw new ConflictException('No podés desactivar tu propio acceso');
    const usuario = await this.repo.findOne({ where: { id, negocio: { id: u.negocioId } } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    usuario.activo = false;
    await this.repo.save(usuario);
  }
}
