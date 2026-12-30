import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { esDesarrollo } from './validar-entorno';
import { ENTIDADES } from './typeorm.config';

/** Conexión para lo que corre fuera de Nest: las cargas iniciales. */
export function fuenteDeDatos(opciones: { synchronize?: boolean } = {}): DataSource {
  dotenv.config();
  return new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'chalu',
    entities: ENTIDADES,
    synchronize: opciones.synchronize ?? esDesarrollo(),
  });
}
