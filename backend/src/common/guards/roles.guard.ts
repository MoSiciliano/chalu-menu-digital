import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolUsuario } from '../../usuarios/usuario.entity';
import { UsuarioActual } from '../tenant/usuario-actual';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<RolUsuario[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!permitidos || permitidos.length === 0) return true;

    const usuario: UsuarioActual = ctx.switchToHttp().getRequest().user;
    if (!usuario || !permitidos.includes(usuario.rol)) {
      throw new ForbiddenException('Tu usuario no tiene permiso para esta acción');
    }
    return true;
  }
}
