import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { ResetDiarioService } from './reset-diario.service';
import { DisponibilidadModule } from '../disponibilidad/disponibilidad.module';

@Module({
  imports: [ScheduleModule.forRoot(), TypeOrmModule.forFeature([Negocio]), DisponibilidadModule],
  providers: [ResetDiarioService],
})
export class TareasModule {}
