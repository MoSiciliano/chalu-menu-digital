/**
 * La carta en un navegador, contra la API de verdad y dos negocios descartables.
 * Necesita backend/ compilado y Postgres. Uso: npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const BACKEND = path.join(__dirname, '../../backend');
const { prepararEntorno } = require(path.join(BACKEND, 'test/apoyo/entorno'));

const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
const { cloudinaryFalso, PNG } = require(path.join(BACKEND, 'test/apoyo/cloudinary-falso'));
let nube, e, a, b, servidor, sitio, navegador;

before(async () => {
  nube = await cloudinaryFalso();
  e = await prepararEntorno(nube.env); ({ a, b } = e);
  // El primero lleva la carta de Chálu; el segundo queda con lo suyo.
  await e.db.query('delete from categorias where "negocioId"=$1', [a.id]);
  await e.db.query('delete from combo where "negocioId"=$1', [a.id]);
  const { fuenteDeDatos } = require(path.join(BACKEND, 'dist/config/fuente-de-datos'));
  const ds = await fuenteDeDatos({ synchronize: false }).initialize();
  await require(path.join(BACKEND, 'dist/seed/cargar-contenido')).cargarContenido(ds, a.id);
  await ds.destroy();
  servidor = http.createServer((q, r) => {
    const archivo = path.join(RAIZ, path.normalize(new URL(q.url, 'http://x').pathname));
    if (!archivo.startsWith(RAIZ) || !fs.existsSync(archivo)) return r.writeHead(404).end();
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] ?? 'application/octet-stream' });
    if (!archivo.endsWith('.html')) return fs.createReadStream(archivo).pipe(r);
    const de = archivo.endsWith('otra-carta.html') ? b : a;
    r.end(fs.readFileSync(archivo, 'utf8').replaceAll('http://localhost:3000', e.api.base).replace('"API"', `"${e.api.base}"`)
      .replace('data-negocio="chalu"', `data-negocio="${de.slug}"`).replace('"NEGOCIO"', `"${de.slug}"`));
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  sitio = `http://127.0.0.1:${servidor.address().port}`;
  navegador = await chromium.launch();
});
after(async () => { await navegador?.close(); servidor?.close(); await e?.cerrar(); nube?.cerrar(); });

async function abrir(ruta = '/index.html', antes) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await contexto.newPage();
  p.errores = [];
  p.on('pageerror', (x) => p.errores.push(String(x)));
  p.on('console', (m) => m.type() === 'error' && p.errores.push(m.text()));
  await antes?.(p);
  await p.goto(sitio + ruta);
  return p;
}
const lista = (p) => p.waitForSelector('html[data-carta="lista"]');
const idDe = async (clave, slug) => (await e.db.query(
  'select p.id from productos p join categorias c on c.id=p."categoriaId" where c."negocioId"=$1 and p.clave=$2 and c.slug=$3', [a.id, clave, slug])).rows[0].id;
const cambiar = (metodo, ruta, body) => e.pedir(metodo, ruta, { token: a.usuarios.duena.token, body }).then((r) => {
  assert.ok(r.status < 300, r.texto); return r.json;
});

test('la carta de Chálu abre completa y sin un solo error', async () => {
  const p = await abrir(); await lista(p);
  assert.deepEqual(p.errores, []);
  assert.equal(await p.locator('main li[data-product]').count(), 78);
  assert.equal(await p.locator('#quick-list tbody tr').count(), 7);
});
test('un precio cambiado en el panel es el que se ve en la carta', async () => {
  await cambiar('PATCH', `/productos/${await idDe('limonada', 'sin-cafe')}`, { precio: '6543.50' });
  const p = await abrir(); await lista(p);
  assert.equal(await p.locator('#sin-cafe li[data-product="limonada"] strong').textContent(), '$6.543,50');
});
test('lo que se agota en un local se marca ahí y no en el otro, y sigue en la carta', async () => {
  for (const [clave, slug] of [['brownie', 'cookies'], ['latte', 'cafe']]) {
    await cambiar('PATCH', '/disponibilidad', { productoId: await idDe(clave, slug), sucursalId: a.sucursal, agotado: true });
  }
  const aca = await abrir(`/index.html?sucursal=centro-${a.slug}`); await lista(aca);
  const fila = aca.locator('#cookies li[data-product="brownie"]');
  assert.equal(await fila.locator('strong').textContent(), 'se acabó');
  assert.doesNotMatch(await fila.textContent(), /\$/);
  assert.match(await aca.locator('#quick-list tr', { hasText: 'Latte' }).textContent(), /se acabó/);
  await aca.locator('[data-cookie="brownie"]').click();
  assert.equal(await aca.locator('.cookie-annotation').textContent(), 'Browniese acabó');
  const alla = await abrir(`/index.html?sucursal=norte-${a.slug}`); await lista(alla);
  assert.equal(await alla.locator('#cookies li[data-product="brownie"] strong').textContent(), '$5.200');
});
test('cambiarle el nombre a una cookie o a un café no rompe su dibujo', async () => {
  await cambiar('PATCH', `/productos/${await idDe('clasica', 'cookies')}`, { nombre: 'La de siempre' });
  await cambiar('PATCH', `/productos/${await idDe('americano', 'cafe')}`, { nombre: 'Café largo' });
  const p = await abrir(); await lista(p);
  await p.locator('[data-cookie="clasica"]').click();
  assert.match(await p.locator('.cookie-annotation').textContent(), /^La de siempre/);
  await p.locator('#next-coffee').click();
  assert.deepEqual([await p.locator('#selected-coffee').textContent(), await p.locator('#cup-legend').textContent()], ['Café largo', 'café + agua']);
});
test('las tazas dan la vuelta con cualquier cantidad de cafés', async () => {
  const cafe = (await e.db.query(`select id from categorias where "negocioId"=$1 and slug='cafe'`, [a.id])).rows[0].id;
  const nuevo = await cambiar('POST', '/productos', { nombre: 'Café nuevo', categoriaId: cafe, precio: '100', orden: 99 });
  const vuelta = async (cuantos) => {
    const p = await abrir(); await lista(p);
    const vistos = [];
    for (let i = 0; i < cuantos; i++) {
      vistos.push(await p.locator('#selected-coffee').textContent());
      assert.ok(await p.locator('.cup-option61[aria-hidden="false"]').count() <= 3);
      await p.locator('#next-coffee').click();
    }
    assert.equal(new Set(vistos).size, cuantos);
    assert.equal(await p.locator('#selected-coffee').textContent(), vistos[0]);
    assert.deepEqual(p.errores, []);
  };
  await vuelta(8);
  await e.db.query(`update productos set activo=false where "categoriaId"=$1 and clave not in ('espresso','latte')`, [cafe]);
  await vuelta(2);
  await e.db.query(`update productos set activo=true where "categoriaId"=$1`, [cafe]);
  await cambiar('DELETE', `/productos/${nuevo.id}`);
});
test('una categoría creada en el panel aparece, y una apagada desaparece sin dejar huecos', async () => {
  const c = await cambiar('POST', '/categorias', { nombre: 'Helados', slug: 'helados', recorrido: 'para_comer', orden: 50 });
  await cambiar('POST', '/productos', { nombre: 'Un kilo', categoriaId: c.id, precio: '9000' });
  await e.db.query(`update categorias set activa=false where "negocioId"=$1 and slug in ('pan','cafe')`, [a.id]);
  const p = await abrir(); await lista(p);
  assert.match(await p.locator('#categoria-helados').textContent(), /Helados.*Un kilo\$9\.000/);
  await p.locator('#open-index').click();
  assert.equal(await p.locator('.index-links a', { hasText: 'Helados' }).count(), 1);
  assert.equal(await p.locator('.index-links a', { hasText: /^Pan$/ }).count(), 0);
  assert.equal(await p.locator('#pan, #cafe').filter({ visible: true }).count(), 0);
  assert.deepEqual(p.errores, []);
  await e.db.query('update categorias set activa=true where "negocioId"=$1', [a.id]);
});
test('una descripción sumada desde el panel va abajo del nombre, en cualquier lista', async () => {
  await e.db.query(`update productos p set descripcion='Una descripción nueva, de un par de renglones, para ver dónde cae.'
    from categorias c where c.id=p."categoriaId" and c."negocioId"=$1 and c.recorrido <> 'para_tomar_algo'`, [a.id]);
  const p = await abrir(); await lista(p);
  const mal = await p.evaluate(() => [...document.querySelectorAll('main .food-list62 li')].filter((li) => {
    const [nombre, texto] = [li.querySelector('span, .product-choice'), li.querySelector(':scope > p')].map((n) => n.getBoundingClientRect());
    return texto.top < nombre.bottom - 4 || texto.width < 250;
  }).map((li) => `${li.closest('[id]').id} ${li.dataset.product}`));
  assert.deepEqual(mal, []);
});
test('un combo nuevo aparece con su horario y su precio', async () => {
  await cambiar('POST', '/combos', { nombre: 'Merienda', slug: 'merienda', precio: 12000, desdeHora: '16:00', hastaHora: '19:30', diasDisponibles: ['sabado'], items: [{ textoLibre: 'medialunas', cantidad: 2 }] });
  const p = await abrir(); await lista(p);
  assert.equal(await p.locator('#combo-merienda').textContent(), 'MeriendaSábado · 16 a 19:30 hs.$12.0002 medialunas');
});
test('una foto subida reemplaza a la ilustrativa, baja una sola medida y recién cuando hace falta', async () => {
  for (const id of [await idDe('croissant', 'laminados'), await idDe('banoffee', 'tortas')]) {
    const datos = new FormData(); datos.append('foto', new Blob([PNG]), 'x.png');
    assert.equal((await fetch(`${e.api.base}/productos/${id}/foto`, { method: 'POST', body: datos, headers: { Authorization: `Bearer ${a.usuarios.duena.token}` } })).status, 201);
  }
  const pedidas = [];
  const p = await abrir('/index.html', (x) => x.route('https://res.cloudinary.com/**', (r) => { pedidas.push(r.request().url()); return r.fulfill({ contentType: 'image/png', body: PNG }); }));
  await lista(p);
  await p.waitForTimeout(300);
  assert.deepEqual(pedidas, [], 'nada se baja en la primera pantalla');
  const img = p.locator('#laminados-foto-croissant img');
  await img.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => ((i) => i.complete && i.currentSrc.includes('cloudinary'))(document.querySelector('#laminados-foto-croissant img')));
  const suya = (await img.getAttribute('src')).split('/v1/')[1];
  const bajadas = pedidas.filter((u) => u.endsWith(suya));
  assert.equal(bajadas.length, 1);
  assert.match(bajadas[0], /f_auto,q_auto,w_400/); // 342 px a densidad 1
  assert.equal(await p.locator('#laminados-foto-croissant figcaption').isVisible(), false);
  // La primera del carrusel es una real: Matilda y Banoffee pasan adelante.
  assert.match(await p.locator('.tortas-track img').nth(1).getAttribute('src'), /res\.cloudinary\.com/);
  assert.deepEqual(p.errores, []);
  await p.context().close();
  for (const [clave, slug] of [['croissant', 'laminados'], ['banoffee', 'tortas']]) await cambiar('DELETE', `/productos/${await idDe(clave, slug)}/foto`);
});
test('seguridad: HTML en un nombre, una descripción o un combo se ve como texto', async () => {
  const veneno = '<img src=x onerror="window.hackeado=1">';
  await e.db.query(`update productos set nombre=$1::text, descripcion=$1::text, "notaDisponibilidad"=$1::text where id = any($2)`,
    [veneno, [await idDe('cortado', 'cafe'), await idDe('chocochalu', 'sin-cafe'), await idDe('ciabatta', 'de-cocina-tostados-y-ciabatta'), await idDe('banoffee', 'tortas')]]);
  await e.db.query('update categorias set nombre=$1::text, "avisoDisponibilidad"=$1::text where "negocioId"=$2 and slug in (\'te\',\'desayunos\',\'helados\')', [veneno, a.id]);
  await e.db.query('update combo set nombre=$1::text, descripcion=$1::text where "negocioId"=$2', [veneno, a.id]);
  const p = await abrir(); await lista(p);
  await p.locator('#next-coffee').click(); await p.locator('#next-coffee').click();
  assert.equal(await p.locator('#selected-coffee').textContent(), veneno);
  assert.equal(await p.evaluate(() => window.hackeado), undefined);
  assert.equal(await p.locator('img[src="x"]').count(), 0);
});
test('seguridad: aunque algo se inyectara, la página no lo ejecuta ni lo deja salir', async () => {
  const p = await abrir('/index.html', (x) => x.route('https://malo.test/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'ok' })));
  await lista(p);
  const r = await p.evaluate(async () => {
    const s = document.createElement('script'); s.textContent = 'window.corrio=1'; document.body.append(s);
    return [window.corrio ?? null, await fetch('https://malo.test/').then(() => 'salió', () => 'bloqueado')];
  });
  assert.deepEqual(r, [null, 'bloqueado']);
});
test('seguridad: el negocio no se puede cambiar desde la dirección', async () => {
  const p = await abrir(`/index.html?negocio=${b.slug}&sucursal=centro-${b.slug}`); await lista(p);
  assert.ok(!(await p.content()).includes('segundo'));
  assert.equal(await p.locator('#especiales li').count(), 4);
});
test('sin conexión muestra la última carta vista y lo dice; sin copia, ofrece reintentar', async () => {
  const p = await abrir(); await lista(p);
  await p.route('**/menu?*', (r) => r.abort());
  await p.reload(); await lista(p);
  assert.match(await p.locator('[data-cartel]').textContent(), /Sin conexión/);
  assert.equal(await p.locator('#especiales li').count(), 4);

  const q = await abrir('/index.html', (x) => x.route('**/menu?*', (r) => r.fulfill({ status: 500, body: 'x' })));
  await q.waitForSelector('html[data-carta="error"]');
  assert.equal(await q.locator('#route-content, .route-switch61, .journey-progress').filter({ visible: true }).count(), 0);
  await q.unroute('**/menu?*');
  await q.getByRole('button', { name: 'Probar de nuevo' }).click(); await lista(q);
  assert.equal(await q.locator('#especiales li').count(), 4);
});
test('tocar un botón antes de que lleguen los datos no se pierde', async () => {
  let soltar; const espera = new Promise((ok) => { soltar = ok; });
  const p = await abrir('/index.html', (x) => x.route('**/menu?*', async (r) => { await espera; await r.continue(); }));
  await p.locator('.entry-choices [data-route="food"]').click();
  soltar(); await lista(p);
  await p.waitForFunction(() => scrollY > 300);
  assert.equal(await p.locator('.entry-choices [data-route="food"]').getAttribute('aria-pressed'), 'true');
});
test('otra carta, con otro negocio y otro diseño, usa el mismo núcleo', async () => {
  const p = await abrir(`/verificacion/otra-carta.html?sucursal=centro-${b.slug}`); await lista(p);
  assert.deepEqual(p.errores, []);
  assert.equal(await p.locator('h2').textContent(), 'Café segundo');
  assert.deepEqual(await p.locator('li').allTextContents(), ['SECRETO-segundose acabó', 'Otro segundo$2.000']);
});
