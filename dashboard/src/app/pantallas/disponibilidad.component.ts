import { Component, computed, HostListener, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, explicar } from '../core/api';
import { Avisos } from '../core/avisos';
import { CartaDeSucursal, Sucursal } from '../core/models';
import { SesionService } from '../core/sesion';

type Fila = CartaDeSucursal['categorias'][number]['productos'][number];

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Lo único que ve una moza. Un toque por producto, y se guarda solo. */
@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="pantalla">
      <div class="cabecera">
        <div>
          <h1>Disponibilidad de hoy</h1>
          <p class="nota">Tocá lo que se agotó{{ carta() ? ' en ' + carta()!.sucursal.nombre : '' }}. En la carta sigue apareciendo, marcado como no disponible.</p>
        </div>
      </div>

      @if (sucursales().length > 1) {
        <fieldset class="locales">
          <legend class="oculto-visual">Local</legend>
          @for (s of sucursales(); track s.id) {
            <label><input type="radio" name="sucursal" [value]="s.id" [ngModel]="elegida()" (ngModelChange)="elegir($event)" /><span>{{ s.nombre }}</span></label>
          }
        </fieldset>
      }

      @if (carta(); as c) {
        <div class="barra">
          <label class="campo"><span class="oculto-visual">Buscar</span>
            <input type="search" placeholder="Buscar un producto" [ngModel]="busqueda()" (ngModelChange)="busqueda.set($event)" />
          </label>
          <strong>Agotados ahora: {{ cantidad() }}</strong>
          <label class="tilde"><input type="checkbox" [ngModel]="soloAgotados()" (ngModelChange)="soloAgotados.set($event)" />Ver solo esos</label>
        </div>
        @for (cat of visibles(); track cat.id) {
          <section>
            <h2>{{ cat.nombre }} @if (cat.grupo) { <span>{{ cat.grupo }}</span> }</h2>
            <ul class="grilla">
              @for (p of cat.productos; track p.id) {
                <li>
                  <button type="button" role="switch" class="llave" [attr.aria-checked]="!p.agotado" [attr.aria-label]="p.nombre" [class.agotado]="p.agotado" [disabled]="guardando().has(p.id)" (click)="cambiar(p)">
                    <strong>{{ p.nombre }}</strong>
                    <span>{{ p.agotado ? 'Agotado' : 'Hay' }}</span>
                  </button>
                </li>
              }
            </ul>
          </section>
        } @empty {
          <p class="vacio">{{ busqueda() ? 'No hay ningún producto con ese nombre.' : soloAgotados() ? 'No hay nada agotado.' : 'Todavía no hay productos cargados.' }}</p>
        }
      } @else if (error()) {
        <div class="vacio"><p class="error">{{ error() }}</p><br /><button class="boton" (click)="cargar()">Probar de nuevo</button></div>
      } @else {
        <p class="vacio">Cargando…</p>
      }
    </div>
  `,
  styles: `
    .barra { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 20px; margin: 0 -16px; padding: 10px 16px; background: var(--fondo); border-bottom: 1px solid var(--linea); }
    .barra .campo { flex: 1 1 220px; }
    .locales { display: flex; flex-wrap: wrap; gap: 8px; }
    .locales label { position: relative; }
    .locales input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
    .locales span { display: grid; place-items: center; min-height: 48px; padding: 0 22px; border: 1.5px solid var(--wine); border-radius: 8px; color: var(--wine); font-weight: 650; }
    .locales input:checked + span { background: var(--wine); color: #fff; }
    .locales input:focus-visible + span { outline: 3px solid var(--wine); outline-offset: 2px; }
    section { display: grid; gap: 10px; }
    h2 span { color: var(--texto-2); font: 400 .9375rem var(--texto); margin-left: 6px; }
    .grilla { display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr)); }
    .llave { width: 100%; height: 100%; min-height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 10px 10px 16px; text-align: left; line-height: 1.25; background: var(--superficie); border: 1.5px solid var(--linea); border-radius: 10px; touch-action: manipulation; }
    .llave strong { font-weight: 600; overflow-wrap: anywhere; }
    .llave span { flex: none; min-width: 78px; text-align: center; padding: 6px 10px; border-radius: 6px; font-size: .875rem; font-weight: 700; color: var(--ok); background: #e6f2ea; }
    .llave:hover { border-color: var(--pink); }
    .llave.agotado { background: var(--cream); border-color: var(--wine); }
    .llave.agotado span { background: var(--wine); color: #fff; }
    .llave:disabled { opacity: .65; }
  `,
})
export class DisponibilidadComponent implements OnInit, OnDestroy {
  private readonly api = inject(Api);
  private readonly avisos = inject(Avisos);
  private readonly sesion = inject(SesionService);

  readonly sucursales = signal<Sucursal[]>([]);
  readonly elegida = signal<string | null>(null);
  readonly carta = signal<CartaDeSucursal | null>(null);
  readonly error = signal('');
  readonly busqueda = signal('');
  readonly soloAgotados = signal(false);
  readonly guardando = signal<ReadonlySet<string>>(new Set());

  readonly cantidad = computed(() => this.carta()?.categorias.reduce((n, c) => n + c.productos.filter((p) => p.agotado).length, 0) ?? 0);
  readonly visibles = computed(() => {
    const buscado = sinAcentos(this.busqueda().trim());
    return (this.carta()?.categorias ?? [])
      .map((c) => ({ ...c, productos: c.productos.filter((p) => sinAcentos(p.nombre).includes(buscado) && (!this.soloAgotados() || p.agotado)) }))
      .filter((c) => c.productos.length);
  });

  // La tablet queda abierta todo el día: se pone al día sola (restablecimiento, otra persona marcando).
  private readonly reloj = setInterval(() => this.refrescar(), 60_000);

  async ngOnInit() {
    if (this.sesion.rol() !== 'tablet') {
      try {
        const activas = (await this.api.leer<Sucursal[]>('/sucursales')).filter((s) => s.activa);
        this.sucursales.set(activas);
        if (!activas.length) return this.error.set('Todavía no hay ningún local activo.');
        this.elegida.set(activas[0].id);
      } catch (e) {
        return this.error.set(explicar(e));
      }
    }
    await this.cargar();
  }

  ngOnDestroy() {
    clearInterval(this.reloj);
  }

  @HostListener('document:visibilitychange')
  refrescar() {
    if (!document.hidden && this.carta() && !this.guardando().size) this.cargar(true);
  }

  elegir(id: string) {
    this.elegida.set(id);
    this.carta.set(null);
    this.cargar();
  }

  async cargar(enSilencio = false) {
    const sucursal = this.elegida();
    if (!enSilencio) this.error.set('');
    if (!sucursal && this.sesion.rol() !== 'tablet') return this.ngOnInit();
    try {
      const carta = await this.api.leer<CartaDeSucursal>('/disponibilidad/carta', sucursal ? { sucursal } : {});
      // Si mientras tanto eligió otro local o tocó algo, esta respuesta ya es vieja.
      if (sucursal !== this.elegida() || (enSilencio && this.guardando().size)) return;
      this.carta.set(carta);
    } catch (e) {
      if (!enSilencio) this.error.set(explicar(e));
    }
  }

  async cambiar(p: Fila) {
    const agotado = !p.agotado;
    const sucursalId = this.carta()!.sucursal.id;
    this.marcar(p.id, agotado);
    this.guardando.update((s) => new Set(s).add(p.id));
    try {
      await this.api.cambiar('/disponibilidad', { productoId: p.id, agotado, sucursalId });
    } catch (e) {
      if (this.carta()?.sucursal.id === sucursalId) this.marcar(p.id, !agotado);
      this.avisos.mal(`No se guardó "${p.nombre}". ${explicar(e)}`);
    } finally {
      this.guardando.update((s) => new Set([...s].filter((id) => id !== p.id)));
    }
  }

  private marcar(id: string, agotado: boolean) {
    this.carta.update((c) => c && {
      ...c,
      categorias: c.categorias.map((cat) => ({ ...cat, productos: cat.productos.map((p) => (p.id === id ? { ...p, agotado } : p)) })),
    });
  }
}
