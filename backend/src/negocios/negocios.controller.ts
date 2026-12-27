import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { NegociosService } from './negocios.service';

@UseGuards(JwtAuthGuard)
@Controller('negocios')
export class NegociosController {
  constructor(private readonly negociosService: NegociosService) {}

  @Get()
  findAll() {
    return this.negociosService.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNegocioDto) {
    return this.negociosService.update(id, dto);
  }
}
