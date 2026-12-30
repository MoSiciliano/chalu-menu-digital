import { IsEmail, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { TextoLibre } from '../../common/validacion/campos';

export class CrearUsuarioDto {
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MaxLength(72) // bcrypt ignora lo que pase de ahí
  @MinLength(8, { message: 'La contraseña tiene que tener al menos 8 caracteres' })
  password: string;

  @IsOptional()
  @TextoLibre(120)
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
  @MaxLength(72)
  @MinLength(8, { message: 'La contraseña tiene que tener al menos 8 caracteres' })
  password: string;
}
