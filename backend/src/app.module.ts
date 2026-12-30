import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig } from './config/typeorm.config';
import { validarEntorno } from './config/validar-entorno';

import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { NegociosModule } from './negocios/negocios.module';
import { SucursalesModule } from './sucursales/sucursales.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ProductosModule } from './productos/productos.module';
import { CombosModule } from './combos/combos.module';
import { DisponibilidadModule } from './disponibilidad/disponibilidad.module';
import { MenuModule } from './menu/menu.module';
import { TareasModule } from './tareas/tareas.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarEntorno }),
    TypeOrmModule.forRootAsync(typeOrmConfig),
    AuthModule,
    UsuariosModule,
    NegociosModule,
    SucursalesModule,
    CategoriasModule,
    ProductosModule,
    CombosModule,
    DisponibilidadModule,
    MenuModule,
    TareasModule,
  ],
})
export class AppModule {}
