import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="layout">
      <aside class="nav">
        <h2>CHÁLU</h2>
        <nav>
          <a routerLink="/categorias" routerLinkActive="activo">Categorías</a>
          <a routerLink="/productos" routerLinkActive="activo">Productos</a>
        </nav>
        <button class="btn-salir" (click)="salir()">Salir</button>
      </aside>
      <main class="contenido">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [
    `
      .layout {
        display: flex;
        min-height: 100vh;
      }
      .nav {
        width: 200px;
        flex: none;
        background: var(--bordo-dk);
        color: var(--papel);
        padding: 20px 16px;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .nav h2 {
        color: var(--papel);
        margin: 0;
      }
      .nav nav {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .nav a {
        color: var(--rosa);
        text-decoration: none;
        font-weight: 700;
        padding: 6px 8px;
        border-radius: 6px;
      }
      .nav a.activo {
        background: var(--bordo);
        color: var(--papel);
      }
      .btn-salir {
        background: transparent;
        color: var(--papel);
        border: 1.5px solid var(--rosa);
        border-radius: 8px;
        padding: 7px 15px;
        font-weight: 700;
      }
      .btn-salir:hover {
        background: var(--bordo);
      }
      .contenido {
        flex: 1;
        padding: 24px 28px;
        overflow-x: auto;
      }
      @media (max-width: 720px) {
        .layout {
          flex-direction: column;
        }
        .nav {
          width: 100%;
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
        .nav nav {
          flex-direction: row;
        }
      }
    `,
  ],
})
export class LayoutComponent {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  salir() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
