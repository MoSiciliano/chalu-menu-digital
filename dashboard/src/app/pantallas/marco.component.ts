import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionService } from '../core/sesion';

@Component({
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <span class="logo">CHÁLU</span>
      @if (enlaces().length) {
        <nav aria-label="Secciones">
          @for (e of enlaces(); track e.ruta) {
            <a [routerLink]="e.ruta" routerLinkActive="activo" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">{{ e.nombre }}</a>
          }
        </nav>
      }
      <button class="salir" (click)="sesion.salir()">Salir</button>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    :host { display: grid; min-height: 100svh; grid-template: auto 1fr / minmax(0, 1fr); }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; padding: 10px 16px; background: var(--wine); color: #fff; }
    .logo { flex: 1; font: 900 1.5rem/1 var(--titulo); letter-spacing: -.02em; }
    nav { order: 3; flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 0 4px; margin: 6px -10px 0; }
    a, .salir { min-height: var(--tap); padding: 0 10px; display: inline-flex; align-items: center; border: 0; border-radius: 6px; background: none; color: #fbe6ec; text-decoration: none; font-weight: 550; }
    a:hover, .salir:hover { background: rgb(255 255 255 / .1); }
    a.activo { background: var(--cream); color: var(--wine); font-weight: 700; }
    :focus-visible { outline-color: var(--pink); }
    main { padding: 24px 16px 96px; }
    @media (min-width: 900px) {
      :host:has(nav) { grid-template: 1fr / 216px minmax(0, 1fr); }
      :host:has(nav) header { flex-direction: column; align-items: stretch; flex-wrap: nowrap; gap: 24px; padding: 28px 16px; position: sticky; top: 0; height: 100svh; }
      :host:has(nav) .logo { flex: none; padding-left: 10px; font-size: 1.875rem; }
      nav { order: 0; flex: 1; flex-direction: column; flex-wrap: nowrap; gap: 2px; margin: 0; }
      main { padding: 36px 40px 96px; }
    }
  `,
})
export class MarcoComponent {
  readonly sesion = inject(SesionService);

  /** La tablet tiene una sola pantalla: no necesita navegar. */
  readonly enlaces = computed(() => {
    const rol = this.sesion.rol();
    if (rol === 'tablet') return [];
    const duena = rol === 'duena';
    return [
      { ruta: '/', nombre: 'Disponibilidad' },
      { ruta: '/productos', nombre: 'Productos' },
      ...(duena ? [{ ruta: '/aumento', nombre: 'Aumentar precios' }] : []),
      { ruta: '/combos', nombre: 'Combos' },
      { ruta: '/categorias', nombre: 'Categorías' },
      { ruta: '/locales', nombre: 'Locales' },
      ...(duena ? [{ ruta: '/accesos', nombre: 'Accesos' }] : []),
    ];
  });
}
