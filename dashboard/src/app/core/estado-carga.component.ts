import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-estado-carga',
  standalone: true,
  template: `
    @if (error()) {
      <div class="vacio"><p class="error">{{ error() }}</p><br /><button class="boton" (click)="reintentar.emit()">Probar de nuevo</button></div>
    } @else { <p class="vacio">Cargando…</p> }
  `,
})
export class EstadoCargaComponent {
  readonly error = input('');
  readonly reintentar = output<void>();
}
