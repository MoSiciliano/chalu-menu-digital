import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-pantalla">
      <form class="login-caja" (ngSubmit)="entrar()">
        <h1>CHÁLU</h1>
        <p class="subtitulo">Panel de administración del menú</p>

        <label>
          Email
          <input type="email" name="email" [(ngModel)]="email" required />
        </label>
        <label>
          Contraseña
          <input type="password" name="password" [(ngModel)]="password" required />
        </label>

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <button class="primario" type="submit" [disabled]="cargando()">
          {{ cargando() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
    </div>
  `,
  styles: [
    `
      .login-pantalla {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--crema);
      }
      .login-caja {
        background: var(--papel);
        padding: 32px 28px;
        border-radius: 16px;
        width: min(340px, 90vw);
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-shadow: 0 8px 24px rgba(74, 16, 38, 0.1);
      }
      h1 {
        margin: 0;
        text-align: center;
        font-weight: 900;
      }
      .subtitulo {
        margin: 0 0 8px;
        text-align: center;
        color: var(--tinta);
        opacity: 0.75;
        font-size: 0.85rem;
      }
      label {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 0.85rem;
        font-weight: 700;
      }
      .error {
        color: #b3261e;
        font-size: 0.85rem;
        margin: 0;
      }
    `,
  ],
})
export class LoginComponent {
  email = '';
  password = '';
  cargando = signal(false);
  error = signal<string | null>(null);

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  async entrar() {
    this.error.set(null);
    this.cargando.set(true);
    try {
      await this.auth.login(this.email, this.password);
      this.router.navigate(['/categorias']);
    } catch {
      this.error.set('Email o contraseña incorrectos.');
    } finally {
      this.cargando.set(false);
    }
  }
}
