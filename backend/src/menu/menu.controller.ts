import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { MenuService } from './menu.service';

/** Público: sin login. Es lo que abre el QR de la mesa. */
@Controller('menu')
export class MenuController {
  constructor(private readonly servicio: MenuService) {}

  @Get()
  getMenu(@Query('negocio') negocio = 'chalu', @Query('sucursal') sucursal?: string) {
    // ?negocio[]=x llega como array u objeto: no es algo que mande el menú.
    if (typeof negocio !== 'string' || (sucursal !== undefined && typeof sucursal !== 'string')) {
      throw new BadRequestException('Parámetros inválidos');
    }
    return this.servicio.getMenu(negocio, sucursal);
  }
}
