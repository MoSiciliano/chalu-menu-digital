import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { CategoriasModule } from './categorias/categorias.module';
import { typeOrmConfig } from './config/typeorm.config';
import { MenuModule } from './menu/menu.module';
import { NegociosModule } from './negocios/negocios.module';
import { ProductosModule } from './productos/productos.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: typeOrmConfig,
    }),
    AuthModule,
    NegociosModule,
    CategoriasModule,
    ProductosModule,
    MenuModule,
  ],
})
export class AppModule {}
