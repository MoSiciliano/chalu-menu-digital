import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { Combo } from './combo.entity';
import { BaseTenantService } from '../common/tenant/base-tenant.service';

@Injectable()
export class CombosService extends BaseTenantService<Combo> {
  constructor(@InjectRepository(Combo) repo: Repository<Combo>) {
    super(repo, 'negocio', 'Combo');
  }

  protected relacionesPorDefecto(): FindOptionsRelations<Combo> {
    return { items: { producto: true } };
  }
}
