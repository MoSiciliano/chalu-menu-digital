import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateProductoDto } from './create-producto.dto';

export class UpdateProductoDto extends PartialType(CreateProductoDto) {
  /** "Este precio está bien", sin tener que reescribirlo. */
  @IsOptional()
  @IsBoolean()
  precioConfirmado?: boolean;
}
