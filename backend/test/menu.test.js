/** Lo que la carta pública necesita de la API, para cualquier negocio. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { prepararEntorno } = require('./apoyo/entorno');
const aprobada = require('../../menu/verificacion/carta-aprobada.json');

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
let e, a, b, T, hoy;
before(async () => {
  e = await prepararEntorno(); ({ a, b } = e); T = b.usuarios.duena.token;
  const [{ dow }] = (await e.db.query(`select extract(dow from now() at time zone 'America/Argentina/Buenos_Aires')::int dow`)).rows;
  hoy = dow;
});
after(() => e?.cerrar());

const carta = async (n, extra = '') => (await e.pedir('GET', `/menu?negocio=${n.slug}${extra}`)).json;
const producto = (c, id) => c.categorias.flatMap((x) => x.productos).find((p) => p.id === id);
const crear = async (body) => {
  const r = await e.pedir('POST', '/productos', { token: T, body: { categoriaId: b.categoria, precio: '100', ...body } });
  assert.equal(r.status, 201, r.texto);
  return r.json.id;
};

test('cada producto tiene una clave fija: cambiarle el nombre no la cambia', async () => {
  const id = await crear({ nombre: 'Scón de Ñoquis' });
  assert.equal(producto(await carta(b), id).clave, 'scon-de-noquis');
  await e.pedir('PATCH', `/productos/${id}`, { token: T, body: { nombre: 'Otro nombre' } });
  assert.equal(producto(await carta(b), id).clave, 'scon-de-noquis');
});
test('dos productos con el mismo nombre no comparten clave, tampoco al cambiar de categoría', async () => {
  const [uno, dos] = [await crear({ nombre: 'Gemelo' }), await crear({ nombre: 'Gemelo' })];
  const otra = (await e.pedir('POST', '/categorias', { token: T, body: { nombre: 'Otra', slug: 'otra' } })).json.id;
  const tres = await crear({ nombre: 'Gemelo', categoriaId: otra });
  assert.equal((await e.pedir('PATCH', `/productos/${tres}`, { token: T, body: { categoriaId: b.categoria } })).status, 200);
  const c = await carta(b);
  assert.deepEqual([uno, dos, tres].map((id) => producto(c, id).clave), ['gemelo', 'gemelo-2', 'gemelo-3']);
});
test('la clave no se puede mandar desde afuera', async () => {
  assert.equal((await e.pedir('POST', '/productos', { token: T, body: { nombre: 'X', categoriaId: b.categoria, clave: 'x' } })).status, 400);
});
test('la foto viaja con su recorte y avisa si es ilustrativa', async () => {
  const id = await crear({ nombre: 'Con foto' });
  await e.db.query(`update productos set "fotoUrl"='assets/x.webp', "fotoPosicion"='center 47%', "fotoAlt"='Una foto' where id=$1`, [id]);
  assert.deepEqual(producto(await carta(b), id).foto, { url: 'assets/x.webp', srcset: null, alt: 'Una foto', posicion: 'center 47%', ilustrativa: true });
});
test('dos precios sin tamaño confirmado viajan tal cual, no como pendiente', async () => {
  const id = await crear({ nombre: 'Espresso' });
  await e.db.query(`update productos set precio=null, "preciosSinEtiquetar"='4300,4800' where id=$1`, [id]);
  const { precios } = producto(await carta(b), id);
  assert.deepEqual([precios.sinEtiquetar, precios.pendiente, precios.unico], [[430000, 480000], false, null]);
});
test('lo que hoy no toca dice qué día vuelve', async () => {
  const id = await crear({ nombre: 'Pan', disponibilidad: 'dias_especificos', diasDisponibles: [DIAS[(hoy + 6) % 7], DIAS[(hoy + 3) % 7]] });
  const p = producto(await carta(b), id);
  assert.deepEqual([p.disponible, p.motivoNoDisponible, p.vuelve], [false, 'otro_dia', DIAS[(hoy + 3) % 7]]);
});
test('agotado en una sucursal: sigue en la carta, marcado, y en la otra está', async () => {
  const [aca, alla] = await Promise.all([carta(a, `&sucursal=centro-${a.slug}`), carta(a, `&sucursal=norte-${a.slug}`)]);
  assert.deepEqual([producto(aca, a.producto).disponible, producto(aca, a.producto).vuelve], [false, null]);
  assert.equal(producto(alla, a.producto).disponible, true);
});
test('un combo dice qué días está', async () => {
  await e.pedir('PATCH', `/combos/${b.combo}`, { token: T, body: { diasDisponibles: ['sabado', 'domingo'] } });
  assert.deepEqual((await carta(b)).combos[0].diasDisponibles, ['sabado', 'domingo']);
});
test('se puede guardar pocos segundos, para que lo agotado se vea enseguida', async () => {
  const r = await e.pedir('GET', `/menu?negocio=${a.slug}`);
  assert.equal(r.headers.get('cache-control'), 'public, max-age=15');
});
test('la carta aprobada que usa menu/verificacion es la que da la API con el contenido cargado', async () => {
  await e.db.query('delete from categorias where "negocioId"=$1', [a.id]);
  await e.db.query('delete from combo where "negocioId"=$1', [a.id]);
  const { fuenteDeDatos } = require('../dist/config/fuente-de-datos');
  const ds = await fuenteDeDatos({ synchronize: false }).initialize();
  try { await require('../dist/seed/cargar-contenido').cargarContenido(ds, a.id); } finally { await ds.destroy(); }
  const { categorias, combos } = await carta(a);
  // Ni ids ni lo que depende del día en que se corre.
  const limpiar = (x) => JSON.parse(JSON.stringify(x, (k, v) => (['id', 'disponible', 'motivoNoDisponible', 'vuelve', 'enFranjaAhora'].includes(k) ? undefined : v)));
  if (process.env.ACTUALIZAR_CARTA) {
    const todo = { negocio: { nombre: 'Chálu Pastelería y Café', slug: 'chalu', instagram: null }, sucursal: null, categorias, combos };
    const siempre = JSON.stringify(todo, (k, v) => (k === 'id' ? undefined : k === 'disponible' ? true : ['motivoNoDisponible', 'vuelve'].includes(k) ? null : v), 1);
    require('node:fs').writeFileSync(require.resolve('../../menu/verificacion/carta-aprobada.json'), siempre + '\n');
  } else {
    assert.deepEqual(limpiar({ categorias, combos }), limpiar({ categorias: aprobada.categorias, combos: aprobada.combos }));
  }
});
