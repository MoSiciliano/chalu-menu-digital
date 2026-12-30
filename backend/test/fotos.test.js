/** Fotos en Cloudinary: quién puede, qué entra, dónde queda y qué se filtra. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { prepararEntorno, levantarApi } = require('./apoyo/entorno');
const { cloudinaryFalso, PNG } = require('./apoyo/cloudinary-falso');

let e, a, b, nube;
before(async () => { nube = await cloudinaryFalso(); e = await prepararEntorno(nube.env); ({ a, b } = e); });
after(async () => { await e?.cerrar(); nube?.cerrar(); });

async function subir(producto, token, { bytes = PNG, tipo = 'image/png', nombre = 'foto.png', extra = {}, base = e.api.base } = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  if (bytes) f.append('foto', new Blob([bytes], { type: tipo }), nombre);
  const r = await fetch(`${base}/productos/${producto}/foto`, { method: 'POST', body: f, headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const texto = await r.text();
  return { status: r.status, texto, json: JSON.parse(texto) };
}
const fila = async (id) => (await e.db.query('select * from productos where id=$1', [id])).rows[0];
const enCarta = async (n, id) => (await e.pedir('GET', `/menu?negocio=${n.slug}`)).json.categorias.flatMap((c) => c.productos).find((p) => p.id === id);

test('dueña y encargada suben; la base guarda solo la referencia, en la carpeta de su negocio', async () => {
  for (const rol of ['encargada', 'duena']) {
    const r = await subir(a.producto, a.usuarios[rol].token);
    assert.equal(r.status, 201, r.texto);
    const p = await fila(a.producto);
    assert.match(p.fotoPublicId, new RegExp(`^${a.slug}/[0-9a-f-]{36}$`));
    assert.equal(nube.pedidos.findLast((x) => x.ruta.endsWith('upload')).datos.asset_folder, a.slug);
    assert.ok(!JSON.stringify(p).includes(PNG.toString('base64').slice(0, 20)));
  }
});
test('cambiar la foto borra la anterior de Cloudinary', async () => {
  const antes = (await fila(a.producto)).fotoPublicId;
  await subir(a.producto, a.usuarios.duena.token);
  assert.ok(!nube.fotos.has(antes));
  assert.deepEqual([...nube.fotos.keys()], [(await fila(a.producto)).fotoPublicId]);
});
test('la carta la recibe en varios tamaños, con formato y calidad automáticos, y direcciones firmadas', async () => {
  const { foto } = await enCarta(a, a.producto);
  const id = (await fila(a.producto)).fotoPublicId;
  assert.deepEqual([foto.ilustrativa, foto.posicion, foto.alt], [false, null, 'SECRETO-primero']);
  const medidas = foto.srcset.split(', ');
  assert.equal(medidas.length, 3);
  for (const m of medidas) {
    const [, ancho] = m.match(/ (\d+)w$/);
    assert.match(m, new RegExp(`^https://res\\.cloudinary\\.com/nube-prueba/image/upload/s--[\\w-]{8}--/c_limit,f_auto,q_auto,w_${ancho}/v1/${id} `));
  }
  assert.ok(foto.srcset.includes(foto.url));
});
test('otro negocio, la tablet y alguien sin sesión no pueden subir ni borrar, y nada llega a Cloudinary', async () => {
  const [antes, pedidos] = [await fila(a.producto), nube.pedidos.length];
  for (const [token, espera] of [[b.usuarios.duena.token, 404], [b.usuarios.encargada.token, 404], [a.usuarios.tablet.token, 403], [undefined, 401]]) {
    assert.equal((await subir(a.producto, token)).status, espera);
    assert.equal((await e.pedir('DELETE', `/productos/${a.producto}/foto`, { token })).status, espera);
  }
  assert.deepEqual(await fila(a.producto), antes);
  assert.equal(nube.pedidos.length, pedidos);
});
test('la carpeta y el nombre no se pueden elegir desde afuera', async () => {
  const r = await subir(b.producto, b.usuarios.duena.token, { nombre: `../${a.slug}/x.png`, extra: { public_id: `${a.slug}/x`, folder: a.slug, asset_folder: a.slug } });
  if (r.status === 201) assert.ok((await fila(b.producto)).fotoPublicId.startsWith(`${b.slug}/`));
  assert.ok(![...nube.fotos.keys()].includes(`${a.slug}/x`));
});
test('la referencia tampoco se puede escribir editando el producto', async () => {
  for (const body of [{ fotoPublicId: `${a.slug}/x` }, { fotoUrl: 'https://malo.test/x.jpg' }, { tieneFotoReal: true }]) {
    assert.equal((await e.pedir('PATCH', `/productos/${b.producto}`, { token: b.usuarios.duena.token, body })).status, 400);
  }
});
test('solo entran imágenes de verdad, digan lo que digan el nombre y el tipo', async () => {
  const pedidos = nube.pedidos.length;
  const T = a.usuarios.duena.token;
  for (const bytes of ['<html><script>1</script>', '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>', 'GIF89a.......', '%PDF-1.7 ....', '', null]) {
    assert.equal((await subir(a.producto, T, { bytes: bytes === null ? null : Buffer.from(bytes) })).status, 400, String(bytes));
  }
  assert.equal((await subir(a.producto, T, { bytes: Buffer.concat([PNG, Buffer.alloc(9 * 1024 * 1024)]) })).status, 413);
  assert.equal(nube.pedidos.length, pedidos);
});
test('si Cloudinary falla, el producto queda como estaba y el error no cuenta nada', async () => {
  const antes = await fila(a.producto);
  nube.roto = true;
  const r = await subir(a.producto, a.usuarios.duena.token);
  nube.roto = false;
  assert.equal(r.status, 502);
  assert.doesNotMatch(r.texto, /interno|111222333|secreto/);
  assert.deepEqual(await fila(a.producto), antes);
});
test('dos subidas a la vez no dejan fotos sueltas', async () => {
  const rs = await Promise.all([1, 2, 3, 4].map(() => subir(a.producto, a.usuarios.duena.token)));
  assert.deepEqual(rs.map((r) => r.status), [201, 201, 201, 201]);
  const { fotoPublicId } = await fila(a.producto);
  assert.deepEqual([...nube.fotos.keys()].filter((k) => k.startsWith(a.slug)), [fotoPublicId]);
});
test('las claves no salen por ningún lado; el panel recibe la foto lista para mostrar', async () => {
  const lista = await e.pedir('GET', '/productos', { token: a.usuarios.duena.token });
  assert.match(lista.json.find((p) => p.id === a.producto).foto.url, /^https:\/\/res\.cloudinary\.com\//);
  const menu = await e.pedir('GET', `/menu?negocio=${a.slug}`);
  for (const r of [lista, menu]) assert.doesNotMatch(r.texto, /111222333|secreto-de-cloudinary/);
});
test('quitar la foto la borra; si el producto tenía una ilustrativa, vuelve esa', async () => {
  await e.db.query(`update productos set "fotoUrl"='assets/x.webp' where id=$1`, [a.producto]);
  assert.equal((await e.pedir('DELETE', `/productos/${a.producto}/foto`, { token: a.usuarios.duena.token })).status, 200);
  assert.equal([...nube.fotos.keys()].filter((k) => k.startsWith(a.slug)).length, 0);
  assert.deepEqual((await enCarta(a, a.producto)).foto, { url: 'assets/x.webp', srcset: null, alt: 'SECRETO-primero', posicion: null, ilustrativa: true });
});
test('borrar un producto o una categoría entera borra sus fotos', async () => {
  const T = a.usuarios.duena.token;
  await subir(a.producto, T); await subir(a.producto2, T);
  await e.pedir('DELETE', `/productos/${a.producto}`, { token: T });
  assert.equal([...nube.fotos.keys()].filter((k) => k.startsWith(a.slug)).length, 1);
  await e.pedir('DELETE', `/categorias/${a.categoria}`, { token: T });
  assert.equal([...nube.fotos.keys()].filter((k) => k.startsWith(a.slug)).length, 0);
});
test('sin claves todo lo demás anda y subir lo explica; con claves a medias, no arranca', async () => {
  const api = await levantarApi();
  try {
    const r = await subir(b.producto, b.usuarios.duena.token, { base: api.base });
    assert.equal(r.status, 503);
    assert.match(r.json.message, /Cloudinary/);
  } finally { api.proceso.kill(); }
  await assert.rejects(async () => (await levantarApi({ CLOUDINARY_CLOUD_NAME: 'x' })).proceso.kill(), /CLOUDINARY/);
});
