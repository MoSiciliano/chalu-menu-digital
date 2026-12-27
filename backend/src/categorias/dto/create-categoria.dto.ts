import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Recorrido } from '../categoria.entity';

export class CreateCategoriaDto {
  @IsString()
  nombre: string;

  @IsString()
  slug: string;

  @IsUUID()
  negocioId: string;

  @IsOptional()
  @IsIn(['para_comer', 'para_tomar_algo'])
  recorrido?: Recorrido;

  @IsOptional()
  @IsString()
  grupo?: string;

  @IsOptional()
  @IsInt()
  orden?: number;

  @IsOptional()
  @IsString()
  avisoDisponibilidad?: string;

  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}
