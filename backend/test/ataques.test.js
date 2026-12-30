/** Tokens truchos, payloads rotos, escalada de rol y fugas del endpoint público. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { prepararEntorno, levantarApi, CLAVE } = require('./apoyo/entorno');

let e, a, U;
const claims = (u) => ({ id: u.id, email: u.email, rol: u.rol, negocioId: u.negocioId, sucursalId: u.sucursalId });
before(async () => { e = await prepararEntorno(); a = e.a; U = a.usuarios; });
after(() => e?.cerrar());

describe('tokens', () => {
  const rechaza = (nombre, armar) => test(nombre, async () => {
    const r = await e.pedir('GET', '/usuarios', { token: armar() });
    assert.equal(r.status, 401);
  });
  rechaza('vencido', () => jwt.sign(claims(U.duena), process.env.JWT_SECRET, { expiresIn: -10 }));
  rechaza('firmado con otra clave', () => jwt.sign(claims(U.duena), 'otra-clave'));
  rechaza('sin firma (alg none)', () => jwt.sign(claims(U.duena), '', { algorithm: 'none' }));
  rechaza('con el rol editado a mano', () => {
    const [h, , f] = U.tablet.token.split('.');
    return [h, Buffer.from(JSON.stringify({ ...claims(U.tablet), rol: 'duena' })).toString('base64url'), f].join('.');
  });
  rechaza('basura', () => 'no.soy.untoken');

  test('un acceso desactivado deja de servir en el acto', async () => {
    const ok = await e.pedir('GET', '/combos', { token: U.encargada.token });
    assert.equal(ok.status, 200);
    await e.db.query('update usuario set activo=false where id=$1', [U.encargada.id]);
    const r = await e.pedir('GET', '/combos', { token: U.encargada.token });
    await e.db.query('update usuario set activo=true where id=$1', [U.encargada.id]);
    assert.equal(r.status, 401);
  });
  test('la API no arranca en producción con el JWT_SECRET de ejemplo', async () => {
    await assert.rejects(async () => {
      const api = await levantarApi({ NODE_ENV: 'production', JWT_SECRET: 'cambiar_esto_por_un_secreto_largo' });
      api.proceso.kill();
    }, /JWT_SECRET/);
  });
});

describe('roles', () => {
  test('la tablet no edita los datos del negocio', async () => {
    const r = await e.pedir('PATCH', `/negocios/${a.id}`, { token: U.tablet.token, body: { nombre: 'X' } });
    assert.equal(r.status, 403);
  });
  test('la tablet no crea sucursales, categorías, productos ni aumentos', async () => {
    for (const ruta of ['/sucursales', '/categorias', '/productos', '/productos/aumento-masivo', '/combos', '/usuarios']) {
      assert.equal((await e.pedir('POST', ruta, { token: U.tablet.token, body: {} })).status, 403, ruta);
    }
  });
  test('la dueña no se puede quedar afuera desactivándose a sí misma', async () => {
    const r = await e.pedir('DELETE', `/usuarios/${U.duena.id}`, { token: U.duena.token });
    assert.equal(r.status, 409);
  });
});

describe('fugas', () => {
  test('ninguna respuesta de /usuarios trae el hash de la contraseña', async () => {
    const lista = await e.pedir('GET', '/usuarios', { token: U.duena.token });
    const nuevo = await e.pedir('POST', '/usuarios', { token: U.duena.token, body: { email: `nueva@${a.slug}.test`, password: 'clave12345', rol: 'encargada' } });
    assert.equal(nuevo.status, 201);
    for (const r of [lista, nuevo]) assert.doesNotMatch(r.texto, /passwordHash|\$2[aby]\$/);
  });
  test('/menu solo devuelve campos del menú', async () => {
    const r = await e.pedir('GET', `/menu?negocio=${a.slug}&sucursal=centro-${a.slug}`);
    const claves = new Set();
    JSON.stringify(r.json, (k, v) => { if (k && !/^\d+$/.test(k)) claves.add(k); return v; });
    const permitidas = ['negocio', 'nombre', 'slug', 'instagram', 'sucursal', 'id', 'direccion', 'horario', 'generadoEn', 'categorias', 'recorrido', 'grupo',
      'avisoDisponibilidad', 'productos', 'descripcion', 'precios', 'unico', 'S', 'M', 'L', 'pendiente', 'foto', 'disponible', 'motivoNoDisponible',
      'notaDisponibilidad', 'diasDisponibles', 'combos', 'precio', 'precioPendiente', 'franja', 'enFranjaAhora', 'clave', 'sinEtiquetar', 'vuelve', 'url', 'srcset', 'alt', 'posicion', 'ilustrativa', 'items', 'cantidad'];
    assert.deepEqual([...claves].filter((k) => !permitidas.includes(k)), []);
    assert.ok(!r.texto.includes(a.id), 'el id interno del negocio no hace falta');
  });
});

describe('entradas rotas: 4xx, nunca 500', () => {
  const bien = (r) => assert.ok(r.status >= 400 && r.status < 500, `dio ${r.status}: ${r.texto.slice(0, 200)}`);
  test('ids que no son uuid', async () => {
    for (const ruta of ['/categorias', '/productos', '/combos']) {
      bien(await e.pedir('GET', `${ruta}/1'%20or%20'1'='1`, { token: U.duena.token }));
    }
    for (const ruta of ['/sucursales/x', '/categorias/x', '/productos/x', '/combos/x', '/usuarios/x']) {
      bien(await e.pedir('DELETE', ruta, { token: U.duena.token }));
    }
    bien(await e.pedir('GET', '/productos?categoriaId=x', { token: U.duena.token }));
    bien(await e.pedir('GET', '/disponibilidad?sucursal=x', { token: U.duena.token }));
  });
  test('campos de más y tipos equivocados', async () => {
    const casos = [
      ['/categorias', { nombre: 'X', slug: 'x', esAdmin: true }], ['/categorias', { nombre: 5, slug: 'x' }], ['/categorias', { nombre: 'X', slug: ['x'] }],
      ['/productos', { nombre: { a: 1 }, categoriaId: a.categoria }], ['/productos', { nombre: 'X', categoriaId: a.categoria, precio: 'gratis' }],
      ['/productos', { nombre: 'X', categoriaId: a.categoria, precio: '-5' }], ['/productos', { nombre: 'X', categoriaId: a.categoria, precio: '999999999999999' }],
      ['/productos', { nombre: 'X', categoriaId: a.categoria, orden: 99999999999 }],
      ['/productos/aumento-masivo', { porcentaje: '50' }], ['/productos/aumento-masivo', { porcentaje: 5, simular: 'false' }],
      ['/combos', { nombre: 'X', slug: 'x', precio: -1 }], ['/combos', { nombre: 'X', slug: 'x', desdeHora: '99:99' }],
      ['/combos', { nombre: 'X', slug: 'x', diasDisponibles: ['feriado'] }],
    ];
    for (const [ruta, body] of casos) {
      const r = await e.pedir('POST', ruta, { token: U.duena.token, body });
      assert.equal(r.status, 400, `${ruta} ${JSON.stringify(body)} dio ${r.status}`);
    }
  });
  test('strings larguísimos y caracteres nulos', async () => {
    const largo = 'a'.repeat(50_000);
    for (const nombre of [largo, 'x\u0000y', '', '   ']) {
      const r = await e.pedir('POST', '/categorias', { token: U.duena.token, body: { nombre, slug: 'largo' } });
      assert.equal(r.status, 400, `nombre ${JSON.stringify(nombre.slice(0, 5))} dio ${r.status}`);
    }
  });
  test('null en un campo obligatorio', async () => {
    const r = await e.pedir('PATCH', `/categorias/${a.categoria}`, { token: U.duena.token, body: { nombre: null } });
    assert.equal(r.status, 400);
  });
  test('una foto con esquema javascript: se rechaza', async () => {
    const r = await e.pedir('PATCH', `/productos/${a.producto}`, { token: U.duena.token, body: { fotoUrl: 'javascript:alert(1)' } });
    assert.equal(r.status, 400);
  });
  test('la inyección SQL se guarda como texto y nada más', async () => {
    const nombre = `'); drop table productos; --`;
    const r = await e.pedir('POST', '/productos', { token: U.duena.token, body: { nombre, categoriaId: a.categoria } });
    assert.equal(r.status, 201);
    assert.equal((await e.pedir('GET', `/productos/${r.json.id}`, { token: U.duena.token })).json.nombre, nombre);
  });
  test('/menu con parámetros raros', async () => {
    // Con corchetes Express 5 no arma listas ni objetos: es otro parámetro, y se ignora.
    for (const q of ['negocio[]=x', 'negocio[slug]=x', `negocio=${a.slug}&sucursal[]=x`]) {
      assert.equal((await e.pedir('GET', `/menu?${q}`)).status < 500, true, q);
    }
    for (const q of ["negocio=' or 1=1--", 'negocio=%00', 'negocio=a&negocio=b']) {
      bien(await e.pedir('GET', `/menu?${q}`));
    }
  });
});

// Último: gasta el cupo de intentos de la IP.
test('login: funciona, no distingue email inexistente de clave mala, y frena al sexto', async () => {
  const entrar = (email, password) => e.pedir('POST', '/auth/login', { body: { email, password } });
  const bien = await entrar(U.duena.email, CLAVE);
  assert.equal(bien.status, 201);
  assert.ok(bien.json.token);
  const malaClave = await entrar(U.duena.email, 'mala');
  const noExiste = await entrar('nadie@nada.test', 'mala');
  assert.equal(malaClave.status, 401);
  assert.equal(malaClave.texto, noExiste.texto);
  await entrar('nadie@nada.test', 'x'); await entrar('nadie@nada.test', 'x');
  assert.equal((await entrar(U.duena.email, CLAVE)).status, 429);
});
