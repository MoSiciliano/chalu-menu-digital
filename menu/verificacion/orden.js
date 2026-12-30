// El menú se dibuja en pasos que dependen uno del otro (ver arranque.js).
// Esto comprueba que ningún paso falle en silencio. Uso: node orden.js [dir-del-menu]
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const servidor = http.createServer((q, r) => {
  const archivo = path.join(RAIZ, path.normalize(new URL(q.url, 'http://x').pathname));
  if (!archivo.startsWith(RAIZ) || !fs.existsSync(archivo)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream' });
  fs.createReadStream(archivo).pipe(r);
});

let fallas = 0;
const comprobar = (que, ok, detalle = '') => { console.log(`  ${ok ? 'OK   ' : 'FALLA'} ${que} ${ok ? '' : detalle}`); if (!ok) fallas++; };

(async () => {
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${servidor.address().port}/index.html`;
  const navegador = await chromium.launch();
  const abrir = async (sin) => {
    const pagina = await navegador.newPage({ viewport: { width: 390, height: 844 } });
    const errores = [];
    pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    pagina.on('pageerror', (e) => errores.push(String(e)));
    await pagina.route('**/menu?*', (r) => r.fulfill({ path: path.join(__dirname, 'carta-aprobada.json'), headers: { 'access-control-allow-origin': '*' } }));
    if (sin) await pagina.route(`**/${sin}`, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await pagina.goto(url, { waitUntil: 'load' });
    await pagina.waitForSelector('html[data-carta="lista"]');
    return { pagina, errores };
  };

  const { pagina, errores } = await abrir();
  comprobar('la carta abre sin un solo error', errores.length === 0, errores.join(' | '));
  const sinDescripcion = await pagina.evaluate(() => [...document.querySelectorAll('.beverage-list63 li')]
    .filter((li) => !li.querySelector('.chalu-description')).map((li) => li.querySelector('span').textContent));
  comprobar('las bebidas tienen su descripción', JSON.stringify(sinDescripcion) === JSON.stringify(['Agua o Gaseosa', 'Té Verde', 'Té Negro', 'Té Hibiscus']), sinDescripcion.join(', '));

  for (const [archivo, paso] of [['carta.js', 'carta'], ['explorador-productos.js', 'explorador'], ['chalu-editorial.js', 'editorial']]) {
    const caso = await abrir(archivo);
    comprobar(`si falta ${archivo}, la consola dice qué paso falta`, caso.errores.some((e) => e.includes(`"${paso}"`)), caso.errores.join(' | '));
  }
  await navegador.close();
  servidor.close();
  process.exit(fallas ? 1 : 0);
})();
