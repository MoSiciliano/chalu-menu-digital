import { Controller, Delete, Param, ParseUUIDPipe, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsuarioDelRequest } from '../common/decorators/usuario-actual.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsuarioActual } from '../common/tenant/usuario-actual';
import { FotosService } from './fotos.service';

/** El panel la achica antes de mandarla; esto es el tope para quien no use el panel. */
const PESO_MAXIMO = 8 * 1024 * 1024;

@Controller('productos/:id/foto')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('duena', 'encargada')
export class FotosController {
  constructor(private readonly servicio: FotosService) {}

  // Los guards corren antes: a quien no tiene permiso ni se le recibe el archivo.
  @Post()
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  @UseInterceptors(FileInterceptor('foto', { limits: { fileSize: PESO_MAXIMO, files: 1, fields: 5 } }))
  poner(@UsuarioDelRequest() u: UsuarioActual, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() archivo?: { buffer: Buffer }) {
    return this.servicio.poner(u, id, archivo?.buffer).then((foto) => ({ foto }));
  }

  @Delete()
  quitar(@UsuarioDelRequest() u: UsuarioActual, @Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.quitar(u, id).then((foto) => ({ foto }));
  }
}
