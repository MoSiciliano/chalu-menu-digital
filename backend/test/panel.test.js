/** Lo que el panel necesita de la API. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { prepararEntorno } = require('./apoyo/entorno');

let e, a, b, U;
before(async () => { e = await prepararEntorno(); ({ a, b } = e); U = a.usuarios; });
after(() => e?.cerrar());

describe('GET /disponibilidad/carta: la pantalla de la tablet', () => {
  test('la tablet ve los productos de su local, sin precios', async () => {
    const r = await e.pedir('GET', '/disponibilidad/carta', { token: U.tablet.token });
    assert.equal(r.status, 200);
    assert.equal(r.json.sucursal.id, a.sucursal);
    assert.equal(r.json.categorias.length, 1);
    assert.deepEqual(r.json.categorias[0].productos.map((p) => [p.id, p.agotado]).sort(), [[a.producto, true], [a.producto2, false]].sort());
    assert.doesNotMatch(r.texto, /precio|segundo/i);
  });
  test('lo desactivado no aparece', async () => {
    await e.db.query('update productos set activo=false where id=$1', [a.producto2]);
    const r = await e.pedir('GET', '/disponibilidad/carta', { token: U.tablet.token });
    await e.db.query('update productos set activo=true where id=$1', [a.producto2]);
    assert.ok(!r.texto.includes(a.producto2));
  });
  test('la tablet no ve otra sucursal, y nadie ve la de otro negocio', async () => {
    assert.equal((await e.pedir('GET', `/disponibilidad/carta?sucursal=${a.sucursal2}`, { token: U.tablet.token })).status, 403);
    assert.equal((await e.pedir('GET', `/disponibilidad/carta?sucursal=${a.sucursal}`, { token: b.usuarios.duena.token })).status, 403);
  });
  test('la dueña elige la sucursal', async () => {
    const r = await e.pedir('GET', `/disponibilidad/carta?sucursal=${a.sucursal2}`, { token: U.duena.token });
    assert.ok(r.json.categorias[0].productos.every((p) => !p.agotado));
  });
});

describe('PATCH /usuarios/:id/reactivar', () => {
  test('la dueña devuelve un acceso desactivado', async () => {
    await e.pedir('DELETE', `/usuarios/${U.encargada.id}`, { token: U.duena.token });
    assert.equal((await e.pedir('GET', '/combos', { token: U.encargada.token })).status, 401);
    assert.equal((await e.pedir('PATCH', `/usuarios/${U.encargada.id}/reactivar`, { token: U.duena.token })).status, 200);
    assert.equal((await e.pedir('GET', '/combos', { token: U.encargada.token })).status, 200);
  });
  test('no el de otro negocio', async () => {
    assert.equal((await e.pedir('PATCH', `/usuarios/${U.encargada.id}/reactivar`, { token: b.usuarios.duena.token })).status, 404);
  });
});

test('un producto creado a mano con precio queda confirmado; sin precio, pendiente', async () => {
  const crear = async (extra) => (await e.pedir('POST', '/productos', { token: U.duena.token, body: { nombre: 'Nuevo', categoriaId: a.categoria, ...extra } })).json;
  assert.equal((await crear({ precio: '5000' })).precioConfirmado, true);
  const sin = await crear({});
  assert.deepEqual([sin.precioConfirmado, sin.precioPendiente], [false, true]);
});
test('ponerle precio a uno pendiente le saca el pendiente, y borrárselo lo devuelve', async () => {
  const p = (await e.pedir('POST', '/productos', { token: U.duena.token, body: { nombre: 'Torta', categoriaId: a.categoria } })).json;
  const con = (await e.pedir('PATCH', `/productos/${p.id}`, { token: U.duena.token, body: { precio: '8000' } })).json;
  assert.deepEqual([con.precioPendiente, con.precioConfirmado], [false, true]);
  const sin = (await e.pedir('PATCH', `/productos/${p.id}`, { token: U.duena.token, body: { precio: null } })).json;
  assert.deepEqual([sin.precio, sin.precioPendiente, sin.precioConfirmado], [null, true, false]);
});
test('se puede dar por bueno un precio sin cambiarlo', async () => {
  const r = await e.pedir('PATCH', `/productos/${a.producto}`, { token: U.duena.token, body: { precioConfirmado: true } });
  assert.equal(r.status, 200);
  const lista = await e.pedir('GET', '/productos/sin-confirmar', { token: U.duena.token });
  assert.ok(!lista.json.some((p) => p.id === a.producto));
});
test('la lista de categorías acepta el recorrido de combos, como en la carta real', async () => {
  const r = await e.pedir('POST', '/categorias', { token: U.duena.token, body: { nombre: 'Desayunos', slug: 'desayunos', recorrido: 'combos' } });
  assert.equal(r.status, 201);
});
test('un aumento masivo no da por confirmado un precio que nadie revisó', async () => {
  await e.db.query('update productos set "precioConfirmado"=false where id=$1', [a.producto2]);
  await e.pedir('POST', '/productos/aumento-masivo', { token: U.duena.token, body: { porcentaje: 10 } });
  const p = (await e.pedir('GET', `/productos/${a.producto2}`, { token: U.duena.token })).json;
  assert.deepEqual([p.precio, p.precioConfirmado], ['2200.00', false]);
});
