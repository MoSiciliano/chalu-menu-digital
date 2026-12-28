import { RolUsuario } from '../../usuarios/usuario.entity';

/**
 * Lo que viaja dentro del JWT y queda disponible en cada request.
 * Es el contexto de tenant: TODA consulta se acota con negocioId.
 */
export interface UsuarioActual {
  readonly id: string;
  readonly email: string;
  readonly rol: RolUsuario;
  readonly negocioId: string;
  /** Solo para rol 'tablet': la única sucursal que puede tocar. */
  readonly sucursalId: string | null;
}

/** ¿Este usuario manda en todo el negocio, o está atado a una sucursal? */
export function mandaEnTodoElNegocio(u: UsuarioActual): boolean {
  return u.rol === 'duena' || u.rol === 'encargada';
}
