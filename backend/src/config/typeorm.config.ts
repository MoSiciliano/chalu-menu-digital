import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Categoria } from '../categorias/categoria.entity';
import { Negocio } from '../negocios/negocio.entity';
import { Producto } from '../productos/producto.entity';

export const typeOrmConfig = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('DB_HOST', 'localhost'),
  port: config.get<number>('DB_PORT', 5432),
  username: config.get<string>('DB_USERNAME', 'postgres'),
  password: config.get<string>('DB_PASSWORD', ''),
  database: config.get<string>('DB_NAME', 'chalu'),
  entities: [Negocio, Categoria, Producto],
  // synchronize=true es cómodo en desarrollo (crea/ajusta las tablas
  // solo), pero en producción conviene pasar a migraciones de TypeORM
  // antes de tener datos reales que no se puedan perder en un ajuste
  // de esquema.
  synchronize: config.get<string>('NODE_ENV') !== 'production',
});
