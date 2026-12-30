/** Segunda ronda: lo que intentaría alguien de afuera con tiempo. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const { prepararEntorno, levantarApi, CLAVE } = require('./apoyo/entorno');

let e, a, b, U;
const SECRETO = () => process.env.JWT_SECRET;
const claims = (u) => ({ id: u.id, email: u.email, rol: u.rol, negocioId: u.negocioId, sucursalId: u.sucursalId });
before(async () => { e = await prepararEntorno(); ({ a, b } = e); U = a.usuarios; });
after(() => e?.cerrar());
const auth = (token) => ({ token });

describe('sesiones', () => {
  test('un token bien firmado pero sin id no entra como "el primero que aparezca"', async () => {
    for (const cuerpo of [{ rol: 'duena' }, { id: null }, { id: { x: 1 } }, { id: ['a'] }, { id: '' }, { id: 'x' }]) {
      const r = await e.pedir('GET', '/usuarios', auth(jwt.sign(cuerpo, SECRETO(), { expiresIn: '1h' })));
      assert.equal(r.status, 401, `${JSON.stringify(cuerpo)} dio ${r.status}`);
    }
  });
  test('un token sin vencimiento no sirve', async () => {
    const r = await e.pedir('GET', '/usuarios', auth(jwt.sign(claims(U.duena), SECRETO())));
    assert.equal(r.status, 401);
  });
  test('un token con otro algoritmo no sirve aunque la clave sea la misma', async () => {
    const r = await e.pedir('GET', '/usuarios', auth(jwt.sign(claims(U.duena), SECRETO(), { algorithm: 'HS512', expiresIn: '1h' })));
    assert.equal(r.status, 401);
  });
  test('el rol y el negocio que diga el token no importan: manda la base', async () => {
    const t = jwt.sign({ ...claims(U.tablet), rol: 'duena', negocioId: b.id }, SECRETO(), { expiresIn: '1h' });
    assert.equal((await e.pedir('GET', '/usuarios', auth(t))).status, 403);
  });
  test('cambiar la contraseña cierra las sesiones abiertas de ese acceso', async () => {
    const vieja = U.encargada.token;
    assert.equal((await e.pedir('GET', '/combos', auth(vieja))).status, 200);
    await new Promise((r) => setTimeout(r, 1100)); // iat tiene precisión de segundos
    assert.equal((await e.pedir('PATCH', `/usuarios/${U.encargada.id}/password`, { token: U.duena.token, body: { password: 'otra-clave-123' } })).status, 200);
    assert.equal((await e.pedir('GET', '/combos', auth(vieja))).status, 401);
  });
  test('una tablet cuyo local se borró se queda sin nada que tocar', async () => {
    const id = (await e.pedir('POST', '/sucursales', { token: U.duena.token, body: { nombre: 'Temporal', slug: 'temporal' } })).json.id;
    const u = (await e.pedir('POST', '/usuarios', { token: U.duena.token, body: { email: `t@${a.slug}.test`, password: 'clave12345', rol: 'tablet', sucursalId: id } })).json;
    await e.pedir('DELETE', `/sucursales/${id}`, auth(U.duena.token));
    const t = jwt.sign({ id: u.id }, SECRETO(), { expiresIn: '1h' });
    assert.equal((await e.pedir('GET', '/disponibilidad/carta', auth(t))).status, 403);
  });
});

describe('contaminar datos', () => {
  test('__proto__ y constructor en el payload no hacen nada', async () => {
    for (const cuerpo of ['{"nombre":"X","slug":"proto","__proto__":{"negocioId":"x"}}', '{"nombre":"X","slug":"proto","constructor":{"prototype":{"rol":"duena"}}}']) {
      const r = await fetch(`${e.api.base}/categorias`, { method: 'POST', headers: { Authorization: `Bearer ${U.duena.token}`, 'Content-Type': 'application/json' }, body: cuerpo });
      assert.ok(r.status < 500, String(r.status));
    }
    assert.equal((await e.pedir('GET', '/usuarios', auth(U.tablet.token))).status, 403);
  });
  test('no se cuela el id de otro registro al crear', async () => {
    for (const [ruta, body] of [
      ['/categorias', { id: a.categoria, nombre: 'X', slug: 'x' }],
      ['/productos', { id: a.producto, nombre: 'X', categoriaId: b.categoria }],
      ['/combos', { nombre: 'X', slug: 'x', items: [{ id: a.item, textoLibre: 'robado' }] }],
    ]) assert.equal((await e.pedir('POST', ruta, { token: b.usuarios.duena.token, body })).status, 400, ruta);
  });
  test('un producto no puede quedar huérfano de categoría', async () => {
    const r = await e.pedir('PATCH', `/productos/${a.producto}`, { token: U.duena.token, body: { categoriaId: null } });
    assert.equal(r.status, 400);
    assert.equal((await e.db.query('select "categoriaId" c from productos where id=$1', [a.producto])).rows[0].c, a.categoria);
  });
  test('una lista donde va un solo valor no rompe ni abre el filtro', async () => {
    const T = b.usuarios.duena.token;
    for (const ruta of [`/productos?categoriaId=${b.categoria}&categoriaId=${a.categoria}`, `/disponibilidad?sucursal=${b.sucursal}&sucursal=${a.sucursal}`, `/disponibilidad/carta?sucursal=${b.sucursal}&sucursal=${a.sucursal}`]) {
      const r = await e.pedir('GET', ruta, auth(T));
      assert.ok(r.status >= 400 && r.status < 500, `${ruta} dio ${r.status}`);
      assert.ok(!r.texto.includes('primero'));
    }
  });
  test('bajar precios con redondeo no deja nada en $ 0', async () => {
    await e.pedir('PATCH', `/productos/${a.producto}`, { token: U.duena.token, body: { precio: '300' } });
    const r = await e.pedir('POST', '/productos/aumento-masivo', { token: U.duena.token, body: { porcentaje: -50, redondearA: 1000, simular: true } });
    for (const c of r.json.cambios) for (const v of Object.values(c.despues)) assert.ok(v > 0, `${c.nombre} quedó en ${v}`);
  });
  test('dos toques a la vez sobre el mismo producto no se pisan', async () => {
    const body = { productoId: a.producto2, sucursalId: a.sucursal2, agotado: true };
    const rs = await Promise.all(Array.from({ length: 8 }, () => e.pedir('PATCH', '/disponibilidad', { token: U.duena.token, body })));
    assert.deepEqual([...new Set(rs.map((r) => r.status))], [200]);
  });
});

describe('fugas', () => {
  test('lo privado no queda guardado en cachés del camino', async () => {
    for (const ruta of ['/usuarios', '/productos']) {
      assert.match((await e.pedir('GET', ruta, auth(U.duena.token))).headers.get('cache-control') ?? '', /no-store/, ruta);
    }
  });
  test('los errores no cuentan nada del sistema', async () => {
    const rs = [
      await e.pedir('GET', '/productos/x', auth(U.duena.token)), await e.pedir('GET', '/no-existe'),
      { texto: await (await fetch(`${e.api.base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{roto' })).text() },
    ];
    for (const r of rs) assert.doesNotMatch(r.texto, /node_modules|\n\s+at |select |postgres|typeorm|dist\//i);
  });
  test('la carta no muestra productos de una categoría oculta ni una sucursal cerrada', async () => {
    await e.db.query('update categorias set activa=false where id=$1', [b.categoria]);
    await e.db.query('update sucursal set activa=false where id=$1', [b.sucursal2]);
    const r = await e.pedir('GET', `/menu?negocio=${b.slug}`);
    assert.ok(!r.texto.includes('Otro segundo'));
    assert.equal((await e.pedir('GET', `/menu?negocio=${b.slug}&sucursal=norte-${b.slug}`)).status, 404);
  });
});

describe('CORS', () => {
  let api;
  before(async () => { api = await levantarApi({ NODE_ENV: 'production', ORIGENES_PERMITIDOS: 'https://panel.test' }); });
  after(() => api?.proceso.kill());
  const permitido = async (ruta, Origin) => (await fetch(api.base + ruta, { headers: { Origin } })).headers.get('access-control-allow-origin');
  test('en producción el panel entra y otro sitio no', async () => {
    assert.equal(await permitido('/usuarios', 'https://panel.test'), 'https://panel.test');
    for (const o of ['https://malo.test', 'https://panel.test.malo.test', 'null']) assert.equal(await permitido('/usuarios', o), null, o);
  });
  test('la carta pública se puede leer desde cualquier sitio, sin credenciales', async () => {
    const r = await fetch(`${api.base}/menu?negocio=${a.slug}`, { headers: { Origin: 'https://otra-carta.test' } });
    assert.equal(r.headers.get('access-control-allow-origin'), '*');
    assert.equal(r.headers.get('access-control-allow-credentials'), null);
  });
});

describe('configuración que se olvida', () => {
  test('sin NODE_ENV se comporta como producción', async () => {
    await assert.rejects(async () => {
      const api = await levantarApi({ NODE_ENV: '', JWT_SECRET: 'cambiar_esto_por_un_secreto_largo' });
      api.proceso.kill();
    }, /JWT_SECRET/);
  });
  test('la carga inicial no crea accesos con la clave de ejemplo en producción', async () => {
    const { codigo, salida } = await new Promise((ok) => execFile(process.execPath, ['dist/seed/bootstrap'], {
      cwd: path.join(__dirname, '..'), env: { ...process.env, NODE_ENV: 'production', SEED_PASSWORD: '' },
    }, (error, out, err) => ok({ codigo: error?.code ?? 0, salida: out + err })));
    assert.notEqual(codigo, 0);
    assert.match(salida, /SEED_PASSWORD/);
  });
});

describe('fuerza bruta', () => {
  const entrar = (api, email, password, headers = {}) => fetch(`${api.base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ email, password }),
  });
  test('inventarse la IP en una cabecera no esquiva el límite', async () => {
    let ultimo;
    for (let i = 0; i < 6; i++) ultimo = await entrar(e.api, `x${i}@nada.test`, 'x', { 'X-Forwarded-For': `10.0.0.${i}` });
    assert.equal(ultimo.status, 429);
  });
  test('repartir los intentos entre muchas IP frena igual, por cuenta', async () => {
    // Detrás de un proxy de confianza la IP sí sale de la cabecera: así se simulan muchas.
    const api = await levantarApi({ PROXIES_DE_CONFIANZA: '1' });
    try {
      const estados = [];
      for (let i = 0; i < 25; i++) estados.push((await entrar(api, b.usuarios.duena.email, 'mala', { 'X-Forwarded-For': `10.1.0.${i}` })).status);
      assert.equal(estados[0], 401);
      assert.equal(estados.at(-1), 429);
      const otra = await entrar(api, b.usuarios.encargada.email, CLAVE, { 'X-Forwarded-For': '10.2.0.1' });
      assert.equal(otra.status, 201, 'las demás cuentas siguen entrando');
      const inexistente = [];
      for (let i = 0; i < 25; i++) inexistente.push((await entrar(api, 'nadie@nada.test', 'mala', { 'X-Forwarded-For': `10.3.0.${i}` })).status);
      assert.deepEqual(inexistente, estados, 'el freno no delata qué emails existen');
    } finally { api.proceso.kill(); }
  });
  test('un email que no existe tarda lo mismo que uno que sí', async () => {
    const api = await levantarApi({ PROXIES_DE_CONFIANZA: '1' });
    try {
      let ip = 0;
      const medir = async (email) => {
        const ts = [];
        for (let i = 0; i < 5; i++) { const t = performance.now(); await entrar(api, email, 'mala', { 'X-Forwarded-For': `10.4.0.${ip++}` }); ts.push(performance.now() - t); }
        return ts.sort((x, y) => x - y)[2];
      };
      const hash = await require('bcrypt').hash('x', 10); // el costo real, no el barato de las pruebas
      await e.db.query('update usuario set "passwordHash"=$1 where id=$2', [hash, b.usuarios.tablet.id]);
      const [si, no] = [await medir(b.usuarios.tablet.email), await medir('fantasma@nada.test')];
      assert.ok(Math.abs(si - no) < Math.max(si, no) * 0.5, `existe: ${si.toFixed()} ms, no existe: ${no.toFixed()} ms`);
    } finally { api.proceso.kill(); }
  });
  test('la API entera tiene un tope por IP, alto para un local lleno', async () => {
    const api = await levantarApi({ LIMITE_POR_MINUTO: '50' });
    try {
      const estados = await Promise.all(Array.from({ length: 60 }, () => fetch(`${api.base}/menu?negocio=${a.slug}`).then((r) => r.status)));
      assert.ok(estados.includes(200) && estados.includes(429));
    } finally { api.proceso.kill(); }
  });
});
