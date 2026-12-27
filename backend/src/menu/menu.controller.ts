import { Controller, Get, Query } from '@nestjs/common';
import { MenuService } from './menu.service';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  // GET /menu  o  GET /menu?negocio=chalu-pasteleria
  @Get()
  getMenu(@Query('negocio') slugNegocio?: string) {
    return this.menuService.getMenu(slugNegocio);
  }
}
