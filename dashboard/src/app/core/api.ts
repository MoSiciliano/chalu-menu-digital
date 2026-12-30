import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  leer<T>(ruta: string, params: Record<string, string> = {}): Promise<T> {
    return firstValueFrom(this.http.get<T>(environment.apiBase + ruta, { params }));
  }
  crear<T>(ruta: string, datos: object): Promise<T> {
    return firstValueFrom(this.http.post<T>(environment.apiBase + ruta, datos));
  }
  cambiar<T>(ruta: string, datos: object = {}): Promise<T> {
    return firstValueFrom(this.http.patch<T>(environment.apiBase + ruta, datos));
  }
  borrar<T = void>(ruta: string): Promise<T> {
    return firstValueFrom(this.http.delete<T>(environment.apiBase + ruta));
  }
}

/** Qué decirle a la persona cuando algo falla. */
export function explicar(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Algo falló. Probá de nuevo.';
  if (error.status === 0) return 'No hay conexión. Revisá internet y probá de nuevo.';
  if (error.status === 429) return 'Demasiados intentos. Esperá un minuto.';
  if (error.status === 413) return 'La foto pesa demasiado. Probá con otra.';
  // Estos dos los escribe nuestra API para que se lean.
  if ((error.status === 502 || error.status === 503) && typeof error.error?.message === 'string') return error.error.message;
  if (error.status >= 500) return 'El sistema tuvo un problema. Probá de nuevo en un rato.';
  const mensaje: unknown = error.error?.message;
  return Array.isArray(mensaje) ? mensaje.join('. ') : typeof mensaje === 'string' ? mensaje : 'No se pudo hacer.';
}
