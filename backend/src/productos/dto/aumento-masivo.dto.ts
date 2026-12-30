import { IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

/**
 * "Subir todos los cafés un 12%". Con la inflación argentina esta es LA
 * operación del panel: si hay que editar 40 productos de a uno, la dueña
 * no lo va a usar.
 */
export class AumentoMasivoDto {
  /** Porcentaje. 12 = +12%. Negativo baja. */
  @IsNumber()
  @Min(-90)
  @Max(300)
  porcentaje: number;

  /** Si no se pasa, aplica a todo el negocio. */
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  categoriaIds?: string[];

  /** A cuánto redondear: 100 = a la centena. 0 = sin redondeo. */
  @IsOptional()
  @IsIn([0, 10, 50, 100, 500, 1000])
  redondearA?: number;

  /** true = solo devuelve qué pasaría, sin guardar. */
  @IsOptional()
  @IsBoolean()
  simular?: boolean;
}
