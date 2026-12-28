import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Combo } from './combo.entity';
import { ComboItem } from './combo-item.entity';
import { CombosService } from './combos.service';
import { CombosController } from './combos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Combo, ComboItem])],
  providers: [CombosService],
  controllers: [CombosController],
  exports: [CombosService],
})
export class CombosModule {}
