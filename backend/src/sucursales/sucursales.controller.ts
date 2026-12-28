import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { SucursalesService } from './sucursales.service';
import { CrearSucursalDto, ActualizarSucursalDto } from './dto/sucursal.dto';

@Controller('sucursales')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SucursalesController {
  constructor(private readonly servicio: SucursalesService) {}

  /** Las tablets también la leen: necesitan saber cuál es su local. */
  @Get()
  listar(@UsuarioDelRequest() u: UsuarioActual) {
    return this.servicio.findAll(u);
  }

  @Post()
  @Roles('duena')
  crear(@UsuarioDelRequest() u: UsuarioActual, @Body() dto: CrearSucursalDto) {
    return this.servicio.create(u, dto as any);
  }

  @Patch(':id')
  @Roles('duena', 'encargada')
  actualizar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string, @Body() dto: ActualizarSucursalDto) {
    return this.servicio.update(u, id, dto as any);
  }

  @Delete(':id')
  @Roles('duena')
  borrar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) {
    return this.servicio.remove(u, id);
  }
}
