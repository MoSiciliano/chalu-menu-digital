/**
 * Levanta la API compilada en un puerto propio y siembra DOS negocios
 * descartables. Al terminar los borra: no toca los datos que ya estén.
 */
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const net = require('node:net');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Client } = require('pg');

const CLAVE = 'clave-de-prueba-123';

const puertoLibre = () => new Promise((ok) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => ok(port));
  });
});

const conectar = async () => {
  const db = new Client({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  });
  await db.connect();
  return db;
};

/** De a una: `synchronize` ajusta tablas al arrancar y dos a la vez se pisan. */
async function levantarApi(env = {}) {
  const candado = await conectar();
  await candado.query('select pg_advisory_lock(10482)');
  try { return await arrancar(env); } finally { await candado.end(); }
}

async function arrancar(env) {
  const puerto = await puertoLibre();
  const proceso = spawn(process.execPath, ['dist/main'], {
    cwd: path.join(__dirname, '../..'),
    // Nunca contra el Cloudinary de verdad, aunque el .env tenga las claves.
    env: { ...process.env, CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '', PORT: String(puerto), ...env },
  });
  let salida = '';
  proceso.stdout.on('data', (d) => { salida += d; });
  proceso.stderr.on('data', (d) => { salida += d; });
  const base = `http://127.0.0.1:${puerto}`;
  for (let i = 0; i < 150; i++) {
    if (proceso.exitCode !== null) throw new Error(`La API no arrancó:\n${salida}`);
    try { await fetch(`${base}/menu?negocio=__no_existe__`); return { base, proceso, salida: () => salida }; } catch { /* todavía no */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  proceso.kill();
  throw new Error(`La API no respondió:\n${salida}`);
}

async function sembrarNegocio(db, marca, hash) {
  const id = () => randomUUID();
  const n = {
    marca, id: id(), slug: `${marca}-${id().slice(0, 8)}`,
    sucursal: id(), sucursal2: id(), categoria: id(), producto: id(), producto2: id(), combo: id(), item: id(),
  };
  const slug = (s) => `${s}-${n.slug}`;
  await db.query('insert into negocios (id, nombre, slug, "resetDiarioActivo") values ($1,$2,$3,false)', [n.id, `Negocio ${marca}`, n.slug]);
  await db.query('insert into sucursal (id, nombre, slug, "negocioId") values ($1,$2,$3,$4),($5,$6,$7,$4)',
    [n.sucursal, `Centro ${marca}`, slug('centro'), n.id, n.sucursal2, `Norte ${marca}`, slug('norte')]);
  await db.query('insert into categorias (id, nombre, slug, "negocioId") values ($1,$2,$3,$4)', [n.categoria, `Café ${marca}`, slug('cafe'), n.id]);
  await db.query('insert into productos (id, nombre, precio, "categoriaId") values ($1,$2,1000,$3),($4,$5,2000,$3)',
    [n.producto, `SECRETO-${marca}`, n.categoria, n.producto2, `Otro ${marca}`]);
  await db.query('insert into combo (id, nombre, slug, precio, "negocioId") values ($1,$2,$3,5000,$4)', [n.combo, `Combo ${marca}`, slug('combo'), n.id]);
  await db.query('insert into combo_item (id, "comboId", "productoId") values ($1,$2,$3)', [n.item, n.combo, n.producto]);
  await db.query('insert into disponibilidad_sucursal ("productoId","sucursalId",agotado) values ($1,$2,true)', [n.producto, n.sucursal]);

  n.usuarios = {};
  for (const rol of ['duena', 'encargada', 'tablet']) {
    const u = { id: id(), email: `${rol}@${n.slug}.test`, rol, negocioId: n.id, sucursalId: rol === 'tablet' ? n.sucursal : null };
    await db.query('insert into usuario (id, email, "passwordHash", rol, "negocioId", "sucursalId") values ($1,$2,$3,$4,$5,$6)',
      [u.id, u.email, hash, rol, n.id, u.sucursalId]);
    u.token = jwt.sign({ ...u }, process.env.JWT_SECRET, { expiresIn: '1h' });
    n.usuarios[rol] = u;
  }
  return n;
}

/** Todo lo que hay en la base de un negocio, para comparar antes y después. */
async function foto(db, n) {
  const q = async (sql) => (await db.query(sql, [n.id])).rows;
  return {
    negocio: await q('select * from negocios where id=$1'),
    sucursales: await q('select * from sucursal where "negocioId"=$1 order by id'),
    categorias: await q('select * from categorias where "negocioId"=$1 order by id'),
    productos: await q('select p.* from productos p join categorias c on c.id=p."categoriaId" where c."negocioId"=$1 order by p.id'),
    combos: await q('select * from combo where "negocioId"=$1 order by id'),
    items: await q('select i.* from combo_item i join combo c on c.id=i."comboId" where c."negocioId"=$1 order by i.id'),
    usuarios: await q('select * from usuario where "negocioId"=$1 order by id'),
    disponibilidad: await q(`select d.* from disponibilidad_sucursal d
      join sucursal s on s.id=d."sucursalId" join productos p on p.id=d."productoId" join categorias c on c.id=p."categoriaId"
      where s."negocioId"=$1 or c."negocioId"=$1 order by d.id`),
  };
}

async function prepararEntorno(env) {
  if (process.env.NODE_ENV === 'production') throw new Error('Estas pruebas no se corren contra producción.');
  const api = await levantarApi(env);
  const db = await conectar();
  const hash = await bcrypt.hash(CLAVE, 4);
  const a = await sembrarNegocio(db, 'primero', hash);
  const b = await sembrarNegocio(db, 'segundo', hash);

  const pedir = async (metodo, ruta, { token, body, headers = {} } = {}) => {
    const r = await fetch(api.base + ruta, {
      method: metodo,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const texto = await r.text();
    let json = null;
    try { json = JSON.parse(texto); } catch { /* sin cuerpo */ }
    return { status: r.status, texto, json, headers: r.headers };
  };

  const cerrar = async () => {
    await db.query('delete from negocios where id = any($1)', [[a.id, b.id]]);
    await db.end();
    api.proceso.kill();
  };
  return { api, db, a, b, pedir, foto: (n) => foto(db, n), cerrar };
}

module.exports = { prepararEntorno, levantarApi, CLAVE };
