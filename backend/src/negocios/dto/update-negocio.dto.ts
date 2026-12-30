import { IsBoolean, IsOptional } from 'class-validator';
import { Hora, Texto, TextoLibre } from '../../common/validacion/campos';

export class UpdateNegocioDto {
  @IsOptional() @Texto(120) nombre?: string;
  @IsOptional() @TextoLibre(200) instagram?: string;
  @IsOptional() @TextoLibre(200) direccion?: string;
  @IsOptional() @TextoLibre(200) horario?: string;

  /** A qué hora vuelve todo a "disponible" cada día. */
  @IsOptional() @IsBoolean() resetDiarioActivo?: boolean;
  @IsOptional() @Hora() resetDiarioHora?: string;
}
