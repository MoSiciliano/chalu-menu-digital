import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from './models';
import { SesionService } from './sesion';

export const conSesion: CanActivateFn = () =>
  inject(SesionService).usuario() ? true : inject(Router).createUrlTree(['/entrar']);

export const soloRoles = (...roles: Rol[]): CanActivateFn => () => {
  const rol = inject(SesionService).rol();
  return rol && roles.includes(rol) ? true : inject(Router).createUrlTree(['/']);
};
