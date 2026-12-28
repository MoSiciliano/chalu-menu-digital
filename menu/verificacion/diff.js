// Compara capturas PNG + estilos computados contra el baseline.
// Uso: node diff.js <dirA-baseline> <dirB-candidato> [--json salida.json]
const fs = require('fs');
const path = require('path');
const { PNG } = require('/home/claude/difftools/node_modules/pngjs');
const pixelmatch = require('/home/claude/difftools/node_modules/pixelmatch').default
  || require('/home/claude/difftools/node_modules/pixelmatch');

const A = process.argv[2], B = process.argv[3];
const jsonIdx = process.argv.indexOf('--json');
const outJson = jsonIdx > -1 ? process.argv[jsonIdx + 1] : null;
const diffDir = path.join(B, '_diff');
fs.mkdirSync(diffDir, { recursive: true });

const pngs = fs.readdirSync(A).filter(f => f.endsWith('.png')).sort();
const filas = [];
let totalDif = 0;

for (const f of pngs) {
  const pa = path.join(A, f), pb = path.join(B, f);
  if (!fs.existsSync(pb)) { filas.push({ archivo: f, estado: 'FALTA', dif: null }); continue; }
  const ia = PNG.sync.read(fs.readFileSync(pa));
  const ib = PNG.sync.read(fs.readFileSync(pb));
  if (ia.width !== ib.width || ia.height !== ib.height) {
    filas.push({ archivo: f, estado: 'DIMENSION', dif: null,
      a: `${ia.width}x${ia.height}`, b: `${ib.width}x${ib.height}` });
    totalDif += 1; continue;
  }
  const out = new PNG({ width: ia.width, height: ia.height });
  const dif = pixelmatch(ia.data, ib.data, out.data, ia.width, ia.height, { threshold: 0 });
  if (dif > 0) fs.writeFileSync(path.join(diffDir, 'diff-' + f), PNG.sync.write(out));
  totalDif += dif;
  filas.push({ archivo: f, estado: dif === 0 ? 'OK' : 'DIFIERE', dif,
    px: ia.width * ia.height, pct: +(100 * dif / (ia.width * ia.height)).toFixed(4) });
}

// estilos computados
// Clases que el JS prende/apaga con IntersectionObserver + setTimeout(430ms):
// aparecen o no segun el timing de la captura, en el original igual que en el refactor.
// Se normalizan fuera de la firma para que la comparacion sea determinista.
const RUNTIME = new Set(['host-away', 'gastro-enter']);
const norm = obj => {
  const o = {};
  for (const [k, v] of Object.entries(obj)) {
    const nk = k.split(' ').filter(c => !RUNTIME.has(c)).join(' ');
    const nv = Object.assign({}, v);
    nv.__classAttr = String(nv.__classAttr || '').split(/\s+/).filter(c => c && !RUNTIME.has(c)).join(' ');
    if (!o[nk]) o[nk] = nv;
  }
  return o;
};
const ea = norm(JSON.parse(fs.readFileSync(path.join(A, 'estilos-computados.json'), 'utf8')));
const eb = norm(JSON.parse(fs.readFileSync(path.join(B, 'estilos-computados.json'), 'utf8')));
const clavesA = Object.keys(ea), clavesB = Object.keys(eb);
const soloA = clavesA.filter(k => !(k in eb));
const soloB = clavesB.filter(k => !(k in ea));
const difProps = [];
for (const k of clavesA) {
  if (!(k in eb)) continue;
  for (const p of Object.keys(ea[k])) {
    if (p === '__count') continue;
    if (String(ea[k][p]) !== String(eb[k][p])) {
      difProps.push({ firma: k, prop: p, baseline: ea[k][p], candidato: eb[k][p] });
    }
  }
}

const res = {
  secciones: filas, totalPixelesDistintos: totalDif,
  estilos: { firmasBaseline: clavesA.length, firmasCandidato: clavesB.length,
    soloEnBaseline: soloA, soloEnCandidato: soloB,
    diferenciasDePropiedad: difProps.length, detalle: difProps.slice(0, 200) },
};
if (outJson) fs.writeFileSync(outJson, JSON.stringify(res, null, 2));

console.log('archivo'.padEnd(26) + 'estado'.padEnd(11) + 'px distintos');
for (const r of filas) console.log(String(r.archivo).padEnd(26) + String(r.estado).padEnd(11) +
  (r.dif === null ? (r.a ? r.a + ' vs ' + r.b : '-') : r.dif + (r.dif ? ` (${r.pct}%)` : '')));
console.log('\nTOTAL px distintos: ' + totalDif);
console.log('Firmas de estilo: baseline=' + clavesA.length + ' candidato=' + clavesB.length +
  ' soloBaseline=' + soloA.length + ' soloCandidato=' + soloB.length);
console.log('Diferencias de propiedad computada: ' + difProps.length);
if (soloA.length) console.log('  faltan: ' + soloA.slice(0,10).join(' | '));
if (soloB.length) console.log('  sobran: ' + soloB.slice(0,10).join(' | '));
for (const d of difProps.slice(0, 25)) console.log(`  [${d.firma}] ${d.prop}: "${d.baseline}" -> "${d.candidato}"`);
process.exit(totalDif === 0 && difProps.length === 0 && !soloA.length && !soloB.length ? 0 : 1);
