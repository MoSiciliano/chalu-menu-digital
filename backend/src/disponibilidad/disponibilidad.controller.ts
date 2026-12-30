import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SucursalScopeGuard } from '../common/guards/sucursal-scope.guard';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { DisponibilidadService } from './disponibilidad.service';
import { MarcarDisponibilidadDto } from './dto/disponibilidad.dto';

/**
 * Lo único que toca una tablet. Sin acceso a precios, productos ni nada más.
 */
@Controller('disponibilidad')
@UseGuards(JwtAuthGuard, SucursalScopeGuard)
export class DisponibilidadController {
  constructor(private readonly servicio: DisponibilidadService) {}

  @Get()
  estado(@UsuarioDelRequest() u: UsuarioActual, @Query('sucursal') sucursal?: string) {
    return this.servicio.estadoDeSucursal(u, sucursal);
  }

  /** La pantalla de la tablet: todos los productos y cuáles se agotaron. */
  @Get('carta')
  carta(@UsuarioDelRequest() u: UsuarioActual, @Query('sucursal') sucursal?: string) {
    return this.servicio.cartaDeSucursal(u, sucursal);
  }

  @Patch()
  marcar(@UsuarioDelRequest() u: UsuarioActual, @Body() dto: MarcarDisponibilidadDto) {
    return this.servicio.marcar(u, dto);
  }
}
