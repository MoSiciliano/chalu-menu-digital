import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModuleAsyncOptions, TypeOrmModuleOptions } from '@nestjs/typeorm';

import { esDesarrollo } from './validar-entorno';
import { Negocio } from '../negocios/negocio.entity';
import { Sucursal } from '../sucursales/sucursal.entity';
import { Categoria } from '../categorias/categoria.entity';
import { Producto } from '../productos/producto.entity';
import { DisponibilidadSucursal } from '../productos/disponibilidad-sucursal.entity';
import { Combo } from '../combos/combo.entity';
import { ComboItem } from '../combos/combo-item.entity';
import { Usuario } from '../usuarios/usuario.entity';

/** Todas las entidades del sistema, en un solo lugar. */
export const ENTIDADES = [
  Negocio,
  Sucursal,
  Categoria,
  Producto,
  DisponibilidadSucursal,
  Combo,
  ComboItem,
  Usuario,
];

export const construirOpcionesTypeOrm = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('DB_HOST', 'localhost'),
  port: Number(config.get('DB_PORT', 5432)),
  username: config.get<string>('DB_USERNAME', 'postgres'),
  password: config.get<string>('DB_PASSWORD', ''),
  database: config.get<string>('DB_NAME', 'chalu'),
  entities: ENTIDADES,
  // Cómodo en desarrollo: crea y ajusta las tablas solo. Antes de que haya
  // datos reales de Chálu en producción hay que pasar a migraciones, o un
  // ajuste de esquema se puede llevar puesto algo que no se recupera.
  synchronize: esDesarrollo(config.get('NODE_ENV')),
});

export const typeOrmConfig: TypeOrmModuleAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: construirOpcionesTypeOrm,
};
