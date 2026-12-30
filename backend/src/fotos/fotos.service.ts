import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { Negocio } from '../negocios/negocio.entity';
import { Producto } from '../productos/producto.entity';
import { CloudinaryService } from './cloudinary.service';

export interface FotoPublica {
  url: string;
  srcset: string | null;
  alt: string;
  posicion: string | null;
  /** true = no es una foto de este producto. */
  ilustrativa: boolean;
}

@Injectable()
export class FotosService {
  constructor(
    private readonly ds: DataSource,
    private readonly nube: CloudinaryService,
  ) {}

  /** Qué foto mostrar: la subida desde el panel le gana a la que vino con el diseño. */
  publica(p: Producto): FotoPublica | null {
    const subida = p.fotoPublicId ? this.nube.direcciones(p.fotoPublicId) : null;
    if (subida) return { ...subida, alt: p.nombre, posicion: null, ilustrativa: false };
    if (!p.fotoUrl) return null;
    return { url: p.fotoUrl, srcset: null, alt: p.fotoAlt ?? p.nombre, posicion: p.fotoPosicion ?? null, ilustrativa: !p.tieneFotoReal };
  }

  async poner(u: UsuarioActual, productoId: string, bytes: Buffer | undefined): Promise<FotoPublica | null> {
    if (!bytes || !this.esImagen(bytes)) throw new BadRequestException('Tiene que ser una foto JPG, PNG o WebP.');
    // Primero que el producto sea de este negocio; recién después, subir.
    await this.producto(u, productoId);
    const { slug } = await this.ds.getRepository(Negocio).findOneByOrFail({ id: u.negocioId });
    // Nombre nuevo cada vez: así la foto se puede guardar para siempre en el celu.
    const nueva = `${slug}/${randomUUID()}`;
    await this.nube.subir(bytes, slug, nueva);
    try {
      return await this.reemplazar(u, productoId, nueva);
    } catch (error) {
      await this.nube.borrar([nueva]);
      throw error;
    }
  }

  async quitar(u: UsuarioActual, productoId: string): Promise<FotoPublica | null> {
    await this.producto(u, productoId);
    return this.reemplazar(u, productoId, null);
  }

  private async reemplazar(u: UsuarioActual, id: string, nueva: string | null): Promise<FotoPublica | null> {
    let anterior: string | null | undefined;
    const p = await this.ds.transaction(async (tx) => {
      // Con la fila tomada, dos subidas a la vez no se olvidan ninguna foto.
      const repo = tx.getRepository(Producto);
      await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      const producto = await this.producto(u, id, tx.getRepository(Producto));
      anterior = producto.fotoPublicId;
      producto.fotoPublicId = nueva;
      return repo.save(producto);
    });
    await this.nube.borrar([anterior]);
    return this.publica(p);
  }

  private async producto(u: UsuarioActual, id: string, repo = this.ds.getRepository(Producto)): Promise<Producto> {
    const p = await repo.findOne({ where: { id, categoria: { negocio: { id: u.negocioId } } } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    return p;
  }

  /** Por los primeros bytes: el nombre y el tipo los escribe quien la manda. */
  private esImagen(b: Buffer): boolean {
    const jpg = b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp = b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP';
    return jpg || png || webp;
  }
}
