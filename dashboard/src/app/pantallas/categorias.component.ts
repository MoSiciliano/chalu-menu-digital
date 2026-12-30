import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EstadoCargaComponent } from '../core/estado-carga.component';
import { aSlug } from '../core/importes';
import { ListaEditable } from '../core/lista-editable';
import { Categoria, Recorrido } from '../core/models';

interface Borrador {
  nombre: string;
  recorrido: Recorrido | null;
  grupo: string;
  avisoDisponibilidad: string;
  orden: number;
  activa: boolean;
}

@Component({
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, EstadoCargaComponent],
  template: `
    <div class="pantalla">
      <div class="cabecera">
        <h1>Categorías</h1>
        <button class="boton fuerte" (click)="abrir()">Agregar categoría</button>
      </div>
      @if (abierto() === 'nuevo') { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{}" /> }
      @if (items(); as lista) {
        <ul class="lista">
          @for (c of lista; track c.id) {
            <li [class.apagado]="!c.activa">
              <div class="renglon">
                <div class="datos">
                  <strong>{{ c.nombre }}</strong> @if (!c.activa) { <span class="marca gris">No se muestra</span> }
                  <p>{{ c.grupo ? c.grupo + ', ' : '' }}{{ c.productos?.length === 1 ? '1 producto' : (c.productos?.length ?? 0) + ' productos' }}</p>
                </div>
                <button class="boton" (click)="alternar(c)" [attr.aria-expanded]="abierto() === c.id" [attr.aria-label]="'Editar ' + c.nombre">Editar</button>
              </div>
              @if (abierto() === c.id) { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{ $implicit: c }" /> }
            </li>
          } @empty { <li class="vacio">Todavía no hay categorías.</li> }
        </ul>
      } @else { <app-estado-carga [error]="error()" (reintentar)="cargar()" /> }
    </div>

    <ng-template #formulario let-c>
      <form class="formulario" (ngSubmit)="guardar(c)">
        <div class="fila">
          <label class="campo">Nombre <input name="nombre" maxlength="120" [(ngModel)]="borrador.nombre" /></label>
          <label class="campo">Parte de la carta
            <select name="recorrido" [(ngModel)]="borrador.recorrido">
              <option [ngValue]="null">Sin definir</option>
              <option value="para_comer">Para comer</option>
              <option value="para_tomar_algo">Para tomar algo</option>
              <option value="combos">Combos</option>
            </select>
          </label>
        </div>
        <div class="fila">
          <label class="campo">Grupo <input name="grupo" maxlength="120" [(ngModel)]="borrador.grupo" /><small>Junta varias bajo un título, como "Pastelería".</small></label>
          <label class="campo">Posición <input name="orden" type="number" min="0" max="9999" [(ngModel)]="borrador.orden" /><small>Las de número más bajo van primero.</small></label>
        </div>
        <label class="campo">Aviso para el cliente <textarea name="aviso" rows="2" maxlength="500" [(ngModel)]="borrador.avisoDisponibilidad"></textarea></label>
        <label class="tilde"><input type="checkbox" name="activa" [(ngModel)]="borrador.activa" />Se muestra en la carta</label>
        @if (errorFormulario()) { <p class="error" role="alert">{{ errorFormulario() }}</p> }
        <div class="acciones">
          <button class="boton fuerte" [disabled]="guardando()">Guardar</button>
          <button type="button" class="boton" (click)="abierto.set(null)">Cancelar</button>
          @if (c) { <button type="button" class="boton peligro al-final" (click)="borrar(c, preguntaBorrar(c))">Borrar</button> }
        </div>
      </form>
    </ng-template>
  `,
})
export class CategoriasComponent extends ListaEditable<Categoria, Borrador> {
  protected readonly ruta = '/categorias';

  preguntaBorrar(c: Categoria): string {
    const n = c.productos?.length ?? 0;
    return `¿Borrar "${c.nombre}" para siempre?${n ? `\n\nSe borran también sus ${n} productos.` : ''}`;
  }

  protected aBorrador(c?: Categoria): Borrador {
    return {
      nombre: c?.nombre ?? '',
      recorrido: c?.recorrido ?? null,
      grupo: c?.grupo ?? '',
      avisoDisponibilidad: c?.avisoDisponibilidad ?? '',
      orden: c?.orden ?? Math.max(0, ...(this.items() ?? []).map((x) => x.orden)) + 1,
      activa: c?.activa ?? true,
    };
  }

  protected aDatos(b: Borrador, c?: Categoria) {
    const nombre = b.nombre.trim();
    if (!nombre) return 'Falta el nombre.';
    return { ...b, nombre, grupo: b.grupo.trim() || null, orden: b.orden ?? 0, ...(c ? {} : { slug: aSlug(nombre) }) };
  }
}
