import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CrearSucursalDto {
  @IsString() nombre: string;
  @IsString() slug: string;
  @IsOptional() @IsString() direccion?: string;
  @IsOptional() @IsString() horario?: string;
  @IsOptional() @IsInt() @Min(0) orden?: number;
  @IsOptional() @IsBoolean() activa?: boolean;
}

export class ActualizarSucursalDto extends PartialType(CrearSucursalDto) {}
