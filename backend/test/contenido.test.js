/** La carga de la carta real: completa, sin inventar precios y sin pisar lo que edite Lucía. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { prepararEntorno } = require('./apoyo/entorno');
const json = require('../src/seed/contenido-chalu.json');

let e, a, ds, cargar, productos;
before(async () => {
  e = await prepararEntorno();
  a = e.a;
  await e.db.query('delete from categorias where "negocioId"=$1', [a.id]);
  await e.db.query('delete from combo where "negocioId"=$1', [a.id]);
  const { fuenteDeDatos } = require('../dist/config/fuente-de-datos');
  ({ cargarContenido: cargar } = require('../dist/seed/cargar-contenido'));
  ds = await fuenteDeDatos({ synchronize: false }).initialize();
  await cargar(ds, a.id);
  productos = (await e.foto(a)).productos;
});
after(async () => { await ds?.destroy(); await e?.cerrar(); });

test('entran las 17 categorías, los 85 productos y el combo', async () => {
  const f = await e.foto(a);
  assert.deepEqual([f.categorias.length, f.productos.length, f.combos.length, f.items.length], [17, 85, 1, 5]);
});
test('cada precio es el del JSON, de centavos a pesos', async () => {
  const f = await e.foto(a);
  for (const c of json.categorias) {
    const cat = f.categorias.find((x) => x.slug === c.slug);
    for (const p of c.productos) {
      const fila = f.productos.find((x) => x.categoriaId === cat.id && x.nombre === p.nombre);
      const aCentavos = (v) => (v === null ? null : Math.round(Number(v) * 100));
      assert.deepEqual([fila.precio, fila.precioS, fila.precioM, fila.precioL].map(aCentavos),
        [p.precios.unico, p.precios.S, p.precios.M, p.precios.L], `${c.slug}/${p.nombre}`);
    }
  }
  assert.equal(f.combos[0].precio, '49000.00');
});
test('ningún precio entra como confirmado, y lo que no tiene precio queda pendiente', () => {
  assert.equal(productos.filter((p) => p.precioConfirmado).length, 0);
  assert.equal(productos.filter((p) => p.precioPendiente).length, 6);
  const espresso = productos.find((p) => p.nombre === 'Espresso');
  assert.equal(espresso.precio, null);
  assert.equal(espresso.preciosSinEtiquetar, '4300,4800');
});
test('solo cuentan como fotos reales las cuatro verificadas', () => {
  assert.equal(productos.filter((p) => p.tieneFotoReal).length, 4);
});
test('cargar de nuevo no duplica ni pisa lo editado', async () => {
  await e.db.query('update productos set precio=9999 where id=$1', [productos.find((p) => p.nombre === 'Limonada').id]);
  const antes = await e.foto(a);
  await cargar(ds, a.id);
  assert.deepEqual(await e.foto(a), antes);
});
