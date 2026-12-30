/* eslint-disable no-console */
/**
 * Carga la carta real de Chálu (contenido-chalu.json) en la base.
 * Antes hay que correr bootstrap.ts, que crea el negocio.
 *
 * Uso: npm run seed
 */
import 'reflect-metadata';
import { fuenteDeDatos } from '../config/fuente-de-datos';
import { Negocio } from '../negocios/negocio.entity';
import { cargarContenido } from './cargar-contenido';

async function main() {
  const ds = await fuenteDeDatos().initialize();
  try {
    const negocio = await ds.getRepository(Negocio).findOne({ where: { slug: 'chalu' } });
    if (!negocio) throw new Error('No está el negocio "chalu". Corré primero src/seed/bootstrap.ts');
    const { productos, combos } = await cargarContenido(ds, negocio.id);
    console.log(`Listo: ${productos} productos y ${combos} combos nuevos. Lo que ya estaba no se tocó.`);
  } finally {
    await ds.destroy();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
