# Plan de trabajo — Chálu

Actualizado el 2026-12-30. Leer junto con `docs/README.md` y
`alcance-contratado-chalu.md` (el contrato).

## Estado

| Parte | Estado |
|---|---|
| Modelo de datos (sucursales, roles, combos, disponibilidad) | **hecho y probado** |
| Backend multitenant + API | **hecho y probado** — 14 pruebas de roles en verde |
| `/menu` público por sucursal | **hecho** |
| Aumento masivo de precios | **hecho** (con simulación) |
| Restablecimiento diario configurable | **hecho** |
| Seed del contenido real de Chálu | **hecho** — `npm run seed` |
| Reconstrucción del menú v35.2 con CSS en capas | **hecho** |
| Dashboard actualizado al modelo nuevo | **hecho** — ver `dashboard/README.md` |
| Menú público conectado a la API | **hecho** |
| Carga de fotos | **hecho** — faltan las claves de Cloudinary, ver `docs/fotos.md` |
| Migraciones (reemplazar `synchronize`) | **pendiente**, antes de producción |

## Cómo levantarlo

```bash
cd backend
cp .env.example .env          # completá DB_* y JWT_SECRET
npm install
SEED_PASSWORD=<una-clave> npx ts-node -r tsconfig-paths/register src/seed/bootstrap.ts
npm run seed                  # la carta real
npm run start:dev
bash test/roles.sh            # tienen que dar 14 OK, 0 fallas
npm test                      # aislamiento entre negocios, ataques y panel
```

El seed crea el negocio, las dos sucursales y cuatro accesos:
`dueña@`, `encargada@`, `tablet.santelmo@`, `tablet.wilde@` (todos `@chalu.local`).

## Arquitectura — lo que hay que respetar

**El negocio sale SIEMPRE del token, nunca del payload.** Si un endpoint
nuevo acepta un `negocioId` que manda el cliente, está mal. Para eso está
`BaseTenantService`: extendelo y el filtro ya viene puesto.

**Los permisos van en guards, no en los controllers.** `@Roles(...)` para
el rol y `SucursalScopeGuard` para atar una tablet a su local. Si ves un
`if (usuario.rol === ...)` adentro de un servicio, es señal de que algo se
escapó del guard.

**Un producto agotado no desaparece.** Viaja en la respuesta con
`disponible: false` y un `motivoNoDisponible`. El front lo marca. Esto es
requisito del cliente, no una decisión de implementación.

**Nunca inventar un precio.** Si no hay valor confirmado, va `null` +
`precioPendiente: true`. Los precios tienen además `precioConfirmado` y
`precioActualizadoEn` porque muchos vienen del site viejo y están sin
verificar.

## Orden de trabajo (las dependencias importan)

### 1. Ordenar la dependencia entre scripts — HECHO (30/12)
Los archivos del menú ya no corren solos: se registran, y `menu/nucleo/arranque.js`
los ejecuta en un orden escrito. Si un paso falta o falla, lo dice la consola.
El `fetch` del paso 3 va ahí, antes del bucle. Se prueba con
`node menu/verificacion/orden.js`.

Se sacó el parche que nunca se aplicaba (sumaba "rúcula" al Super Bowl de
cocina). La carta aprobada no lo muestra: **preguntarle a Lucía si lleva**.

### 2. Cargar el contenido real — HECHO (30/12)
`npm run seed` (después de `bootstrap.ts`) carga 17 categorías, 85 productos
y el combo desde `contenido-chalu.json`. Se puede correr de nuevo: agrega lo
que falta y no pisa lo editado. Todo precio entra sin confirmar.

### 3. Enchufar el menú a la API — HECHO (30/12)
Toda la carta sale de `/menu`. La parte reutilizable está en `menu/nucleo/`;
cómo hacer otra carta, en `docs/otra-carta.md`. Verificado contra el diseño
aprobado: 0 píxeles y 0 diferencias de estilo.

### 4. Estado "no disponible" — HECHO (30/12)
Variante B: donde iba el precio, "se acabó" a mano sobre un trazo de
marcador. Lo que sale ciertos días dice "vuelve el jueves".

### 5. Dashboard — HECHO (30/12)
Rehecho sobre el modelo nuevo: disponibilidad (la pantalla de la tablet),
productos, aumento masivo con simulación obligatoria, combos, categorías,
locales y accesos.

### 6. Carga de fotos — HECHO (30/12), sin fotos cargadas
Cloudinary, plan gratis. Cómo activarlo, en `docs/fotos.md`.

### 7. El arco de tazas de café — HECHO (30/12)
Cada taza va por la clave del producto y no por su posición: anda con
cualquier cantidad de cafés y en cualquier orden.

## Esperando a Lucía (no resolver por ella)

- ¿El Super Bowl de cocina lleva rúcula? La carta no la nombra.
- ¿A qué tamaño corresponden los $4.300 y $4.800 del Espresso? La carta
  muestra los dos con "consultá tamaño".
- Precio de las 6 tortas. La carta dice "Precio pendiente".

## Antes de entregar

- [ ] Reemplazar `synchronize` por migraciones
- [ ] Cambiar las claves del seed
- [ ] Resolver el alojamiento (una base gratuita que se duerme rompe el
      requisito de menos de 2 segundos en 4G)
- [ ] Avisarle a Lucía que los no disponibles se marcan en vez de ocultarse
      (el presupuesto dice "se oculta")
- [ ] Cargar precios y fotos reales cuando Lucía los mande
