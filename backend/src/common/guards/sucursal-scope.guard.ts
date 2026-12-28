import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { UsuarioActual, mandaEnTodoElNegocio } from '../tenant/usuario-actual';

/**
 * El acceso de tablet (las mozas) solo puede tocar SU sucursal.
 *
 * Esto es lo que se prometió en el presupuesto: "cada tablet tiene un acceso
 * compartido para que las mozas cambien solo la disponibilidad de su local".
 * La restricción vive acá y no en cada controller, para que no se escape.
 */
@Injectable()
export class SucursalScopeGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const usuario: UsuarioActual = req.user;
    if (!usuario) throw new ForbiddenException('Sin usuario');

    // Dueña y encargadas ven y tocan las dos sucursales.
    if (mandaEnTodoElNegocio(usuario)) return true;

    const pedida = req.params?.sucursalId ?? req.body?.sucursalId ?? req.query?.sucursal;
    if (!usuario.sucursalId) {
      throw new ForbiddenException('Este acceso no tiene una sucursal asignada');
    }
    if (pedida && pedida !== usuario.sucursalId) {
      throw new ForbiddenException('Este acceso solo puede operar sobre su propia sucursal');
    }
    // Si no vino sucursal en el request, se la imponemos: nunca queda ambigua.
    req.sucursalId = usuario.sucursalId;
    return true;
  }
}
