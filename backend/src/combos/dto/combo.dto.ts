import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Min, ValidateNested,
} from 'class-validator';

export class ComboItemDto {
  @IsOptional() @IsUUID() productoId?: string;
  @IsOptional() @IsString() textoLibre?: string;
  @IsOptional() @IsInt() @Min(1) cantidad?: number;
  @IsOptional() @IsInt() @Min(0) orden?: number;
}

export class CrearComboDto {
  @IsString() nombre: string;
  @IsString() slug: string;
  @IsOptional() @IsString() descripcion?: string;

  @IsOptional() @IsNumber() precio?: number;
  @IsOptional() @IsBoolean() precioPendiente?: boolean;

  @IsOptional() @Matches(/^\d{2}:\d{2}$/, { message: 'La hora va como HH:MM' })
  desdeHora?: string;

  @IsOptional() @Matches(/^\d{2}:\d{2}$/, { message: 'La hora va como HH:MM' })
  hastaHora?: string;

  @IsOptional() @IsArray() diasDisponibles?: string[];
  @IsOptional() @IsInt() @Min(0) orden?: number;
  @IsOptional() @IsBoolean() activo?: boolean;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ComboItemDto)
  items?: ComboItemDto[];
}

export class ActualizarComboDto extends PartialType(CrearComboDto) {}
