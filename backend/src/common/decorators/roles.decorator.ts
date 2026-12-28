import { SetMetadata } from '@nestjs/common';
import { RolUsuario } from '../../usuarios/usuario.entity';

export const ROLES_KEY = 'roles';

/** Qué roles pueden entrar a esta ruta. Sin el decorador, cualquiera autenticado. */
export const Roles = (...roles: RolUsuario[]) => SetMetadata(ROLES_KEY, roles);
