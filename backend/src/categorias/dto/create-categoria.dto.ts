import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';
import { Recorrido } from '../categoria.entity';

export class CreateCategoriaDto {
  @IsString()
  nombre: string;

  @IsString()
  slug: string;

  // El negocio NO viaja en el payload: sale del token del usuario.
  // Si lo aceptáramos acá, un cliente podría escribir en otro negocio.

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
