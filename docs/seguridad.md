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

1. **Dependencias del backend: de 30 avisos a 4 moderados** (30/12), subiendo
   NestJS a la 11 y bcrypt a la 6. Los que quedan son de `glob` adentro de
   TypeORM, que se usa para buscar archivos de entidades: acá se pasan como
   lista, así que no hay entrada de afuera que llegue. Se van con TypeORM 1.x,
   que conviene subir junto con las migraciones. El panel (Angular 18) no se
   revisó todavía.
2. **Carga de fotos** (cuando se construya): validar tipo real de
   archivo y no la extensión, tamaño máximo, nombre saneado contra
   path traversal, y nunca servir lo subido desde el mismo origen que
   el panel.
3. **Rotar las claves del seed** antes de entregar. Las de desarrollo
   están en texto plano en el comando.
4. **Postgres**: usuario con permisos mínimos (no `postgres`), no
   expuesto a internet, y backup andando antes de cargar datos reales.
5. **Migraciones**: sacar `synchronize: true` antes de que haya datos
   reales. Un cambio de esquema puede llevarse algo que no se recupera.

6. **Proxy en producción**: el límite de intentos del login cuenta por IP.
   Detrás de un proxy (Render, Railway, nginx) todas las visitas comparten
   IP y el sexto intento de cualquiera bloquea a todos. Al desplegar hay
   que configurar `trust proxy` según el alojamiento que se elija.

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

## Cómo se prueba

```bash
cd backend
npm test             # aislamiento y ataques. Levanta su propia API y limpia lo que siembra
bash test/roles.sh   # roles, contra la API en :3000
```

Todo endpoint nuevo entra en `test/aislamiento.test.js` antes de escribirse:
un usuario del segundo negocio pidiéndolo con ids del primero.
