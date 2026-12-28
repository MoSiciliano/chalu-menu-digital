import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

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
  @IsString()
  notaLocal?: string;
}
