import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { CloudinaryService } from './cloudinary.service';

/** `npm run probar-fotos`: ¿andan las claves? Sube un punto, lo pide como la carta y lo borra. */
const PUNTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

async function main() {
  const nube = new CloudinaryService(new ConfigService());
  const id = `prueba/${randomUUID()}`;
  await nube.subir(PUNTO, 'prueba', id);
  console.log('OK  subir');
  try {
    const r = await fetch(nube.direcciones(id)!.url);
    if (!r.ok) throw new Error(`Cloudinary no la entregó: ${r.status} ${r.headers.get('x-cld-error') ?? ''}`);
    console.log(`OK  verla (${r.headers.get('content-type')})`);
  } finally {
    await nube.borrar([id]);
  }
  console.log('Listo. Si arriba no dice "quedó sin borrar", también se borró.');
}

main().catch((e) => {
  console.error('FALLA', e.message);
  process.exit(1);
});
