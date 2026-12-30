import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DisponibilidadSucursal } from '../productos/disponibilidad-sucursal.entity';
import { Sucursal } from '../sucursales/sucursal.entity';
import { Producto } from '../productos/producto.entity';
import { DisponibilidadService } from './disponibilidad.service';
import { DisponibilidadController } from './disponibilidad.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DisponibilidadSucursal, Sucursal, Producto])],
  providers: [DisponibilidadService],
  controllers: [DisponibilidadController],
  exports: [DisponibilidadService],
})
export class DisponibilidadModule {}
