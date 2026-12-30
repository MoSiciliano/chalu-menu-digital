import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EstadoCargaComponent } from '../core/estado-carga.component';
import { aSlug } from '../core/importes';
import { ListaEditable } from '../core/lista-editable';
import { Negocio, Sucursal } from '../core/models';
import { SesionService } from '../core/sesion';

interface Borrador {
  nombre: string;
  direccion: string;
  horario: string;
  activa: boolean;
}

@Component({
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, EstadoCargaComponent],
  template: `
    <div class="pantalla">
      <div class="cabecera">
        <h1>Locales</h1>
        @if (esDuena()) { <button class="boton fuerte" (click)="abrir()">Agregar local</button> }
      </div>
      @if (abierto() === 'nuevo') { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{}" /> }
      @if (items(); as lista) {
        <ul class="lista">
          @for (s of lista; track s.id) {
            <li [class.apagado]="!s.activa">
              <div class="renglon">
                <div class="datos">
                  <strong>{{ s.nombre }}</strong> @if (!s.activa) { <span class="marca gris">Cerrado</span> }
                  @if (s.direccion) { <p>{{ s.direccion }}</p> }
                  @if (s.horario) { <p>{{ s.horario }}</p> }
                </div>
                <button class="boton" (click)="alternar(s)" [attr.aria-expanded]="abierto() === s.id" [attr.aria-label]="'Editar ' + s.nombre">Editar</button>
              </div>
              @if (abierto() === s.id) { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{ $implicit: s }" /> }
            </li>
          } @empty { <li class="vacio">Todavía no hay locales.</li> }
        </ul>
        @if (negocio(); as n) {
          <form class="formulario" (ngSubmit)="guardarReset()">
            <h2>Restablecimiento diario</h2>
            <label class="tilde"><input type="checkbox" name="activo" [(ngModel)]="resetActivo" />Volver todo a disponible cada día</label>
            @if (resetActivo) {
              <label class="campo hora">Hora <input type="time" name="hora" required [(ngModel)]="resetHora" /></label>
            }
            <p class="nota">{{ resetActivo ? 'A esa hora se borran los agotados de todos los locales, para abrir con la carta completa.' : 'Lo que se marque como agotado queda así hasta que alguien lo cambie.' }}</p>
            <div class="acciones"><button class="boton" [disabled]="guardando() || (resetActivo && !resetHora)">Guardar restablecimiento</button></div>
          </form>
        }
      } @else { <app-estado-carga [error]="error()" (reintentar)="cargar()" /> }
    </div>

    <ng-template #formulario let-s>
      <form class="formulario" (ngSubmit)="guardar(s)">
        <div class="fila">
          <label class="campo">Nombre <input name="nombre" maxlength="120" [(ngModel)]="borrador.nombre" /></label>
          <label class="campo">Dirección <input name="direccion" maxlength="200" [(ngModel)]="borrador.direccion" /></label>
        </div>
        <label class="campo">Horario <input name="horario" maxlength="200" [(ngModel)]="borrador.horario" /></label>
        <label class="tilde"><input type="checkbox" name="activa" [(ngModel)]="borrador.activa" />Está abierto al público</label>
        @if (s) { <p class="nota">Si lo destildás, el QR de sus mesas deja de mostrar la carta.</p> }
        @if (errorFormulario()) { <p class="error" role="alert">{{ errorFormulario() }}</p> }
        <div class="acciones">
          <button class="boton fuerte" [disabled]="guardando()">Guardar</button>
          <button type="button" class="boton" (click)="abierto.set(null)">Cancelar</button>
        </div>
      </form>
    </ng-template>
  `,
  styles: `.hora { max-width: 160px; }`,
})
export class LocalesComponent extends ListaEditable<Sucursal, Borrador> {
  protected readonly ruta = '/sucursales';
  private readonly sesion = inject(SesionService);
  readonly esDuena = computed(() => this.sesion.rol() === 'duena');
  readonly negocio = signal<Negocio | null>(null);
  resetActivo = false;
  resetHora = '';

  protected override async acompanar() {
    const [negocio] = await this.api.leer<Negocio[]>('/negocios');
    this.negocio.set(negocio);
    this.resetActivo = negocio.resetDiarioActivo;
    this.resetHora = negocio.resetDiarioHora;
  }

  guardarReset() {
    const datos = { resetDiarioActivo: this.resetActivo, ...(this.resetActivo ? { resetDiarioHora: this.resetHora } : {}) };
    return this.hacer(() => this.api.cambiar(`/negocios/${this.negocio()!.id}`, datos), 'Guardado');
  }

  protected aBorrador(s?: Sucursal): Borrador {
    return { nombre: s?.nombre ?? '', direccion: s?.direccion ?? '', horario: s?.horario ?? '', activa: s?.activa ?? true };
  }

  protected aDatos(b: Borrador, s?: Sucursal) {
    const nombre = b.nombre.trim();
    if (!nombre) return 'Falta el nombre.';
    // La dirección web no se edita nunca: está impresa en los QR de las mesas.
    return { ...b, nombre, ...(s ? {} : { slug: aSlug(nombre), orden: (this.items()?.length ?? 0) + 1 }) };
  }
}
