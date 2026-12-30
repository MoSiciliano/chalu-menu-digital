import { Directive, inject, OnInit, signal } from '@angular/core';
import { Api, explicar } from './api';
import { Avisos } from './avisos';

/**
 * Lo que comparten combos, categorías, locales y accesos: una lista donde
 * se abre un renglón para editarlo, o uno vacío para agregar.
 */
@Directive()
export abstract class ListaEditable<T extends { id: string }, B extends object> implements OnInit {
  protected readonly api = inject(Api);
  protected readonly avisos = inject(Avisos);

  readonly items = signal<T[] | null>(null);
  readonly error = signal('');
  readonly abierto = signal<string | null>(null);
  readonly errorFormulario = signal('');
  readonly guardando = signal(false);
  borrador!: B;

  protected abstract readonly ruta: string;
  protected abstract aBorrador(item?: T): B;
  /** Lo que viaja a la API, o un texto que explica qué falta. */
  protected abstract aDatos(borrador: B, item?: T): object | string;
  /** Otros datos que necesita la pantalla. */
  protected async acompanar(): Promise<void> {}

  ngOnInit() {
    this.cargar();
  }

  async cargar() {
    this.error.set('');
    try {
      const [items] = await Promise.all([this.api.leer<T[]>(this.ruta), this.acompanar()]);
      this.items.set(items);
    } catch (e) {
      this.error.set(explicar(e));
    }
  }

  abrir(item?: T) {
    this.errorFormulario.set('');
    this.borrador = this.aBorrador(item);
    this.abierto.set(item?.id ?? 'nuevo');
  }

  alternar(item: T) {
    if (this.abierto() === item.id) this.abierto.set(null);
    else this.abrir(item);
  }

  async guardar(item?: T) {
    const datos = this.aDatos(this.borrador, item);
    if (typeof datos === 'string') return this.errorFormulario.set(datos);
    await this.hacer(() => (item ? this.api.cambiar(`${this.ruta}/${item.id}`, datos) : this.api.crear(this.ruta, datos)), 'Guardado');
  }

  async borrar(item: T, pregunta: string) {
    if (confirm(pregunta)) await this.hacer(() => this.api.borrar(`${this.ruta}/${item.id}`), 'Borrado');
  }

  protected async hacer(tarea: () => Promise<unknown>, listo: string) {
    this.guardando.set(true);
    this.errorFormulario.set('');
    try {
      await tarea();
      this.abierto.set(null);
      this.avisos.bien(listo);
      await this.cargar();
    } catch (e) {
      if (this.abierto()) this.errorFormulario.set(explicar(e));
      else this.avisos.mal(explicar(e));
    } finally {
      this.guardando.set(false);
    }
  }
}
