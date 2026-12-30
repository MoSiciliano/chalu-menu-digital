/**
 * Seed mínimo: el negocio, sus dos sucursales y los accesos.
 * El contenido del menú (categorías y productos) va aparte.
 *
 * Uso: npx ts-node -r tsconfig-paths/register src/seed/bootstrap.ts
 */
import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { ENTIDADES } from '../config/typeorm.config';
import { Negocio } from '../negocios/negocio.entity';
import { Sucursal } from '../sucursales/sucursal.entity';
import { Usuario } from '../usuarios/usuario.entity';

dotenv.config();

async function main() {
  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'chalu',
    entities: ENTIDADES,
    synchronize: true,
  });
  await ds.initialize();

  const negocios = ds.getRepository(Negocio);
  const sucursales = ds.getRepository(Sucursal);
  const usuarios = ds.getRepository(Usuario);

  let negocio = await negocios.findOne({ where: { slug: 'chalu' } });
  if (!negocio) {
    negocio = await negocios.save(negocios.create({
      nombre: 'Chálu Pastelería y Café',
      slug: 'chalu',
      instagram: '@chalu.pasteleria',
      horario: 'Martes a domingo, 7:30 a 20 hs',
      resetDiarioActivo: true,
      resetDiarioHora: '07:00',
      zonaHoraria: 'America/Argentina/Buenos_Aires',
    }));
    console.log('✓ negocio creado');
  }

  const datosSucursales = [
    { nombre: 'San Telmo', slug: 'san-telmo', direccion: 'Defensa 670', orden: 1 },
    { nombre: 'Wilde', slug: 'wilde', direccion: 'Brandsen 5861', orden: 2 },
  ];
  const creadas: Sucursal[] = [];
  for (const d of datosSucursales) {
    let s = await sucursales.findOne({ where: { slug: d.slug, negocio: { id: negocio.id } } });
    if (!s) {
      s = await sucursales.save(sucursales.create({
        ...d,
        horario: 'Martes a domingo, 7:30 a 20 hs',
        negocio: { id: negocio.id } as any,
      }));
      console.log(`✓ sucursal ${d.nombre}`);
    }
    creadas.push(s);
  }

  const accesos = [
    { email: 'dueña@chalu.local', rol: 'duena' as const, nombre: 'Lucía', sucursal: null },
    { email: 'encargada@chalu.local', rol: 'encargada' as const, nombre: 'Encargada', sucursal: null },
    { email: 'tablet.santelmo@chalu.local', rol: 'tablet' as const, nombre: 'Tablet San Telmo', sucursal: creadas[0] },
    { email: 'tablet.wilde@chalu.local', rol: 'tablet' as const, nombre: 'Tablet Wilde', sucursal: creadas[1] },
  ];
  const passwordDev = process.env.SEED_PASSWORD ?? 'cambiar-esta-clave';
  for (const a of accesos) {
    if (await usuarios.findOne({ where: { email: a.email } })) continue;
    await usuarios.save(usuarios.create({
      email: a.email,
      nombre: a.nombre,
      rol: a.rol,
      passwordHash: await bcrypt.hash(passwordDev, 10),
      negocio: { id: negocio.id } as any,
      sucursal: a.sucursal ? ({ id: a.sucursal.id } as any) : null,
    }));
    console.log(`✓ acceso ${a.rol}: ${a.email}`);
  }

  console.log('\nListo. Los accesos usan la clave de SEED_PASSWORD (o la de desarrollo por defecto).');
  console.log('Cambiala antes de entregar.');
  await ds.destroy();
}

main().catch((e) => { console.error(e); process.exit(1); });
