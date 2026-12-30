import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { Negocio } from './negocio.entity';

/** Cada usuario ve y edita SU negocio. No hay forma de nombrar otro. */
@Injectable()
export class NegociosService {
  constructor(
    @InjectRepository(Negocio)
    private readonly negociosRepo: Repository<Negocio>,
  ) {}

  findAll(u: UsuarioActual): Promise<Negocio[]> {
    return this.negociosRepo.find({ where: { id: u.negocioId } });
  }

  async update(u: UsuarioActual, id: string, dto: UpdateNegocioDto): Promise<Negocio> {
    const negocio = id === u.negocioId ? await this.negociosRepo.findOne({ where: { id } }) : null;
    if (!negocio) throw new NotFoundException('Negocio no encontrado');
    Object.assign(negocio, dto);
    return this.negociosRepo.save(negocio);
  }
}
