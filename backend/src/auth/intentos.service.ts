import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAXIMO = 20;
const VENTANA_MS = 15 * 60_000;
const TOPE_DE_CUENTAS = 10_000;

/**
 * Freno por cuenta, además del que ya hay por IP: quien reparte los intentos
 * entre muchas IP choca igual. Cuenta también emails que no existen, para no
 * delatar cuáles sí. No corta sesiones ya abiertas.
 *
 * Vive en memoria: alcanza mientras la API corra en un solo proceso.
 */
@Injectable()
export class IntentosService {
  private readonly fallos = new Map<string, { cantidad: number; hasta: number }>();

  revisar(email: string): void {
    const f = this.fallos.get(email);
    if (f && f.hasta > Date.now() && f.cantidad >= MAXIMO) {
      throw new HttpException('Demasiados intentos. Probá de nuevo en unos minutos.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  fallo(email: string): void {
    const ahora = Date.now();
    const f = this.fallos.get(email);
    if (f && f.hasta > ahora) {
      f.cantidad++;
      return;
    }
    // Que inventar emails no llene la memoria: se van los más viejos.
    this.fallos.delete(email);
    if (this.fallos.size >= TOPE_DE_CUENTAS) this.fallos.delete(this.fallos.keys().next().value as string);
    this.fallos.set(email, { cantidad: 1, hasta: ahora + VENTANA_MS });
  }

  acierto(email: string): void {
    this.fallos.delete(email);
  }
}
