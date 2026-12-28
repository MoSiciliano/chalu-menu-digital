import { Controller, Get, Query } from '@nestjs/common';
import { MenuService } from './menu.service';

/** Público: sin login. Es lo que abre el QR de la mesa. */
@Controller('menu')
export class MenuController {
  constructor(private readonly servicio: MenuService) {}

  @Get()
  getMenu(@Query('negocio') negocio = 'chalu', @Query('sucursal') sucursal?: string) {
    return this.servicio.getMenu(negocio, sucursal);
  }
}
