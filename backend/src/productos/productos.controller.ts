import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { FotosService } from '../fotos/fotos.service';
import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { AumentoMasivoDto } from './dto/aumento-masivo.dto';

@Controller('productos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('duena', 'encargada')
export class ProductosController {
  constructor(
    private readonly servicio: ProductosService,
    private readonly fotos: FotosService,
  ) {}

  @Get() async listar(@UsuarioDelRequest() u: UsuarioActual, @Query('categoriaId') categoriaId?: string) {
    const productos = await this.servicio.findAll(u, categoriaId);
    return productos.map((p) => ({ ...p, foto: this.fotos.publica(p) }));
  }

  /** "Estos N precios no se tocan desde hace rato." */
  @Get('sin-confirmar') sinConfirmar(@UsuarioDelRequest() u: UsuarioActual) {
    return this.servicio.sinConfirmar(u);
  }

  /** Simular primero (simular:true), aplicar después. */
  @Post('aumento-masivo')
  @Roles('duena')
  aumento(@UsuarioDelRequest() u: UsuarioActual, @Body() dto: AumentoMasivoDto) {
    return this.servicio.aumentoMasivo(u, dto);
  }

  @Get(':id') uno(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) { return this.servicio.findOne(u, id); }
  @Post() crear(@UsuarioDelRequest() u: UsuarioActual, @Body() dto: CreateProductoDto) { return this.servicio.create(u, dto); }
  @Patch(':id') actualizar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string, @Body() dto: UpdateProductoDto) { return this.servicio.update(u, id, dto); }
  @Delete(':id') borrar(@UsuarioDelRequest() u: UsuarioActual, @Param('id') id: string) { return this.servicio.remove(u, id); }
}
