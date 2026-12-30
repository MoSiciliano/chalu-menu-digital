/** Un Cloudinary de mentira: guarda lo que sube, y rechaza firmas malas como el de verdad. */
const http = require('node:http');
const crypto = require('node:crypto');

async function cloudinaryFalso() {
  const env = { CLOUDINARY_CLOUD_NAME: 'nube-prueba', CLOUDINARY_API_KEY: '111222333', CLOUDINARY_API_SECRET: 'secreto-de-cloudinary' };
  const falso = { fotos: new Map(), pedidos: [], roto: false, demora: 0 };
  const servidor = http.createServer(async (q, r) => {
    const partes = [];
    for await (const p of q) partes.push(p);
    const datos = Object.fromEntries(await new Response(Buffer.concat(partes), { headers: { 'content-type': q.headers['content-type'] } }).formData());
    falso.pedidos.push({ ruta: q.url, datos });
    const responder = (estado, cuerpo) => { r.writeHead(estado, { 'content-type': 'application/json' }); r.end(JSON.stringify(cuerpo)); };
    if (falso.roto) return responder(500, { error: { message: `detalle interno ${env.CLOUDINARY_API_KEY}` } });
    const { file, api_key, signature, ...firmados } = datos;
    const texto = Object.keys(firmados).sort().map((k) => `${k}=${firmados[k]}`).join('&');
    const buena = crypto.createHash('sha1').update(texto + env.CLOUDINARY_API_SECRET).digest('hex');
    if (signature !== buena || api_key !== env.CLOUDINARY_API_KEY) return responder(401, { error: { message: 'Invalid Signature' } });
    if (q.url === '/v1_1/nube-prueba/image/upload') {
      falso.fotos.set(datos.public_id, Buffer.from(await file.arrayBuffer()));
      return responder(200, { public_id: datos.public_id });
    }
    if (q.url === '/v1_1/nube-prueba/image/destroy') return responder(200, { result: falso.fotos.delete(datos.public_id) ? 'ok' : 'not found' });
    responder(404, {});
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  falso.env = { ...env, CLOUDINARY_API: `http://127.0.0.1:${servidor.address().port}` };
  falso.cerrar = () => servidor.close();
  return falso;
}

/** Un PNG válido de 1×1. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
module.exports = { cloudinaryFalso, PNG };
