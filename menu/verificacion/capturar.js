const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.env.OUT || '/home/claude/verif/captura';
const URL = 'http://127.0.0.1:' + (process.env.PORT || '8899') + '/index.html';

const PROPS = ['color','background-color','font-family','font-size','font-weight',
  'line-height','letter-spacing','text-transform','margin','padding',
  'border-radius','border','display','gap','max-width'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--force-color-profile=srgb','--font-render-hinting=none'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();

  const consoleErrors = [], failedReqs = [], pageErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0,300)); });
  page.on('pageerror', e => pageErrors.push(String(e).slice(0,300)));
  page.on('requestfailed', r => failedReqs.push(r.url()));
  page.on('response', r => { if (r.status() >= 400) failedReqs.push(r.status() + ' ' + r.url()); });

  // Siempre la misma carta, la aprobada: lo que se compara es el dibujo, no los
  // datos del día. La API que la genera se prueba en backend/test/menu.test.js.
  await page.route('**/menu?*', r => r.fulfill({ path: path.join(__dirname, 'carta-aprobada.json'), headers: { 'access-control-allow-origin': '*' } }));

  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2500);

  // Trigger scroll-reveal animations across the whole document, then return to top.
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.75;
    for (let y = 0; y < document.body.scrollHeight + step; y += step) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(2000);

  const pageInfo = await page.evaluate(() => ({
    title: document.title,
    scrollHeight: document.documentElement.scrollHeight,
    bodyHeight: document.body.scrollHeight,
    totalElements: document.querySelectorAll('*').length,
    imgs: document.querySelectorAll('img').length,
    brokenImgs: [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0).length,
  }));

  // a. full page
  await page.screenshot({ path: path.join(OUT, '00-pagina-completa.png'), fullPage: true, animations: 'disabled' });

  // b. per-section
  const sections = await page.evaluate(() => [...document.querySelectorAll('section[id]')].map((el, i) => {
    const h = el.querySelector('h1,h2,h3');
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      orden: String(i + 1).padStart(2, '0'),
      id: el.id,
      clases: el.className || '',
      alto: Math.round(r.height),
      ancho: Math.round(r.width),
      heading: h ? h.textContent.trim().replace(/\s+/g, ' ') : '',
      headingTag: h ? h.tagName.toLowerCase() : '',
      display: cs.display,
      visibility: cs.visibility,
      opacity: cs.opacity,
    };
  }));

  const files = ['00-pagina-completa.png'];
  const shotIssues = [];
  for (const s of sections) {
    const file = `${s.orden}-${s.id}.png`;
    try {
      const loc = page.locator(`section[id="${s.id}"]`);
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await loc.screenshot({ path: path.join(OUT, file), animations: 'disabled', timeout: 20000 });
      files.push(file);
      s.archivo = file;
    } catch (e) {
      s.archivo = '(falló)';
      shotIssues.push(`${s.id}: ${String(e.message).split('\n')[0].slice(0,200)}`);
    }
  }
  await page.evaluate(() => window.scrollTo(0, 0));

  // computed styles per unique class combination
  const estilos = await page.evaluate((PROPS) => {
    const map = new Map();
    for (const el of document.querySelectorAll('*')) {
      const raw = (el.getAttribute('class') || '').trim();
      if (!raw) continue;
      const list = raw.split(/\s+/).filter(Boolean);
      const key = [...new Set(list)].sort().join(' ');
      if (map.has(key)) { map.get(key).__count++; continue; }
      const cs = getComputedStyle(el);
      const o = { __tag: el.tagName.toLowerCase(), __classAttr: raw, __count: 1 };
      for (const p of PROPS) {
        let v = cs.getPropertyValue(p).trim();
        if (!v) {
          if (p === 'margin') v = ['top','right','bottom','left'].map(s => cs.getPropertyValue('margin-' + s)).join(' ');
          else if (p === 'padding') v = ['top','right','bottom','left'].map(s => cs.getPropertyValue('padding-' + s)).join(' ');
          else if (p === 'border-radius') v = ['top-left','top-right','bottom-right','bottom-left'].map(s => cs.getPropertyValue('border-' + s + '-radius')).join(' ');
          else if (p === 'border') v = ['top','right','bottom','left'].map(s =>
            [cs.getPropertyValue('border-' + s + '-width'), cs.getPropertyValue('border-' + s + '-style'), cs.getPropertyValue('border-' + s + '-color')].join(' ')).join(' | ');
        }
        o[p] = v;
      }
      map.set(key, o);
    }
    const out = {};
    for (const [k, v] of [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))) out[k] = v;
    return out;
  }, PROPS);

  fs.writeFileSync(path.join(OUT, 'estilos-computados.json'), JSON.stringify(estilos, null, 2));

  // inventario.md
  let md = '# Inventario visual — Chálu v35 (referencia)\n\n';
  md += `Capturado: ${new Date().toISOString()} · Viewport **390x844** (deviceScaleFactor 2) · Chromium headless\n\n`;
  md += `Fuente: \`/home/claude/chalu-v35-original/\` servido en \`http://127.0.0.1:8899/\`\n\n`;
  md += `- Título del documento: \`${pageInfo.title}\`\n- Alto total de la página: **${pageInfo.scrollHeight} px**\n`;
  md += `- Elementos en el DOM: ${pageInfo.totalElements}\n- \`<img>\`: ${pageInfo.imgs} (rotas por falta de \`assets/\`: ${pageInfo.brokenImgs})\n`;
  md += `- Combinaciones únicas de clases: ${Object.keys(estilos).length}\n\n`;
  md += '## Secciones\n\n';
  md += '| # | id | Clases CSS | Alto (px) | Primer encabezado | Archivo |\n';
  md += '|---|---|---|---|---|---|\n';
  for (const s of sections) {
    const cls = s.clases ? '`' + s.clases + '`' : '—';
    const hd = s.heading ? `\`<${s.headingTag}>\` ${s.heading}` : '—';
    md += `| ${s.orden} | \`${s.id}\` | ${cls} | ${s.alto} | ${hd} | \`${s.archivo}\` |\n`;
  }
  md += `\nTotal: **${sections.length} secciones** \`section[id]\`.\n`;
  fs.writeFileSync(path.join(OUT, 'inventario.md'), md);

  fs.writeFileSync((process.env.OUT || '/home/claude/verif/captura') + '/diagnostico.json', JSON.stringify({
    pageInfo, sections, shotIssues,
    uniqueClassCombos: Object.keys(estilos).length,
    pageErrors, consoleErrors: [...new Set(consoleErrors)].slice(0,30),
    failedReqs: [...new Set(failedReqs)].slice(0,60), failedReqsTotal: new Set(failedReqs).size,
  }, null, 2));

  console.log('secciones=' + sections.length + ' combos=' + Object.keys(estilos).length + ' archivos=' + files.length);
  await browser.close();
})();
