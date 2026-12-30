import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { explicar } from '../core/api';
import { SesionService } from '../core/sesion';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <main>
      <form (ngSubmit)="entrar()">
        <h1>CHÁLU</h1>
        <label class="campo">Email
          <input type="email" name="email" autocomplete="username" required [(ngModel)]="email" />
        </label>
        <label class="campo">Contraseña
          <input type="password" name="password" autocomplete="current-password" required [(ngModel)]="password" />
        </label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button class="boton fuerte" [disabled]="cargando() || !email || !password">
          {{ cargando() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
    </main>
  `,
  styles: `
    main { min-height: 100svh; display: grid; place-items: center; padding: 24px; background: var(--wine); }
    form { width: min(100%, 360px); display: grid; gap: 18px; padding: 32px 28px; background: var(--cream); border-radius: 12px; }
    h1 { font-size: 2.75rem; font-weight: 900; letter-spacing: -.02em; margin-bottom: 4px; }
  `,
})
export class EntrarComponent {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  email = '';
  password = '';
  readonly cargando = signal(false);
  readonly error = signal('');

  async entrar() {
    this.error.set('');
    this.cargando.set(true);
    try {
      await this.sesion.entrar(this.email.trim(), this.password);
      await this.router.navigate(['/']);
    } catch (e) {
      const malaClave = e instanceof HttpErrorResponse && [400, 401].includes(e.status);
      this.error.set(malaClave ? 'Email o contraseña incorrectos' : explicar(e));
    } finally {
      this.cargando.set(false);
    }
  }
}
