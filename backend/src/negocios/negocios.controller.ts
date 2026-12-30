import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { NegociosService } from './negocios.service';

@Controller('negocios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('duena', 'encargada')
export class NegociosController {
  constructor(private readonly negociosService: NegociosService) {}

  @Get()
  findAll(@UsuarioDelRequest() u: UsuarioActual) {
    return this.negociosService.findAll(u);
  }

  @Patch(':id')
  update(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string, @Body() dto: UpdateNegocioDto) {
    return this.negociosService.update(u, id, dto);
  }
}
