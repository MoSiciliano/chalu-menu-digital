import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { Slug, Texto, TextoLibre } from '../../common/validacion/campos';
import { Recorrido } from '../categoria.entity';

export class CreateCategoriaDto {
  @Texto(120)
  nombre: string;

  @Slug()
  slug: string;

  // El negocio NO viaja en el payload: sale del token del usuario.
  // Si lo aceptáramos acá, un cliente podría escribir en otro negocio.

  @IsOptional()
  @IsIn(['para_comer', 'para_tomar_algo', 'combos'])
  recorrido?: Recorrido;

  @IsOptional()
  @TextoLibre(120)
  grupo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;

  @IsOptional()
  @TextoLibre(500)
  avisoDisponibilidad?: string;

  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}
