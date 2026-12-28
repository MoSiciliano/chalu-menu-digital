# Chálu — menú digital

Monorepo con el menú digital de Chálu Pastelería y Café (San Telmo / Wilde).
Pensado para, el día de mañana, reusarse con otros clientes de menú digital
(ver `backend/src/negocios`).

Tres partes independientes:

```
backend/    NestJS + PostgreSQL. CRUDs de categorías/productos + API pública del menú.
dashboard/  Angular. Panel para cargar/editar la carta (login solo para vos).
menu/       Sitio estático mobile-first que ve el cliente al escanear el QR.
```

## Cómo correr todo en local

### 1. Base de datos

Necesitás PostgreSQL corriendo localmente (o en Docker). Creá una base `chalu`.

### 2. Backend

```bash
cd backend
cp .env.example .env     # completá DB_PASSWORD, JWT_SECRET, ADMIN_EMAIL
# generar el hash de tu contraseña de admin:
node -e "console.log(require('bcrypt').hashSync('TU_PASSWORD', 10))"
# pegar ese hash en ADMIN_PASSWORD_HASH dentro de .env

npm install
npm run seed       # carga el contenido real de Chálu (ver src/seed/seed.ts)
npm run start:dev  # http://localhost:3000
```

Rutas principales:
- `GET /menu` — pública, sin login. La consume `menu/`.
- `POST /auth/login` — devuelve un JWT.
- `/categorias`, `/productos`, `/negocios` — CRUD protegido (dashboard).

### 3. Dashboard

```bash
cd dashboard
npm install
npm start   # http://localhost:4200
```

Ajustá `src/environments/environment.ts` si el backend no corre en
`localhost:3000`.

### 4. Menú público

Es HTML/CSS/JS sin build — abrilo con cualquier servidor estático:

```bash
cd menu
python3 -m http.server 8080   # o `npx serve`
```

Si el backend no corre en `localhost:3000`, seteá `window.CHALU_API_BASE`
en `menu/index.html` antes de cargar `script.js`.

## Qué falta (a propósito, es un esqueleto)

- **Fotos reales**: todo producto sin foto muestra un placeholder de marca
  (nunca un ícono roto). En el dashboard, el campo "Foto URL" + el tilde
  "¿Foto?" activan la foto real cuando la tengas.
- **Precios pendientes** (Sin café, Té, la mayoría de los cafés S/M/L, la
  mayoría de "De temporada", Tortas): ver `docs/contexto-chalu.md` §9.
  Están marcados como "Precio pendiente" a propósito, no inventados.
- **Subida de imágenes** desde el dashboard (hoy es un campo de URL —
  falta decidir dónde se alojan las fotos: S3, Cloudinary, o el mismo
  backend sirviendo estáticos).
- **Estilo/coreografía visual completa** (la del Site de ChatGPT): este
  esqueleto lleva el brand kit pero no el movimiento por scroll completo
  a propósito, para no trabar el avance de fondo. Ver sección de diseño
  más abajo.
- **Deploy**: backend necesita un host con Postgres (Railway, Render,
  Fly.io...); dashboard y menu son estáticos (Vercel, Netlify, Cloudflare
  Pages).
- **Migraciones**: `synchronize: true` es cómodo en desarrollo pero hay
  que pasar a migraciones de TypeORM antes de tener datos reales en
  producción que no se puedan perder en un ajuste de esquema.

## Contexto completo del proyecto

El historial de decisiones (brand kit, arquitectura de la info, feedback
de Morena sobre el Site de ChatGPT, etc.) vive en el Project de Claude
("chalu"). Desde el 28/12 se exporta a `docs/` para que el loop de
build lo tenga al lado del código — ver `docs/README.md` para la regla de
fuente de verdad.
