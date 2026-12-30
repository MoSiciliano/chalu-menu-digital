import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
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
import { FotosModule } from './fotos/fotos.module';
import { TareasModule } from './tareas/tareas.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarEntorno }),
    TypeOrmModule.forRootAsync(typeOrmConfig),
    // Tope por IP y por ruta. Es alto a propósito: todo un local lleno sale
    // a internet por la misma IP. El del login es mucho más bajo.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [{ ttl: 60_000, limit: Number(config.get('LIMITE_POR_MINUTO')) || 600 }],
        errorMessage: 'Demasiados pedidos. Esperá un minuto.',
      }),
    }),
    AuthModule,
    UsuariosModule,
    NegociosModule,
    SucursalesModule,
    CategoriasModule,
    ProductosModule,
    FotosModule,
    CombosModule,
    DisponibilidadModule,
    MenuModule,
    TareasModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
