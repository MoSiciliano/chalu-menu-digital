import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import 'reflect-metadata';
import { AppModule } from './app.module';
import { esDesarrollo } from './config/validar-entorno';
import { ErroresDeBaseFilter } from './common/filtros/errores-de-base.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // De cuántos proxies propios fiarse para saber la IP real. 0 = la API está
  // expuesta directo. Si se pone de más, cualquiera se inventa la IP.
  app.set('trust proxy', Number(config.get('PROXIES_DE_CONFIANZA')) || 0);

  app.use(helmet({
    // Acá solo viaja JSON: la CSP de las páginas va en cada página.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));

  // Nada de lo privado se guarda por el camino. /menu pone la suya.
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  /*
   * CORS. La carta es pública: la lee cualquier sitio, sin credenciales. Es
   * lo que deja que otra carta, en otro dominio, use esta misma API.
   *
   * Todo lo demás es del panel: solo los orígenes de ORIGENES_PERMITIDOS. Si
   * la lista está vacía, en desarrollo entra cualquiera y afuera, nadie.
   */
  const desarrollo = esDesarrollo(config.get('NODE_ENV'));
  const permitidos = (config.get<string>('ORIGENES_PERMITIDOS') ?? '')
    .split(',').map((o) => o.trim()).filter(Boolean);

  app.enableCors((req: Request, cb: (error: Error | null, opciones: CorsOptions) => void) => {
    if (req.path === '/menu') return cb(null, { origin: '*', methods: ['GET'] });
    const abierto = desarrollo && permitidos.length === 0;
    cb(null, { origin: abierto || permitidos, methods: ['GET', 'POST', 'PATCH', 'DELETE'] });
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,              // descarta campos que no estén en el DTO
      transform: true,
      forbidNonWhitelisted: true,   // y si mandan de más, rechaza
    }),
  );

  app.useGlobalFilters(new ErroresDeBaseFilter(app.get(HttpAdapterHost).httpAdapter));

  const port = config.get<number>('PORT', 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`Backend de Chálu en http://localhost:${port}`);
  if (desarrollo && permitidos.length === 0) {
    // eslint-disable-next-line no-console
    console.warn('CORS abierto porque no hay ORIGENES_PERMITIDOS. En producción hay que cargarlos.');
  }
}
bootstrap();
