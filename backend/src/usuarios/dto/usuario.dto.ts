import { IsEmail, IsIn, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CrearUsuarioDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña tiene que tener al menos 8 caracteres' })
  password: string;

  @IsOptional()
  @IsString()
  nombre?: string;

  @IsIn(['duena', 'encargada', 'tablet'])
  rol: 'duena' | 'encargada' | 'tablet';

  /** Obligatorio si el rol es 'tablet'. */
  @IsOptional()
  @IsUUID()
  sucursalId?: string | null;
}

export class CambiarPasswordDto {
  @IsString()
  @MinLength(8)
  password: string;
}
