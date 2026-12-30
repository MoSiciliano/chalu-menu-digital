import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Avisos } from './avisos';
import { SesionService } from './sesion';

export const sesionInterceptor: HttpInterceptorFn = (req, next) => {
  // El token solo viaja a nuestra API.
  if (!req.url.startsWith(environment.apiBase + '/') || req.url.endsWith('/auth/login')) return next(req);
  const injector = inject(Injector);
  const sesion = injector.get(SesionService);
  const token = sesion.token();
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && sesion.usuario()) {
        sesion.salir();
        injector.get(Avisos).mal('Tu sesión terminó. Volvé a entrar.');
      }
      return throwError(() => error);
    }),
  );
};
