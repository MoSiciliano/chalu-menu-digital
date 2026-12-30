import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Combo } from './combo.entity';
import { ComboItem } from './combo-item.entity';
import { Producto } from '../productos/producto.entity';
import { CombosService } from './combos.service';
import { CombosController } from './combos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Combo, ComboItem, Producto])],
  providers: [CombosService],
  controllers: [CombosController],
  exports: [CombosService],
})
export class CombosModule {}
