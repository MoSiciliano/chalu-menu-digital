import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { UsuariosService } from './usuarios.service';
import { CrearUsuarioDto, CambiarPasswordDto } from './dto/usuario.dto';

/** Solo la dueña administra accesos. Ni las encargadas ni las tablets. */
@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('duena')
export class UsuariosController {
  constructor(private readonly servicio: UsuariosService) {}

  @Get()
  listar(@UsuarioDelRequest() u: UsuarioActual) {
    return this.servicio.listar(u);
  }

  @Post()
  crear(@UsuarioDelRequest() u: UsuarioActual, @Body() dto: CrearUsuarioDto) {
    return this.servicio.crear(u, dto);
  }

  @Patch(':id/password')
  password(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string, @Body() dto: CambiarPasswordDto) {
    return this.servicio.cambiarPassword(u, id, dto.password);
  }

  @Patch(':id/reactivar')
  reactivar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) {
    return this.servicio.reactivar(u, id);
  }

  @Delete(':id')
  desactivar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) {
    return this.servicio.desactivar(u, id);
  }
}
