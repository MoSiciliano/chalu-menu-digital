import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsArray, ArrayMaxSize, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsUUID, Max, Min, ValidateNested,
} from 'class-validator';
import { DIAS_SEMANA, DiaSemana } from '../../common/dias-semana';
import { Hora, Slug, Texto, TextoLibre } from '../../common/validacion/campos';

export class ComboItemDto {
  @IsOptional() @IsUUID() productoId?: string;
  @IsOptional() @TextoLibre(120) textoLibre?: string;
  @IsOptional() @IsInt() @Min(1) @Max(99) cantidad?: number;
  @IsOptional() @IsInt() @Min(0) @Max(9999) orden?: number;
}

export class CrearComboDto {
  @Texto(120) nombre: string;
  @Slug() slug: string;
  @IsOptional() @TextoLibre(1000) descripcion?: string;

  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(99999999) precio?: number;
  @IsOptional() @IsBoolean() precioPendiente?: boolean;

  @IsOptional() @Hora()
  desdeHora?: string;

  @IsOptional() @Hora()
  hastaHora?: string;

  @IsOptional() @IsArray() @IsIn(DIAS_SEMANA, { each: true }) diasDisponibles?: DiaSemana[];
  @IsOptional() @IsInt() @Min(0) @Max(9999) orden?: number;
  @IsOptional() @IsBoolean() activo?: boolean;

  @IsOptional() @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => ComboItemDto)
  items?: ComboItemDto[];
}

export class ActualizarComboDto extends PartialType(CrearComboDto) {}
