import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api } from './api';
import { Sesion } from './models';

const CLAVE = 'chalu_panel_sesion';

function guardada(): Sesion | null {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly sesion = signal<Sesion | null>(guardada());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly rol = computed(() => this.usuario()?.rol ?? null);

  token(): string | null {
    return this.sesion()?.token ?? null;
  }

  async entrar(email: string, password: string): Promise<void> {
    const sesion = await this.api.crear<Sesion>('/auth/login', { email, password });
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
    this.sesion.set(sesion);
  }

  salir(): void {
    localStorage.removeItem(CLAVE);
    this.sesion.set(null);
    this.router.navigate(['/entrar']);
  }
}
