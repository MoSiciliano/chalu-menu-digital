import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, explicar } from '../core/api';
import { Avisos } from '../core/avisos';
import { PesosPipe } from '../core/importes';
import { Categoria, ResultadoAumento } from '../core/models';

const TAMANO: Record<string, string> = { precio: '', precioS: 'S', precioM: 'M', precioL: 'L' };

@Component({
  standalone: true,
  imports: [FormsModule, PesosPipe],
  template: `
    <div class="pantalla">
      <div class="cabecera">
        <div>
          <h1>Aumentar precios</h1>
          <p class="nota">Primero te mostramos cómo quedaría cada precio. No cambia nada hasta que lo apliques. Los combos no entran: tienen su propio precio.</p>
        </div>
      </div>

      <form class="formulario" (ngSubmit)="simular()">
        <div class="fila">
          <label class="campo">Porcentaje
            <input name="porcentaje" type="number" inputmode="decimal" step="any" min="-90" max="300" [(ngModel)]="porcentaje" (ngModelChange)="cambio()" />
            <small>12 sube un 12%. Con un menos adelante, baja.</small>
          </label>
          <label class="campo">Redondear
            <select name="redondearA" [(ngModel)]="redondearA" (ngModelChange)="cambio()">
              <option [ngValue]="0">Sin redondear</option>
              <option [ngValue]="50">A $ 50</option>
              <option [ngValue]="100">A $ 100</option>
              <option [ngValue]="500">A $ 500</option>
              <option [ngValue]="1000">A $ 1.000</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend>A qué</legend>
          <div class="opciones">
            <label class="tilde"><input type="radio" name="todo" [value]="true" [(ngModel)]="todo" (ngModelChange)="cambio()" />Toda la carta</label>
            <label class="tilde"><input type="radio" name="todo" [value]="false" [(ngModel)]="todo" (ngModelChange)="cambio()" />Algunas categorías</label>
          </div>
          @if (!todo) {
            <div class="categorias">
              @for (c of categorias(); track c.id) {
                <label class="tilde"><input type="checkbox" [name]="c.id" [(ngModel)]="elegidas[c.id]" (ngModelChange)="cambio()" />{{ c.nombre }}</label>
              }
            </div>
          }
        </fieldset>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <div class="acciones"><button class="boton" [class.fuerte]="!resultado()" [disabled]="trabajando()">Ver cómo quedarían</button></div>
      </form>

      @if (resultado(); as r) {
        @if (r.productosAfectados) {
          <div class="cabecera">
            <h2>Así quedarían {{ r.productosAfectados }} productos</h2>
            <button class="boton fuerte" (click)="aplicar()" [disabled]="trabajando()">Aplicar a {{ r.productosAfectados }} productos</button>
          </div>
          <table>
            <thead><tr><th scope="col">Producto</th><th scope="col">Ahora</th><th scope="col">Quedaría</th></tr></thead>
            <tbody>
              @for (f of filas(); track f.clave) {
                <tr><th scope="row">{{ f.nombre }}</th><td>{{ f.antes | pesos }}</td><td><strong>{{ f.despues | pesos }}</strong></td></tr>
              }
            </tbody>
          </table>
        } @else { <p class="vacio">Ninguno de esos productos tiene precio cargado.</p> }
      }
    </div>
  `,
  styles: `
    .categorias { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 0 16px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px 0 10px 12px; border-bottom: 1px solid var(--linea); text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    th:first-child { padding-left: 0; text-align: left; white-space: normal; font-weight: 500; }
    thead th { color: var(--texto-2); font-weight: 600; font-size: .9375rem; }
  `,
})
export class AumentoComponent implements OnInit {
  private readonly api = inject(Api);
  private readonly avisos = inject(Avisos);

  readonly categorias = signal<Categoria[]>([]);
  readonly resultado = signal<ResultadoAumento | null>(null);
  readonly filas = signal<{ clave: string; nombre: string; antes: number; despues: number }[]>([]);
  readonly error = signal('');
  readonly trabajando = signal(false);

  porcentaje: number | null = null;
  redondearA = 100;
  todo = true;
  elegidas: Record<string, boolean> = {};

  async ngOnInit() {
    try {
      this.categorias.set(await this.api.leer<Categoria[]>('/categorias'));
    } catch (e) {
      this.error.set(explicar(e));
    }
  }

  /** Lo que se aplica es exactamente lo que se vio: si cambia algo, a simular otra vez. */
  cambio() {
    this.resultado.set(null);
    this.error.set('');
  }

  private pedido(simular: boolean) {
    const categoriaIds = Object.keys(this.elegidas).filter((id) => this.elegidas[id]);
    return { porcentaje: this.porcentaje, redondearA: this.redondearA, simular, ...(this.todo ? {} : { categoriaIds }) };
  }

  async simular() {
    if (!this.porcentaje) return this.error.set('Escribí qué porcentaje.');
    // Sin categorías, la API entiende "toda la carta". Acá sería un error de quien elige.
    if (!this.todo && !Object.values(this.elegidas).some(Boolean)) return this.error.set('Elegí al menos una categoría.');
    await this.enviar(async () => {
      const r = await this.api.crear<ResultadoAumento>('/productos/aumento-masivo', this.pedido(true));
      this.filas.set(r.cambios.flatMap((c) => Object.keys(c.antes).map((campo) => ({
        clave: c.id + campo, nombre: `${c.nombre} ${TAMANO[campo]}`.trim(), antes: c.antes[campo], despues: c.despues[campo],
      }))));
      this.resultado.set(r);
    });
  }

  async aplicar() {
    if (!confirm(`¿Cambiar el precio de ${this.resultado()!.productosAfectados} productos? Se ve en la carta al instante.`)) return;
    await this.enviar(async () => {
      await this.api.crear('/productos/aumento-masivo', this.pedido(false));
      this.resultado.set(null);
      this.porcentaje = null;
      this.avisos.bien('Precios actualizados');
    });
  }

  private async enviar(tarea: () => Promise<void>) {
    this.trabajando.set(true);
    this.error.set('');
    try {
      await tarea();
    } catch (e) {
      this.error.set(explicar(e));
    } finally {
      this.trabajando.set(false);
    }
  }
}
