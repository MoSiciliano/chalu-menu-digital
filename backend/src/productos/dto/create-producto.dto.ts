import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { DIAS_SEMANA, DiaSemana } from '../../common/dias-semana';
import { Disponibilidad } from '../producto.entity';

export class CreateProductoDto {
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsUUID()
  categoriaId: string;

  @IsOptional()
  @IsInt()
  orden?: number;

  @IsOptional()
  @IsNumberString()
  precio?: string;

  @IsOptional()
  @IsNumberString()
  precioS?: string;

  @IsOptional()
  @IsNumberString()
  precioM?: string;

  @IsOptional()
  @IsNumberString()
  precioL?: string;

  @IsOptional()
  @IsBoolean()
  precioPendiente?: boolean;

  @IsOptional()
  @IsIn(['siempre', 'dias_especificos', 'variable_stock'])
  disponibilidad?: Disponibilidad;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(DIAS_SEMANA, { each: true })
  diasDisponibles?: DiaSemana[];

  @IsOptional()
  @IsString()
  notaDisponibilidad?: string;

  @IsOptional()
  @IsString()
  fotoUrl?: string;

  @IsOptional()
  @IsBoolean()
  tieneFotoReal?: boolean;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
