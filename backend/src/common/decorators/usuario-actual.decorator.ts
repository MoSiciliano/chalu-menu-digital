import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioActual as TipoUsuarioActual } from '../tenant/usuario-actual';

/** Inyecta el usuario del JWT en el handler, ya tipado. */
export const UsuarioDelRequest = createParamDecorator(
  (_dato: unknown, ctx: ExecutionContext): TipoUsuarioActual =>
    ctx.switchToHttp().getRequest().user,
);
