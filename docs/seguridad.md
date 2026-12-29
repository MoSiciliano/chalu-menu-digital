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

1. **18 vulnerabilidades en dependencias (1 crítica, 7 altas).** Son
   transitivas de NestJS y arreglarlas pide subir versiones mayores.
   Hacerlo con `test/roles.sh` corriendo después de cada paso, nunca a
   ciegas: `npm audit fix --force` y verificar.
   **Ojo:** `npm audit fix --omit=dev` poda las dependencias de
   desarrollo y deja el proyecto sin arrancar. Si pasa, `npm install`.
2. **Probar el aislamiento entre negocios de verdad.** Hoy hay un solo
   negocio en la base, así que esa separación está escrita pero no
   probada. Sembrar un segundo negocio y verificar que su usuario no
   pueda leer ni escribir nada del primero. **Esta es la prueba más
   importante de todas**: si falla, se filtran datos entre clientes.
3. **Carga de fotos** (cuando se construya): validar tipo real de
   archivo y no la extensión, tamaño máximo, nombre saneado contra
   path traversal, y nunca servir lo subido desde el mismo origen que
   el panel.
4. **Rotar las claves del seed** antes de entregar. Las de desarrollo
   están en texto plano en el comando.
5. **Postgres**: usuario con permisos mínimos (no `postgres`), no
   expuesto a internet, y backup andando antes de cargar datos reales.
6. **Migraciones**: sacar `synchronize: true` antes de que haya datos
   reales. Un cambio de esquema puede llevarse algo que no se recupera.

## Cómo se prueba

`backend/test/roles.sh` es la base. Lo que conviene sumarle, pensado
como ataque y no como test feliz:

- un usuario del negocio A pidiendo recursos del negocio B, por id directo
- una tablet mandando el `sucursalId` de la otra sucursal (ya cubierto)
- una tablet llamando a `/productos/aumento-masivo` (ya cubierto)
- un token vencido, un token firmado con otra clave, un token con el
  `rol` editado a mano
- payloads con campos de más, tipos equivocados, strings larguísimos
- intentos de inyección en todos los campos de texto que terminan en
  una consulta
- el endpoint público `/menu`: que no devuelva nada que no sea del
  menú (ni usuarios, ni ids internos que no hagan falta)
