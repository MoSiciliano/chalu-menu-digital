import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { TextoLibre } from '../../common/validacion/campos';

export class MarcarDisponibilidadDto {
  @IsUUID()
  productoId: string;

  @IsBoolean()
  agotado: boolean;

  /** La dueña y las encargadas tienen que decir cuál. Una tablet no: es la suya. */
  @IsOptional()
  @IsUUID()
  sucursalId?: string;

  @IsOptional()
  @TextoLibre(140)
  notaLocal?: string;
}
