import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { Categoria } from '../categorias/categoria.entity';
import { Combo } from '../combos/combo.entity';
import { Sucursal } from '../sucursales/sucursal.entity';
import { DisponibilidadSucursal } from '../productos/disponibilidad-sucursal.entity';
import { MenuService } from './menu.service';
import { MenuController } from './menu.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Negocio, Categoria, Combo, Sucursal, DisponibilidadSucursal])],
  providers: [MenuService],
  controllers: [MenuController],
})
export class MenuModule {}
