import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';

/** Un celu usa 700 o 1000 según su pantalla; más medidas gastan cupo sin que se note. */
const ANCHOS = [400, 700, 1000];

/**
 * Lo único que habla con Cloudinary. El secreto no sale de esta clase: ni al
 * panel, ni a la carta, ni a los registros.
 */
@Injectable()
export class CloudinaryService {
  private readonly log = new Logger('Cloudinary');
  private readonly nube: string;
  private readonly clave: string;
  private readonly secreto: string;
  private readonly api: string;

  constructor(config: ConfigService) {
    this.nube = config.get<string>('CLOUDINARY_CLOUD_NAME') ?? '';
    this.clave = config.get<string>('CLOUDINARY_API_KEY') ?? '';
    this.secreto = config.get<string>('CLOUDINARY_API_SECRET') ?? '';
    // Solo la cambian las pruebas.
    this.api = config.get<string>('CLOUDINARY_API') || 'https://api.cloudinary.com';
  }

  async subir(bytes: Buffer, carpeta: string, publicId: string): Promise<void> {
    await this.llamar('upload', {
      public_id: publicId,
      // Las cuentas nuevas arman las carpetas con esto; las viejas, con el public_id.
      asset_folder: carpeta,
      allowed_formats: 'jpg,png,webp',
      // Se guarda ya achicada: el original no ocupa cupo.
      transformation: 'c_limit,h_2000,w_2000',
    }, bytes);
  }

  /** Si falla no frena a nadie: queda una foto suelta en Cloudinary, y queda dicho. */
  async borrar(publicIds: (string | null | undefined)[]): Promise<void> {
    await Promise.all(publicIds.filter((id): id is string => !!id).map(async (id) => {
      try {
        await this.llamar('destroy', { public_id: id, invalidate: 'true' });
      } catch {
        this.log.warn(`quedó sin borrar: ${id}`);
      }
    }));
  }

  /** null si todavía no hay claves: la carta sigue, sin esa foto. */
  direcciones(publicId: string): { url: string; srcset: string } | null {
    if (!this.nube || !this.secreto) return null;
    const una = (ancho: number) => {
      const transformacion = `c_limit,f_auto,q_auto,w_${ancho}`;
      // Firmada: con "strict transformations" nadie gasta el cupo pidiendo otras medidas.
      const firma = createHash('sha1').update(`${transformacion}/${publicId}${this.secreto}`).digest('base64url').slice(0, 8);
      return `https://res.cloudinary.com/${this.nube}/image/upload/s--${firma}--/${transformacion}/v1/${publicId}`;
    };
    return { url: una(700), srcset: ANCHOS.map((a) => `${una(a)} ${a}w`).join(', ') };
  }

  private async llamar(accion: 'upload' | 'destroy', params: Record<string, string>, bytes?: Buffer): Promise<void> {
    if (!this.nube) throw new ServiceUnavailableException('Todavía no se pueden subir fotos: falta configurar Cloudinary.');
    const firmados: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
    const texto = Object.keys(firmados).sort().map((k) => `${k}=${firmados[k]}`).join('&');
    const cuerpo = new FormData();
    for (const [k, v] of Object.entries(firmados)) cuerpo.append(k, v);
    cuerpo.append('api_key', this.clave);
    cuerpo.append('signature', createHash('sha1').update(texto + this.secreto).digest('hex'));
    if (bytes) cuerpo.append('file', new Blob([new Uint8Array(bytes)]), 'foto');

    try {
      const r = await fetch(`${this.api}/v1_1/${this.nube}/image/${accion}`, { method: 'POST', body: cuerpo, signal: AbortSignal.timeout(30_000) });
      if (r.ok) return;
      this.log.error(`${accion}: respondió ${r.status}. ${(await r.text()).slice(0, 200).replaceAll(this.clave, '***')}`);
    } catch (error) {
      this.log.error(`${accion}: ${(error as Error).message}`);
    }
    throw new BadGatewayException('Cloudinary no respondió bien. Probá de nuevo en un rato.');
  }
}
