import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './categoria.entity';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria)
    private readonly categoriasRepo: Repository<Categoria>,
  ) {}

  findAll(negocioId?: string): Promise<Categoria[]> {
    return this.categoriasRepo.find({
      where: negocioId ? { negocioId } : {},
      relations: { productos: true },
      order: { orden: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Categoria> {
    const categoria = await this.categoriasRepo.findOne({
      where: { id },
      relations: { productos: true },
    });
    if (!categoria) {
      throw new NotFoundException(`No existe la categoría ${id}`);
    }
    return categoria;
  }

  create(dto: CreateCategoriaDto): Promise<Categoria> {
    const categoria = this.categoriasRepo.create(dto);
    return this.categoriasRepo.save(categoria);
  }

  async update(id: string, dto: UpdateCategoriaDto): Promise<Categoria> {
    const categoria = await this.findOne(id);
    Object.assign(categoria, dto);
    return this.categoriasRepo.save(categoria);
  }

  async remove(id: string): Promise<void> {
    const categoria = await this.findOne(id);
    await this.categoriasRepo.remove(categoria);
  }
}
