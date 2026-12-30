import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Avisos } from './core/avisos';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <div class="avisos" role="status" aria-live="polite">
      @if (avisos.actual(); as aviso) {
        <p [class.malo]="aviso.malo">{{ aviso.texto }}</p>
      }
    </div>
  `,
  styles: `
    .avisos { position: fixed; inset: auto 16px 20px; display: grid; place-items: center; pointer-events: none; z-index: 10; }
    p { padding: 12px 20px; border-radius: 8px; background: var(--ink); color: #fff; font-weight: 600; box-shadow: 0 8px 24px rgb(40 40 66 / .28); }
    p.malo { background: var(--error); }
  `,
})
export class AppComponent {
  readonly avisos = inject(Avisos);
}
