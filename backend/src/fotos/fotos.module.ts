import { Global, Module } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service';
import { FotosController } from './fotos.controller';
import { FotosService } from './fotos.service';

@Global()
@Module({
  controllers: [FotosController],
  providers: [CloudinaryService, FotosService],
  exports: [CloudinaryService, FotosService],
})
export class FotosModule {}
