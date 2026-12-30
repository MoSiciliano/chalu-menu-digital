import { Injectable, signal } from '@angular/core';

/** El cartelito de abajo: "Guardado", "No se guardó"... */
@Injectable({ providedIn: 'root' })
export class Avisos {
  readonly actual = signal<{ texto: string; malo: boolean } | null>(null);
  private reloj?: ReturnType<typeof setTimeout>;

  bien(texto: string) { this.mostrar(texto, false, 3000); }
  mal(texto: string) { this.mostrar(texto, true, 7000); }

  private mostrar(texto: string, malo: boolean, ms: number) {
    clearTimeout(this.reloj);
    this.actual.set({ texto, malo });
    this.reloj = setTimeout(() => this.actual.set(null), ms);
  }
}
