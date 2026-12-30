import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Slug, Texto, TextoLibre } from '../../common/validacion/campos';

export class CrearSucursalDto {
  @Texto(120) nombre: string;
  @Slug() slug: string;
  @IsOptional() @TextoLibre(200) direccion?: string;
  @IsOptional() @TextoLibre(200) horario?: string;
  @IsOptional() @IsInt() @Min(0) @Max(9999) orden?: number;
  @IsOptional() @IsBoolean() activa?: boolean;
}

export class ActualizarSucursalDto extends PartialType(CrearSucursalDto) {}
