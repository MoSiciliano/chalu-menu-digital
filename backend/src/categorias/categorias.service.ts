import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { Categoria } from './categoria.entity';
import { CloudinaryService } from '../fotos/cloudinary.service';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { BaseTenantService } from '../common/tenant/base-tenant.service';

@Injectable()
export class CategoriasService extends BaseTenantService<Categoria> {
  constructor(@InjectRepository(Categoria) repo: Repository<Categoria>, private readonly nube: CloudinaryService) {
    super(repo, 'negocio', 'Categoría');
  }

  /** La base borra sus productos en cadena; las fotos hay que borrarlas aparte. */
  async remove(u: UsuarioActual, id: string): Promise<void> {
    const { productos } = await this.findOne(u, id);
    await super.remove(u, id);
    await this.nube.borrar(productos.map((p) => p.fotoPublicId));
  }

  protected relacionesPorDefecto(): FindOptionsRelations<Categoria> {
    return { productos: true };
  }
}
