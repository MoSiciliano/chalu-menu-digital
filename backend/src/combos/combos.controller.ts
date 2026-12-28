import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { CombosService } from './combos.service';
import { CrearComboDto, ActualizarComboDto } from './dto/combo.dto';

@Controller('combos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('duena', 'encargada')
export class CombosController {
  constructor(private readonly servicio: CombosService) {}

  @Get() listar(@UsuarioDelRequest() u: UsuarioActual) { return this.servicio.findAll(u); }
  @Get(':id') uno(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) { return this.servicio.findOne(u, id); }
  @Post() crear(@UsuarioDelRequest() u: UsuarioActual, @Body() dto: CrearComboDto) { return this.servicio.create(u, dto as any); }
  @Patch(':id') actualizar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string, @Body() dto: ActualizarComboDto) { return this.servicio.update(u, id, dto as any); }
  @Delete(':id') borrar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) { return this.servicio.remove(u, id); }
}
