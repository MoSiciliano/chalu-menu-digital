import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EstadoCargaComponent } from '../core/estado-carga.component';
import { ListaEditable } from '../core/lista-editable';
import { Rol, Sucursal, Usuario } from '../core/models';
import { SesionService } from '../core/sesion';

interface Borrador {
  nombre: string;
  email: string;
  password: string;
  rol: Rol;
  sucursalId: string;
}

const ROLES: Record<Rol, string> = { duena: 'Dueña', encargada: 'Encargada', tablet: 'Tablet' };

@Component({
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, EstadoCargaComponent],
  template: `
    <div class="pantalla">
      <div class="cabecera">
        <div>
          <h1>Accesos</h1>
          <p class="nota">La encargada edita la carta. La tablet solo marca qué se agotó, y solo en su local.</p>
        </div>
        <button class="boton fuerte" (click)="abrir()">Agregar acceso</button>
      </div>
      @if (abierto() === 'nuevo') { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{}" /> }
      @if (items(); as lista) {
        <ul class="lista">
          @for (u of lista; track u.id) {
            <li [class.apagado]="!u.activo">
              <div class="renglon">
                <div class="datos">
                  <strong>{{ u.nombre || u.email }}</strong> @if (!u.activo) { <span class="marca gris">Desactivado</span> }
                  <p>{{ roles[u.rol] }}{{ u.sucursal ? ' de ' + u.sucursal.nombre : '' }}</p>
                  @if (u.nombre) { <p>{{ u.email }}</p> }
                </div>
                @if (u.activo) {
                  <button class="boton" (click)="alternar(u)" [attr.aria-expanded]="abierto() === u.id" [attr.aria-label]="'Editar ' + (u.nombre || u.email)">Editar</button>
                } @else {
                  <button class="boton" (click)="reactivar(u)" [attr.aria-label]="'Reactivar ' + (u.nombre || u.email)">Reactivar</button>
                }
              </div>
              @if (abierto() === u.id) { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{ $implicit: u }" /> }
            </li>
          }
        </ul>
      } @else { <app-estado-carga [error]="error()" (reintentar)="cargar()" /> }
    </div>

    <ng-template #formulario let-u>
      <form class="formulario" (ngSubmit)="u ? cambiarClave(u) : guardar()">
        @if (!u) {
          <div class="fila">
            <label class="campo">Nombre <input name="nombre" maxlength="120" [(ngModel)]="borrador.nombre" /></label>
            <label class="campo">Email <input name="email" type="email" autocomplete="off" [(ngModel)]="borrador.email" /></label>
          </div>
          <div class="fila">
            <label class="campo">Tipo de acceso
              <select name="rol" [(ngModel)]="borrador.rol">
                <option value="tablet">Tablet de un local</option>
                <option value="encargada">Encargada</option>
                <option value="duena">Dueña</option>
              </select>
            </label>
            @if (borrador.rol === 'tablet') {
              <label class="campo">Local
                <select name="sucursalId" [(ngModel)]="borrador.sucursalId">
                  @for (s of sucursales(); track s.id) { <option [value]="s.id">{{ s.nombre }}</option> }
                </select>
              </label>
            }
          </div>
        }
        <label class="campo">{{ u ? 'Contraseña nueva' : 'Contraseña' }}
          <input name="password" type="password" autocomplete="new-password" maxlength="72" [(ngModel)]="borrador.password" />
          <small>Al menos 8 caracteres.</small>
        </label>
        @if (errorFormulario()) { <p class="error" role="alert">{{ errorFormulario() }}</p> }
        <div class="acciones">
          <button class="boton fuerte" [disabled]="guardando()">{{ u ? 'Cambiar contraseña' : 'Guardar' }}</button>
          <button type="button" class="boton" (click)="abierto.set(null)">Cancelar</button>
          @if (u && u.email !== yo) { <button type="button" class="boton peligro al-final" (click)="desactivar(u)">Desactivar</button> }
        </div>
      </form>
    </ng-template>
  `,
})
export class AccesosComponent extends ListaEditable<Usuario, Borrador> {
  protected readonly ruta = '/usuarios';
  readonly roles = ROLES;
  readonly yo = inject(SesionService).usuario()?.email;
  readonly sucursales = signal<Sucursal[]>([]);

  protected override async acompanar() {
    this.sucursales.set(await this.api.leer<Sucursal[]>('/sucursales'));
  }

  protected aBorrador(): Borrador {
    return { nombre: '', email: '', password: '', rol: 'tablet', sucursalId: this.sucursales()[0]?.id ?? '' };
  }

  protected aDatos(b: Borrador) {
    if (!b.email.trim()) return 'Falta el email.';
    if (b.password.length < 8) return 'La contraseña tiene que tener al menos 8 caracteres.';
    const esTablet = b.rol === 'tablet';
    if (esTablet && !b.sucursalId) return 'Elegí de qué local es la tablet.';
    return { nombre: b.nombre.trim(), email: b.email.trim(), password: b.password, rol: b.rol, ...(esTablet ? { sucursalId: b.sucursalId } : {}) };
  }

  async cambiarClave(u: Usuario) {
    if (this.borrador.password.length < 8) return this.errorFormulario.set('La contraseña tiene que tener al menos 8 caracteres.');
    await this.hacer(() => this.api.cambiar(`/usuarios/${u.id}/password`, { password: this.borrador.password }), 'Contraseña cambiada');
  }

  async desactivar(u: Usuario) {
    if (!confirm(`¿Desactivar el acceso de ${u.nombre || u.email}? Deja de entrar en el momento. Después lo podés reactivar.`)) return;
    await this.hacer(() => this.api.borrar(`/usuarios/${u.id}`), 'Acceso desactivado');
  }

  reactivar(u: Usuario) {
    return this.hacer(() => this.api.cambiar(`/usuarios/${u.id}/reactivar`), 'Acceso reactivado');
  }
}
