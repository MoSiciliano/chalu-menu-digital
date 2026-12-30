/**
 * LA prueba: un segundo negocio no puede leer ni escribir nada del primero,
 * ni pidiendo por id directo. `b` ataca, `a` es la víctima.
 */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { prepararEntorno } = require('./apoyo/entorno');

let e, a, b, duenaB, antes;
before(async () => {
  e = await prepararEntorno();
  ({ a, b } = e);
  duenaB = b.usuarios.duena.token;
  antes = await e.foto(a);
});
after(() => e?.cerrar());

/** Ningún dato del primero puede aparecer en una respuesta al segundo. */
function sinRastros(texto) {
  for (const huella of ['primero', a.id, a.sucursal, a.sucursal2, a.categoria, a.producto, a.producto2, a.combo, a.usuarios.duena.id]) {
    assert.ok(!texto.includes(huella), `se filtró "${huella}": ${texto.slice(0, 300)}`);
  }
}
const intacto = async () => {
  const previa = antes;
  antes = await e.foto(a); // si falla, el caso siguiente se mide por separado
  assert.deepEqual(antes, previa, 'cambiaron datos del primer negocio');
};

describe('leer', () => {
  for (const ruta of ['/negocios', '/sucursales', '/categorias', '/productos', '/productos/sin-confirmar', '/combos', '/usuarios']) {
    test(`GET ${ruta} trae solo lo propio`, async () => {
      const r = await e.pedir('GET', ruta, { token: duenaB });
      assert.equal(r.status, 200);
      assert.ok(r.texto.includes('segundo'), 'tendría que traer lo propio');
      sinRastros(r.texto);
    });
  }
  for (const [ruta, campo] of [['categorias', 'categoria'], ['productos', 'producto'], ['combos', 'combo']]) {
    test(`GET /${ruta}/:id ajeno da 404`, async () => {
      const r = await e.pedir('GET', `/${ruta}/${a[campo]}`, { token: duenaB });
      assert.equal(r.status, 404);
      sinRastros(r.texto);
    });
  }
  test('filtrar productos por una categoría ajena no trae nada', async () => {
    const r = await e.pedir('GET', `/productos?categoriaId=${a.categoria}`, { token: duenaB });
    assert.deepEqual(r.json, []);
  });
  test('la disponibilidad de una sucursal ajena da 403', async () => {
    const r = await e.pedir('GET', `/disponibilidad?sucursal=${a.sucursal}`, { token: duenaB });
    assert.equal(r.status, 403);
  });
});

describe('escribir por id directo', () => {
  const casos = [
    ['PATCH', (x) => `/negocios/${x.id}`, { nombre: 'HACKEADO' }],
    ['PATCH', (x) => `/sucursales/${x.sucursal}`, { nombre: 'HACKEADO' }],
    ['PATCH', (x) => `/categorias/${x.categoria}`, { nombre: 'HACKEADO' }],
    ['PATCH', (x) => `/productos/${x.producto}`, { precio: '1' }],
    ['PATCH', (x) => `/combos/${x.combo}`, { precio: 1 }],
    ['PATCH', (x) => `/usuarios/${x.usuarios.duena.id}/password`, { password: 'hackeada123' }],
    ['DELETE', (x) => `/sucursales/${x.sucursal}`],
    ['DELETE', (x) => `/categorias/${x.categoria}`],
    ['DELETE', (x) => `/productos/${x.producto}`],
    ['DELETE', (x) => `/combos/${x.combo}`],
    ['DELETE', (x) => `/usuarios/${x.usuarios.duena.id}`],
  ];
  for (const [metodo, ruta, body] of casos) {
    const nombre = ruta({ id: ':id', sucursal: ':id', categoria: ':id', producto: ':id', combo: ':id', usuarios: { duena: { id: ':id' } } });
    test(`${metodo} ${nombre} ajeno da 404 y no cambia nada`, async () => {
      const r = await e.pedir(metodo, ruta(a), { token: duenaB, body });
      assert.equal(r.status, 404);
      sinRastros(r.texto);
      await intacto();
    });
  }
});

describe('colgar cosas propias de ids ajenos', () => {
  test('crear un producto en una categoría ajena', async () => {
    const r = await e.pedir('POST', '/productos', { token: duenaB, body: { nombre: 'Intruso', categoriaId: a.categoria } });
    assert.equal(r.status, 404);
    await intacto();
  });
  test('mudar un producto propio a una categoría ajena', async () => {
    const r = await e.pedir('PATCH', `/productos/${b.producto2}`, { token: duenaB, body: { categoriaId: a.categoria } });
    assert.equal(r.status, 404);
    await intacto();
  });
  test('aumento masivo sobre una categoría ajena', async () => {
    const r = await e.pedir('POST', '/productos/aumento-masivo', { token: duenaB, body: { porcentaje: 50, categoriaIds: [a.categoria] } });
    assert.equal(r.status, 400);
    await intacto();
  });
  test('aumento masivo sin categorías no toca al otro negocio', async () => {
    const r = await e.pedir('POST', '/productos/aumento-masivo', { token: duenaB, body: { porcentaje: 50 } });
    assert.equal(r.json.productosAfectados, 2);
    sinRastros(r.texto);
    await intacto();
  });
  test('marcar agotado en una sucursal ajena', async () => {
    const r = await e.pedir('PATCH', '/disponibilidad', { token: duenaB, body: { productoId: a.producto2, sucursalId: a.sucursal, agotado: true } });
    assert.equal(r.status, 403);
    await intacto();
  });
  test('marcar un producto ajeno en la sucursal propia (así se le lee el nombre)', async () => {
    const r = await e.pedir('PATCH', '/disponibilidad', { token: duenaB, body: { productoId: a.producto, sucursalId: b.sucursal, agotado: true } });
    assert.equal(r.status, 404);
    sinRastros((await e.pedir('GET', `/disponibilidad?sucursal=${b.sucursal}`, { token: duenaB })).texto);
    await intacto();
  });
  test('la tablet tampoco puede marcar un producto ajeno', async () => {
    const r = await e.pedir('PATCH', '/disponibilidad', { token: b.usuarios.tablet.token, body: { productoId: a.producto, agotado: true } });
    assert.equal(r.status, 404);
    await intacto();
  });
  test('crear un acceso de tablet atado a una sucursal ajena', async () => {
    const r = await e.pedir('POST', '/usuarios', {
      token: duenaB, body: { email: `espia@${b.slug}.test`, password: 'clave12345', rol: 'tablet', sucursalId: a.sucursal },
    });
    assert.equal(r.status, 404);
    await intacto();
  });
  test('armar un combo con un producto ajeno', async () => {
    const r = await e.pedir('POST', '/combos', { token: duenaB, body: { nombre: 'Espía', slug: `espia-${b.slug}`, items: [{ productoId: a.producto }] } });
    assert.equal(r.status, 404);
    await intacto();
  });
  test('meter un producto ajeno en un combo propio', async () => {
    const r = await e.pedir('PATCH', `/combos/${b.combo}`, { token: duenaB, body: { items: [{ productoId: a.producto }] } });
    assert.equal(r.status, 404);
    await intacto();
  });
  for (const [ruta, base] of [['categorias', {}], ['combos', {}], ['sucursales', {}]]) {
    test(`mandar negocioId en el payload de /${ruta} se rechaza`, async () => {
      const r = await e.pedir('POST', `/${ruta}`, { token: duenaB, body: { nombre: 'X', slug: `x-${b.slug}`, negocioId: a.id, ...base } });
      assert.equal(r.status, 400);
      await intacto();
    });
  }
});

test('el menú público de un negocio no muestra nada del otro', async () => {
  const r = await e.pedir('GET', `/menu?negocio=${b.slug}`);
  assert.equal(r.status, 200);
  sinRastros(r.texto);
  const cruzado = await e.pedir('GET', `/menu?negocio=${b.slug}&sucursal=centro-${a.slug}`);
  assert.equal(cruzado.status, 404);
});

describe('dos negocios pueden usar los mismos nombres', () => {
  for (const [ruta, campo, tabla] of [['categorias', 'categoria', 'categorias'], ['combos', 'combo', 'combo'], ['sucursales', 'sucursal', 'sucursal']]) {
    test(`el segundo puede crear en /${ruta} un slug que ya usa el primero`, async () => {
      const { rows } = await e.db.query(`select slug from ${tabla} where id=$1`, [a[campo]]);
      const r = await e.pedir('POST', `/${ruta}`, { token: duenaB, body: { nombre: 'Mismo slug', slug: rows[0].slug } });
      assert.equal(r.status, 201, r.texto);
      const repetido = await e.pedir('POST', `/${ruta}`, { token: duenaB, body: { nombre: 'Otra vez', slug: rows[0].slug } });
      assert.equal(repetido.status, 409, 'repetido dentro del mismo negocio');
      await intacto();
    });
  }
});

describe('con lo propio sí se puede', () => {
  test('mudar un producto a otra categoría propia', async () => {
    const cat = await e.pedir('POST', '/categorias', { token: duenaB, body: { nombre: 'Té', slug: `te-${b.slug}` } });
    await e.pedir('PATCH', `/productos/${b.producto2}`, { token: duenaB, body: { categoriaId: cat.json.id } });
    assert.equal((await e.pedir('GET', `/productos/${b.producto2}`, { token: duenaB })).json.categoria.id, cat.json.id);
  });
  test('un combo guarda, muestra y reemplaza sus productos', async () => {
    const r = await e.pedir('PATCH', `/combos/${b.combo}`, { token: duenaB, body: { items: [{ productoId: b.producto2 }, { textoLibre: 'Jugo del día', cantidad: 2 }] } });
    assert.deepEqual(r.json.items.sort((x, y) => x.orden - y.orden).map((i) => i.producto?.id ?? i.textoLibre), [b.producto2, 'Jugo del día']);
    const { rows } = await e.db.query('select count(*)::int n from combo_item where "comboId"=$1 or id=$2', [b.combo, b.item]);
    assert.equal(rows[0].n, 2, 'los items viejos no quedan huérfanos');
  });
});
