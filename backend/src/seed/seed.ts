/* eslint-disable no-console */
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { Categoria, Recorrido } from '../categorias/categoria.entity';
import { Negocio } from '../negocios/negocio.entity';
import { DiaSemana } from '../common/dias-semana';
import { Disponibilidad, Producto } from '../productos/producto.entity';

dotenv.config();

/**
 * Seed con el contenido REAL y verificado de Chalu, tal como quedó
 * documentado y auditado en vivo en claude/contexto-chalu.md (secciones
 * 2 y 3bis) al 20/11. Nada acá es inventado:
 *
 * - Donde el precio real está confirmado (PDF o tarjeta "De mostrador"),
 *   se carga tal cual.
 * - Donde el precio NO está confirmado todavía (Sin café, Té, la
 *   mayoría de los cafés clásicos S/M/L, la mayoría de "De temporada",
 *   Tortas), se deja precio null + precioPendiente: true. El front
 *   tiene que mostrar "Precio pendiente", nunca un número inventado.
 *
 * Correr con: npm run seed
 */

interface ProductoSeed {
  nombre: string;
  descripcion?: string;
  precio?: number;
  precioS?: number;
  precioM?: number;
  precioL?: number;
  precioPendiente?: boolean;
  disponibilidad?: Disponibilidad;
  diasDisponibles?: DiaSemana[];
  notaDisponibilidad?: string;
}

interface CategoriaSeed {
  nombre: string;
  slug: string;
  recorrido: Recorrido;
  grupo: string;
  orden: number;
  avisoDisponibilidad?: string;
  productos: ProductoSeed[];
}

const CATEGORIAS_SEED: CategoriaSeed[] = [
  {
    nombre: 'Especiales',
    slug: 'especiales',
    recorrido: 'para_tomar_algo',
    grupo: 'Café',
    orden: 1,
    productos: [
      { nombre: 'Caramel Latte', precio: 7600 },
      { nombre: 'Capu de Avellanas', precio: 7600 },
      { nombre: 'Nutelatte', precio: 7600 },
      { nombre: 'Latte Pistacho', precio: 7600 },
    ],
  },
  {
    nombre: 'Café',
    slug: 'cafe-clasicos',
    recorrido: 'para_tomar_algo',
    grupo: 'Café',
    orden: 2,
    avisoDisponibilidad:
      'Tamaños S/M/L con precio por tamaño donde aplica (ver nota en cada uno).',
    productos: [
      {
        nombre: 'Capuccino',
        descripcion: 'Mitad y mitad',
        precioM: 5500,
        precioL: 6100,
      },
      { nombre: 'Espresso', precioPendiente: true },
      { nombre: 'Americano', precioPendiente: true },
      { nombre: 'Cortado', precioPendiente: true },
      { nombre: 'Flat White', precioPendiente: true },
      { nombre: 'Latte', precioPendiente: true },
      { nombre: 'Mocaccino', precioPendiente: true },
    ],
  },
  {
    nombre: 'Sin café',
    slug: 'sin-cafe',
    recorrido: 'para_tomar_algo',
    grupo: 'Café',
    orden: 3,
    productos: [
      { nombre: 'Chocochalu', precioPendiente: true },
      { nombre: 'Limonada', precioPendiente: true },
      { nombre: 'Pink Limonada', precioPendiente: true },
      { nombre: 'Limonada de Frutos Rojos', precioPendiente: true },
      { nombre: 'Exprimido de Naranjas', precioPendiente: true },
      { nombre: 'Smoothie Maracuyá', precioPendiente: true },
      { nombre: 'Smoothie Frutos Rojos', precioPendiente: true },
      { nombre: 'Licuados', precioPendiente: true },
      { nombre: 'Agua o Gaseosa', precioPendiente: true },
    ],
  },
  {
    nombre: 'Té',
    slug: 'te',
    recorrido: 'para_tomar_algo',
    grupo: 'Café',
    orden: 4,
    productos: [
      { nombre: 'Matcha Latte', precioPendiente: true },
      { nombre: 'Frutas de la Patagonia', precioPendiente: true },
      { nombre: 'Chai Latte', precioPendiente: true },
      { nombre: 'Blend de Chocolate y Naranja', precioPendiente: true },
      { nombre: 'Ananá y Coco', precioPendiente: true },
      { nombre: 'Té Verde', precioPendiente: true },
      { nombre: 'Té Negro', precioPendiente: true },
      { nombre: 'Té Hibiscus', precioPendiente: true },
    ],
  },
  {
    nombre: 'De temporada',
    slug: 'de-temporada',
    recorrido: 'para_tomar_algo',
    grupo: 'Café',
    orden: 5,
    productos: [
      { nombre: 'Latte de Lavanda', precioPendiente: true },
      { nombre: 'Latte de Chocotorta', precioPendiente: true },
      {
        nombre: 'Strawbery Matcha',
        descripcion: 'Matcha con reducción de frutillas y cold foam de frutillas',
        precio: 8000,
      },
      { nombre: 'Strawbery Milkshake', precioPendiente: true },
      { nombre: 'Dulce de Leche Milkshake', precioPendiente: true },
    ],
  },
  {
    nombre: 'Combos y desayunos',
    slug: 'combos-desayunos',
    recorrido: 'para_comer',
    grupo: 'Desayunos',
    orden: 1,
    avisoDisponibilidad:
      'Desayunos de 7:30 a 11hs. Incluyen bebida (Latte, Capu o Chocochalu) + mini exprimido.',
    productos: [
      { nombre: 'Tostón de Palta', precio: 17000 },
      { nombre: 'Medialuna XL', precio: 9000 },
      { nombre: 'Tostado Clásico', precio: 15000 },
      { nombre: 'Yogurt', precio: 14000 },
      { nombre: 'Super Bowl', precio: 19000 },
      { nombre: 'Chipá', precio: 8900 },
      { nombre: 'Croissant con JYQ', precio: 11500 },
      {
        nombre: 'Brunch para dos',
        descripcion: 'Incluye 1 porción de torta y 1 laminado a elección',
        precio: 49000,
      },
    ],
  },
  {
    nombre: 'Cookies',
    slug: 'cookies',
    recorrido: 'para_comer',
    grupo: 'Pastelería y laminados',
    orden: 2,
    avisoDisponibilidad: 'Se sirven tibias.',
    productos: [
      { nombre: 'Clásica', precio: 5200 },
      { nombre: 'Brownie', precio: 5200 },
      { nombre: 'Pistachos con centro de crema de pistachos', precio: 6800 },
      { nombre: 'Red velvet con centro de queso crema', precio: 6300 },
    ],
  },
  {
    nombre: 'Tortas',
    slug: 'tortas',
    recorrido: 'para_comer',
    grupo: 'Pastelería y laminados',
    orden: 3,
    avisoDisponibilidad:
      'El stock va variando cada día, acercate a nuestra heladera para ver qué tenemos hoy. Horneamos todos los días. Productos del obrador, a tu mesa.',
    productos: [
      { nombre: 'Húmeda de pistachos', precioPendiente: true, disponibilidad: 'variable_stock' },
      { nombre: 'Matilda', precioPendiente: true, disponibilidad: 'variable_stock' },
      { nombre: 'Carrot cake', precioPendiente: true, disponibilidad: 'variable_stock' },
      { nombre: 'Red velvet', precioPendiente: true, disponibilidad: 'variable_stock' },
      { nombre: 'Amanda', precioPendiente: true, disponibilidad: 'variable_stock' },
      { nombre: 'Banoffee', precioPendiente: true, disponibilidad: 'variable_stock' },
    ],
  },
  {
    nombre: 'Laminados',
    slug: 'laminados',
    recorrido: 'para_comer',
    grupo: 'Pastelería y laminados',
    orden: 4,
    avisoDisponibilidad: 'Los fines de semana sacamos especiales — consultá y no te los pierdas.',
    productos: [
      { nombre: 'Croissant', precio: 5500 },
      { nombre: 'Medialuna XL', precio: 3900 },
      { nombre: 'Danesa con pastelera y frutas', precio: 7300 },
      { nombre: 'Pan de chocolate', precio: 7300 },
      { nombre: 'Roll de pistacho con pastelera', precio: 7000 },
      { nombre: 'Roll de frambuesa con pastelera', precio: 7000 },
      { nombre: 'Croissant con pastelera', precio: 7800 },
      { nombre: 'Croissant con dulce de leche', precio: 7800 },
      { nombre: 'Croissant con nutella', precio: 8500 },
    ],
  },
  {
    // Nueva — pedida por Morena el 27/12: todavía no tenía sección propia.
    nombre: 'Salado',
    slug: 'salado',
    recorrido: 'para_comer',
    grupo: 'Pastelería y laminados',
    orden: 5,
    productos: [
      { nombre: 'Scón de queso', precio: 7200 },
      { nombre: 'Chipá', precio: 5200 },
      { nombre: 'Fosforito con JYQ', precio: 7500 },
      { nombre: 'Scón con JYQ', precio: 7800 },
      { nombre: 'Croissant con JYQ', precio: 8500 },
    ],
  },
  {
    // Nueva — pedida por Morena el 27/12: todavía no tenía sección propia.
    nombre: 'Pan',
    slug: 'pan',
    recorrido: 'para_comer',
    grupo: 'Pastelería y laminados',
    orden: 6,
    avisoDisponibilidad: 'Hecho con harinas orgánicas.',
    productos: [
      {
        nombre: 'Campo de masa madre',
        precio: 9000,
        notaDisponibilidad: 'Todos los días, hasta agotar stock.',
      },
      {
        nombre: 'Molde integral con semillas',
        precio: 9900,
        disponibilidad: 'dias_especificos',
        diasDisponibles: ['jueves'],
        notaDisponibilidad: 'Solo los jueves, hasta agotar stock.',
      },
    ],
  },
  {
    nombre: 'Dulce',
    slug: 'dulce',
    recorrido: 'para_comer',
    grupo: 'De cocina',
    orden: 7,
    productos: [
      { nombre: 'Tostadas', precio: 7900 },
      { nombre: 'Bowl de Yogurt', precio: 11000 },
      { nombre: 'French Toast', precio: 16000 },
      { nombre: 'Cookie con Helado', precio: 12000 },
    ],
  },
];

async function main() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'chalu',
    entities: [Negocio, Categoria, Producto],
    synchronize: true,
  });

  await dataSource.initialize();

  const negociosRepo = dataSource.getRepository(Negocio);
  const categoriasRepo = dataSource.getRepository(Categoria);
  const productosRepo = dataSource.getRepository(Producto);

  let negocio = await negociosRepo.findOne({ where: { slug: 'chalu-pasteleria' } });
  if (!negocio) {
    negocio = await negociosRepo.save(
      negociosRepo.create({
        nombre: 'Chálu — Pastelería y Café',
        slug: 'chalu-pasteleria',
        instagram: '@chalu.pasteleria',
        direccion: 'Defensa 670, San Telmo (CABA) — también en Brandsen 5861, Wilde',
        horario: 'Martes a domingo, 7:30 a 20 hs',
      }),
    );
    console.log('✓ Negocio creado: Chálu — Pastelería y Café');
  } else {
    console.log('— Negocio ya existía, no lo piso');
  }

  for (const categoriaSeed of CATEGORIAS_SEED) {
    let categoria = await categoriasRepo.findOne({ where: { slug: categoriaSeed.slug } });
    if (categoria) {
      console.log(`— Categoría "${categoriaSeed.nombre}" ya existía, salteo`);
      continue;
    }

    categoria = await categoriasRepo.save(
      categoriasRepo.create({
        nombre: categoriaSeed.nombre,
        slug: categoriaSeed.slug,
        recorrido: categoriaSeed.recorrido,
        grupo: categoriaSeed.grupo,
        orden: categoriaSeed.orden,
        avisoDisponibilidad: categoriaSeed.avisoDisponibilidad,
        negocioId: negocio.id,
      }),
    );

    for (const [index, productoSeed] of categoriaSeed.productos.entries()) {
      await productosRepo.save(
        productosRepo.create({
          nombre: productoSeed.nombre,
          descripcion: productoSeed.descripcion,
          orden: index,
          precio: productoSeed.precio?.toString(),
          precioS: productoSeed.precioS?.toString(),
          precioM: productoSeed.precioM?.toString(),
          precioL: productoSeed.precioL?.toString(),
          precioPendiente: productoSeed.precioPendiente ?? false,
          disponibilidad: productoSeed.disponibilidad ?? 'siempre',
          diasDisponibles: productoSeed.diasDisponibles,
          notaDisponibilidad: productoSeed.notaDisponibilidad,
          tieneFotoReal: false, // todo entra como placeholder hasta que Morena mande fotos
          categoriaId: categoria.id,
        }),
      );
    }
    console.log(
      `✓ Categoría "${categoriaSeed.nombre}" con ${categoriaSeed.productos.length} productos`,
    );
  }

  await dataSource.destroy();
  console.log('Listo.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
