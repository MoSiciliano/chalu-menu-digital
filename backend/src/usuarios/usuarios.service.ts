import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Usuario } from './usuario.entity';
import { UsuarioActual } from '../common/tenant/usuario-actual';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
  ) {}

  /** Para el login: busca por email sin contexto de tenant todavía. */
  async porEmail(email: string): Promise<Usuario | null> {
    return this.repo.findOne({
      where: { email: email.toLowerCase().trim(), activo: true },
      relations: { negocio: true, sucursal: true },
    });
  }

  async listar(u: UsuarioActual): Promise<Usuario[]> {
    return this.repo.find({
      where: { negocio: { id: u.negocioId } },
      relations: { sucursal: true },
      order: { rol: 'ASC', email: 'ASC' },
    });
  }

  async crear(
    u: UsuarioActual,
    datos: { email: string; password: string; nombre?: string; rol: Usuario['rol']; sucursalId?: string | null },
  ): Promise<Usuario> {
    const email = datos.email.toLowerCase().trim();
    if (await this.repo.findOne({ where: { email } })) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }
    if (datos.rol === 'tablet' && !datos.sucursalId) {
      throw new ConflictException('Un acceso de tablet necesita una sucursal asignada');
    }
    const usuario = this.repo.create({
      email,
      nombre: datos.nombre,
      rol: datos.rol,
      passwordHash: await bcrypt.hash(datos.password, 10),
      negocio: { id: u.negocioId } as any,
      sucursal: datos.sucursalId ? ({ id: datos.sucursalId } as any) : null,
    });
    return this.repo.save(usuario);
  }

  async cambiarPassword(u: UsuarioActual, id: string, password: string): Promise<void> {
    const usuario = await this.repo.findOne({ where: { id, negocio: { id: u.negocioId } } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    usuario.passwordHash = await bcrypt.hash(password, 10);
    await this.repo.save(usuario);
  }

  async desactivar(u: UsuarioActual, id: string): Promise<void> {
    const usuario = await this.repo.findOne({ where: { id, negocio: { id: u.negocioId } } });
    if (!usuario) throw new NotFoundException('Usuario no encontrado');
    usuario.activo = false;
    await this.repo.save(usuario);
  }
}
