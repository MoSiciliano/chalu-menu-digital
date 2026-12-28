import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { DisponibilidadService } from '../disponibilidad/disponibilidad.service';

/**
 * "El restablecimiento diario de disponibilidad es configurable" — presupuesto 01.
 *
 * Corre cada 15 minutos y, para cada negocio, mira si ya es la hora que tiene
 * configurada en SU zona horaria. Cuando da, limpia los "agotado" de todas sus
 * sucursales para que el local abra con la carta entera.
 *
 * Por qué cada 15 minutos y no un cron por negocio: así un negocio nuevo no
 * necesita que alguien registre un cron a mano. La configuración vive en la
 * base, no en el código.
 */
@Injectable()
export class ResetDiarioService {
  private readonly log = new Logger(ResetDiarioService.name);
  /** Para no repetir el reset si el cron cae dos veces en la misma ventana. */
  private readonly ultimoReset = new Map<string, string>();

  constructor(
    @InjectRepository(Negocio) private readonly negocios: Repository<Negocio>,
    private readonly disponibilidad: DisponibilidadService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async revisar(): Promise<void> {
    const negocios = await this.negocios.find({
      where: { resetDiarioActivo: true },
      relations: { sucursales: true },
    });

    for (const negocio of negocios) {
      try {
        if (!this.esLaHora(negocio)) continue;

        const hoy = this.fechaLocal(negocio);
        if (this.ultimoReset.get(negocio.id) === hoy) continue;

        const ids = negocio.sucursales.map((s) => s.id);
        const limpiados = await this.disponibilidad.restablecerVarias(ids);
        this.ultimoReset.set(negocio.id, hoy);
        this.log.log(
          `Reset diario de ${negocio.nombre}: ${limpiados} productos vueltos a disponible en ${ids.length} sucursal(es)`,
        );
      } catch (e) {
        // Un negocio mal configurado no puede tumbar el reset de los demás.
        this.log.error(`Falló el reset de ${negocio.slug}: ${(e as Error).message}`);
      }
    }
  }

  private partesLocales(negocio: Negocio): { fecha: string; hora: number; minuto: number } {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: negocio.zonaHoraria,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
    const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    return {
      fecha: `${p.year}-${p.month}-${p.day}`,
      hora: Number(p.hour),
      minuto: Number(p.minute),
    };
  }

  private fechaLocal(negocio: Negocio): string {
    return this.partesLocales(negocio).fecha;
  }

  /** Ventana de 10 minutos a partir de la hora configurada. */
  private esLaHora(negocio: Negocio): boolean {
    const [h, m] = (negocio.resetDiarioHora ?? '07:00').split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return false;
    const ahora = this.partesLocales(negocio);
    const minutosAhora = ahora.hora * 60 + ahora.minuto;
    const minutosObjetivo = h * 60 + m;
    return minutosAhora >= minutosObjetivo && minutosAhora < minutosObjetivo + 10;
  }
}
