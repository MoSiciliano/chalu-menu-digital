import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Precio, Texto, TextoLibre } from '../../common/validacion/campos';
import { DIAS_SEMANA, DiaSemana } from '../../common/dias-semana';
import { Disponibilidad } from '../producto.entity';

export class CreateProductoDto {
  @Texto(120)
  nombre: string;

  @IsOptional()
  @TextoLibre(1000)
  descripcion?: string;

  @IsUUID()
  categoriaId: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;

  @IsOptional()
  @Precio()
  precio?: string;

  @IsOptional()
  @Precio()
  precioS?: string;

  @IsOptional()
  @Precio()
  precioM?: string;

  @IsOptional()
  @Precio()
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
  @TextoLibre(300)
  notaDisponibilidad?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
