# Seguridad

Este sistema va a tener la carta de un local real, con los precios y los
accesos de su gente. La regla de fondo: **asumir que alguien va a probar
romperlo**, aunque sea por curiosidad.

## Hecho y verificado (28/12)

| Qué | Cómo |
|---|---|
| **Aislamiento entre negocios** | el `negocioId` sale del token, nunca del payload. `BaseTenantService` pone el filtro una sola vez y las subclases no lo pueden saltear |
| **Aislamiento entre sucursales** | `SucursalScopeGuard`: un acceso de tablet solo opera sobre su propia sucursal, aunque mande el id de la otra |
| **Permisos por rol** | `RolesGuard` + `@Roles(...)`. 14 pruebas en `backend/test/roles.sh`, todas en verde |
| **Fuerza bruta en el login** | 5 intentos por minuto por IP; el sexto da 429. Verificado |
| **Cabeceras de seguridad** | `helmet`. Verificadas en la respuesta: HSTS, nosniff, X-Frame-Options, y sin `X-Powered-By` |
| **CORS** | antes era `enableCors()` pelado, o sea cualquier origen contra la API autenticada. Ahora es una lista explícita por `.env`; vacía, en producción no permite nada |
| **Validación de entrada** | `ValidationPipe` con `whitelist` y `forbidNonWhitelisted`: un campo de más es rechazado, no ignorado |
| **Contraseñas** | bcrypt con 10 rondas. El login da el mismo error para email inexistente y clave mala, así que no se puede enumerar usuarios |
| **Secretos** | `.env` nunca se commiteó. Verificado contra el índice de git |

## Pendiente — para el loop en la máquina

1. **Dependencias.** Backend: 4 avisos moderados (30/12), de `glob` y
   `minimatch` adentro de TypeORM y del CLI de Nest; buscan archivos por
   nombre y acá no les llega nada de afuera. Se van con TypeORM 1.x, junto con
   las migraciones. Panel: 0, tras pasar de Angular 18 (sin parches) a 22.
2. **Carga de fotos: hecha y atacada** (`backend/test/fotos.test.js`): otro
   negocio, la tablet, archivos disfrazados, HTML y SVG, peso, carpeta
   elegida desde afuera, claves filtradas. Falta activar *Strict
   transformations* en Cloudinary (`docs/fotos.md`).
3. **Rotar las claves del seed** antes de entregar. Las de desarrollo
   están en texto plano en el comando.
4. **Postgres**: usuario con permisos mínimos (no `postgres`), no
   expuesto a internet, y backup andando antes de cargar datos reales.
5. **Migraciones**: sacar `synchronize: true` antes de que haya datos
   reales. Un cambio de esquema puede llevarse algo que no se recupera.

6. **Al desplegar:** `PROXIES_DE_CONFIANZA` según el alojamiento (con 0 detrás
   de un proxy, todos comparten el límite de intentos), `ORIGENES_PERMITIDOS`
   con el dominio del panel, `JWT_SECRET` nuevo, y la dirección de la API en la
   política de seguridad de `menu/index.html` y `dashboard/src/index.html`.
   Verificar que el alojamiento aplique `dashboard/public/_headers`.

7. **Límites conocidos.** El freno por cuenta vive en memoria: se reinicia con
   la API y no se comparte entre varios procesos. Además, alguien que conozca
   el email de Lucía puede dejarla 15 minutos sin poder entrar (no corta la
   sesión que ya tenga abierta).

## La prueba del segundo negocio (30/12)

Se sembraron dos negocios y se atacó al primero con el usuario del
segundo. **El aislamiento tenía agujeros.** Todos cerrados y con prueba:

| Qué se podía hacer | Arreglo |
|---|---|
| Listar todos los negocios y editar los datos de otro (hasta una tablet) | `/negocios` acotado al token y con `@Roles` |
| Crear una tablet atada a la sucursal de otro negocio, y desde ahí operar su disponibilidad | la sucursal se verifica contra el negocio |
| Marcar un producto ajeno en la sucursal propia y así leerle el nombre | el producto se verifica contra el negocio |
| Armar un combo con un producto ajeno (el combo además perdía sus productos en silencio) | ídem, y ahora los guarda |
| Bloquearle a otro cliente un slug como `cafe`: eran únicos en toda la base | únicos por negocio |
| Leer el hash de las contraseñas en `/usuarios` | nunca sale de la API |
| Seguir entrando 12 h con un acceso desactivado | rol y estado se leen de la base en cada request |
| Provocar un 500 con ids, textos o parámetros rotos | 4xx sin detalles internos |

## Segunda ronda, como alguien de afuera (30/12)

| Qué se podía hacer | Arreglo |
|---|---|
| Probar contraseñas sin fin repartiendo los intentos entre muchas IP | tope por cuenta: 20 fallos en 15 minutos |
| Seguir adentro con la sesión vieja después de cambiar la contraseña | cambiarla cierra todo lo abierto |
| Con el secreto filtrado: usar tokens sin vencimiento o sin usuario (sin id, la búsqueda traía al primero de la tabla) | se exige id, emisión, vencimiento y HS256 |
| Olvidarse `NODE_ENV` y quedar con CORS abierto y la base modificándose sola | si no dice "development", es producción |
| Correr la carga inicial en producción con la clave de ejemplo | sin `SEED_PASSWORD` no arranca |
| Saturar la API | tope por IP y ruta, alto a propósito: un local entero comparte IP |
| Dejar respuestas privadas en cachés intermedias | `no-store` |
| Dejar un precio en $ 0 bajando con redondeo, o un producto sin categoría (error 500) | corregidos |
| Colar HTML por el nombre de un producto (la carta lo insertaba como código al conectarla) | todo entra como texto, y la página no ejecuta nada ajeno |

Se probó y ya resistía: firmas falsas, rol o negocio cambiados en el token,
`__proto__`, ids ajenos al crear, parámetros repetidos, IP inventada en una
cabecera y toques simultáneos.

## Cómo se prueba

```bash
cd backend
npm test             # aislamiento, ataques y carta. Levanta su propia API y limpia lo que siembra
bash test/roles.sh   # roles, contra la API en :3000
cd ../dashboard && npm run e2e            # el panel, con inyección
cd ../menu/verificacion && npm test       # la carta, con inyección
```

Todo endpoint nuevo entra en `test/aislamiento.test.js` antes de escribirse:
un usuario del segundo negocio pidiéndolo con ids del primero.
