import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { Categoria } from './categoria.entity';
import { BaseTenantService } from '../common/tenant/base-tenant.service';

@Injectable()
export class CategoriasService extends BaseTenantService<Categoria> {
  constructor(@InjectRepository(Categoria) repo: Repository<Categoria>) {
    super(repo, 'negocio', 'Categoría');
  }

  protected relacionesPorDefecto(): FindOptionsRelations<Categoria> {
    return { productos: true };
  }
}
