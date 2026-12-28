import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sucursal } from './sucursal.entity';
import { BaseTenantService } from '../common/tenant/base-tenant.service';

@Injectable()
export class SucursalesService extends BaseTenantService<Sucursal> {
  constructor(@InjectRepository(Sucursal) repo: Repository<Sucursal>) {
    super(repo, 'negocio', 'Sucursal');
  }

  async porSlug(negocioId: string, slug: string): Promise<Sucursal | null> {
    return this.repo.findOne({ where: { slug, negocio: { id: negocioId }, activa: true } });
  }
}
