import { NgTemplateOutlet } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EstadoCargaComponent } from '../core/estado-carga.component';
import { aSlug, escribirImporte, leerImporte, PesosPipe } from '../core/importes';
import { ListaEditable } from '../core/lista-editable';
import { Categoria, Combo } from '../core/models';

interface Borrador {
  nombre: string;
  descripcion: string;
  precio: string;
  desdeHora: string;
  hastaHora: string;
  activo: boolean;
  items: { productoId: string; textoLibre: string; cantidad: number }[];
}

@Component({
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet, PesosPipe, EstadoCargaComponent],
  template: `
    <div class="pantalla">
      <div class="cabecera">
        <div>
          <h1>Combos</h1>
          <p class="nota">Tienen precio propio: si sube un café, el combo no cambia solo.</p>
        </div>
        <button class="boton fuerte" (click)="abrir()">Agregar combo</button>
      </div>
      @if (abierto() === 'nuevo') { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{}" /> }
      @if (items(); as lista) {
        <ul class="lista">
          @for (c of lista; track c.id) {
            <li [class.apagado]="!c.activo">
              <div class="renglon">
                <div class="datos">
                  <strong>{{ c.nombre }}</strong> @if (!c.activo) { <span class="marca gris">No se muestra</span> }
                  <p>{{ contenido(c) }}</p>
                  <p>{{ c.desdeHora ? 'De ' + c.desdeHora + ' a ' + c.hastaHora : 'Todo el día' }}</p>
                </div>
                @if (c.precio !== null) { <strong>{{ c.precio | pesos }}</strong> } @else { <span class="marca">Precio pendiente</span> }
                <button class="boton" (click)="alternar(c)" [attr.aria-expanded]="abierto() === c.id" [attr.aria-label]="'Editar ' + c.nombre">Editar</button>
              </div>
              @if (abierto() === c.id) { <ng-container [ngTemplateOutlet]="formulario" [ngTemplateOutletContext]="{ $implicit: c }" /> }
            </li>
          } @empty { <li class="vacio">Todavía no hay combos.</li> }
        </ul>
      } @else { <app-estado-carga [error]="error()" (reintentar)="cargar()" /> }
    </div>

    <ng-template #formulario let-c>
      <form class="formulario" (ngSubmit)="guardar(c)">
        <div class="fila">
          <label class="campo">Nombre <input name="nombre" maxlength="120" [(ngModel)]="borrador.nombre" /></label>
          <label class="campo">Precio <input name="precio" inputmode="decimal" autocomplete="off" [(ngModel)]="borrador.precio" /></label>
        </div>
        <label class="campo">Descripción <textarea name="descripcion" rows="2" maxlength="1000" [(ngModel)]="borrador.descripcion"></textarea></label>
        <fieldset>
          <legend>Qué incluye</legend>
          @for (i of borrador.items; track i; let n = $index) {
            <div class="incluye">
              <label class="campo cantidad">Cantidad <input type="number" min="1" max="99" [name]="'cantidad' + n" [(ngModel)]="i.cantidad" /></label>
              <label class="campo">Producto
                <select [name]="'producto' + n" [(ngModel)]="i.productoId">
                  <option value="">Otra cosa (lo escribo)</option>
                  @for (cat of categorias(); track cat.id) {
                    <optgroup [label]="cat.nombre">
                      @for (p of cat.productos; track p.id) { <option [value]="p.id">{{ p.nombre }}</option> }
                    </optgroup>
                  }
                </select>
              </label>
              @if (!i.productoId) {
                <label class="campo">Cuál <input [name]="'texto' + n" maxlength="120" placeholder="Bebida a elección" [(ngModel)]="i.textoLibre" /></label>
              }
              <button type="button" class="boton peligro" (click)="borrador.items.splice(n, 1)" [attr.aria-label]="'Quitar el renglón ' + (n + 1)">Quitar</button>
            </div>
          }
          <button type="button" class="boton" (click)="borrador.items.push({ productoId: '', textoLibre: '', cantidad: 1 })">Agregar algo al combo</button>
        </fieldset>
        <div class="fila">
          <label class="campo">Desde las <input type="time" name="desde" [(ngModel)]="borrador.desdeHora" /></label>
          <label class="campo">Hasta las <input type="time" name="hasta" [(ngModel)]="borrador.hastaHora" /></label>
        </div>
        <p class="nota">Sin horario, está todo el día.</p>
        <label class="tilde"><input type="checkbox" name="activo" [(ngModel)]="borrador.activo" />Se muestra en la carta</label>
        @if (errorFormulario()) { <p class="error" role="alert">{{ errorFormulario() }}</p> }
        <div class="acciones">
          <button class="boton fuerte" [disabled]="guardando()">Guardar</button>
          <button type="button" class="boton" (click)="abierto.set(null)">Cancelar</button>
          @if (c) { <button type="button" class="boton peligro al-final" (click)="borrar(c, '¿Borrar el combo ' + c.nombre + ' para siempre?')">Borrar</button> }
        </div>
      </form>
    </ng-template>
  `,
  styles: `
    fieldset { display: grid; gap: 12px; justify-items: start; }
    .incluye { width: 100%; display: flex; flex-wrap: wrap; gap: 10px; align-items: end; padding-bottom: 12px; border-bottom: 1px solid var(--linea); }
    .incluye .campo { flex: 1 1 180px; }
    .incluye .cantidad { flex: 0 0 92px; }
  `,
})
export class CombosComponent extends ListaEditable<Combo, Borrador> {
  protected readonly ruta = '/combos';
  readonly categorias = signal<Categoria[]>([]);

  protected override async acompanar() {
    this.categorias.set(await this.api.leer<Categoria[]>('/categorias'));
  }

  private enOrden(c: Combo) {
    return [...c.items].sort((a, b) => a.orden - b.orden);
  }

  contenido(c: Combo): string {
    return this.enOrden(c).map((i) => `${i.cantidad} ${i.producto?.nombre ?? i.textoLibre}`).join(' · ') || 'Sin detalle';
  }

  protected aBorrador(c?: Combo): Borrador {
    return {
      nombre: c?.nombre ?? '',
      descripcion: c?.descripcion ?? '',
      precio: escribirImporte(c?.precio ?? null),
      desdeHora: c?.desdeHora ?? '',
      hastaHora: c?.hastaHora ?? '',
      activo: c?.activo ?? true,
      items: c ? this.enOrden(c).map((i) => ({ productoId: i.producto?.id ?? '', textoLibre: i.textoLibre ?? '', cantidad: i.cantidad })) : [],
    };
  }

  protected aDatos(b: Borrador, c?: Combo) {
    const nombre = b.nombre.trim();
    const precio = leerImporte(b.precio);
    if (!nombre) return 'Falta el nombre.';
    if (precio === undefined) return 'Revisá el precio: va en números, por ejemplo 12.000';
    if (!b.desdeHora !== !b.hastaHora) return 'Completá las dos horas, o ninguna.';
    if (b.items.some((i) => !i.productoId && !i.textoLibre.trim())) return 'Hay un renglón vacío en lo que incluye.';
    return {
      nombre,
      ...(c ? {} : { slug: aSlug(nombre) }),
      descripcion: b.descripcion.trim(),
      precio: precio === null ? null : Number(precio),
      precioPendiente: precio === null,
      desdeHora: b.desdeHora || null,
      hastaHora: b.hastaHora || null,
      activo: b.activo,
      items: b.items.map((i, orden) => ({ cantidad: i.cantidad, orden, ...(i.productoId ? { productoId: i.productoId } : { textoLibre: i.textoLibre.trim() }) })),
    };
  }
}
