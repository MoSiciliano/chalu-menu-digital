import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { Negocio } from './negocio.entity';

@Injectable()
export class NegociosService {
  constructor(
    @InjectRepository(Negocio)
    private readonly negociosRepo: Repository<Negocio>,
  ) {}

  findAll(): Promise<Negocio[]> {
    return this.negociosRepo.find();
  }

  async findOne(id: string): Promise<Negocio> {
    const negocio = await this.negociosRepo.findOne({ where: { id } });
    if (!negocio) {
      throw new NotFoundException(`No existe el negocio ${id}`);
    }
    return negocio;
  }

  async update(id: string, dto: UpdateNegocioDto): Promise<Negocio> {
    const negocio = await this.findOne(id);
    Object.assign(negocio, dto);
    return this.negociosRepo.save(negocio);
  }
}
