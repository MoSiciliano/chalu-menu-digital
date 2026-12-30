import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import 'reflect-metadata';
import { AppModule } from './app.module';
import { ErroresDeBaseFilter } from './common/filtros/errores-de-base.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Cabeceras de seguridad por defecto.
  app.use(helmet({
    // El menú se sirve aparte; acá solo viaja JSON, así que la CSP de
    // helmet no aplica y molesta en desarrollo.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));

  /*
   * CORS: antes esto era un `enableCors()` pelado, o sea cualquier origen
   * podía pegarle a la API autenticada. El menú público SÍ tiene que ser
   * abierto (lo abre cualquier celular desde el QR), pero el dashboard no.
   *
   * ORIGENES_PERMITIDOS es una lista separada por comas en el .env.
   * Si está vacía, en desarrollo se permite todo y en producción nada:
   * que falle ruidoso es mejor que quedar abierto sin que nadie se entere.
   */
  const enProduccion = config.get<string>('NODE_ENV') === 'production';
  const permitidos = (config.get<string>('ORIGENES_PERMITIDOS') ?? '')
    .split(',').map((o) => o.trim()).filter(Boolean);

  app.enableCors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);           // curl, apps nativas, same-origin
      if (permitidos.length === 0) return cb(null, !enProduccion);
      return cb(null, permitidos.includes(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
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
  if (!enProduccion && permitidos.length === 0) {
    // eslint-disable-next-line no-console
    console.warn('CORS abierto porque no hay ORIGENES_PERMITIDOS. En producción hay que cargarlos.');
  }
}
bootstrap();
