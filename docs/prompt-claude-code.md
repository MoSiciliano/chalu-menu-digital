# Para pegar en Claude Code

Copiar tal cual en una terminal, en la carpeta donde quieras el proyecto.

---

```
Cloná https://github.com/MoSiciliano/chalu-menu-digital y leé, en este orden:
docs/README.md, docs/plan-de-trabajo.md, docs/seguridad.md y docs/sistema-visual.md.

Es la carta digital de Chálu Pastelería: dos sucursales (San Telmo y Wilde),
UN SOLO catálogo compartido —mismos productos y precios en los dos locales—
y lo único que cambia por local es qué se agotó hoy. Cada local tiene su QR.
Backend NestJS + PostgreSQL, dashboard Angular, menú público en HTML/CSS/JS.

Antes de tocar nada, dejá el proyecto andando y verificá:

  cd backend && npm install
  cp .env.example .env     (completá DB_* y JWT_SECRET)
  SEED_PASSWORD=<una-clave> npx ts-node -r tsconfig-paths/register src/seed/bootstrap.ts
  npm run start:dev
  bash test/roles.sh       → tienen que dar 14 OK, 0 fallas

Si esas 14 no dan verde, frená y decime qué falló antes de seguir.

Después seguí docs/plan-de-trabajo.md, que está ordenado por dependencias.
Empezá por el paso 1: ordenar la dependencia entre chalu-editorial.js y
carta.js. Hay un bug silencioso ya activo ahí y se multiplica en cuanto
metamos fetch.

## Cuatro reglas que no se negocian

1. El negocio sale del token, nunca del payload. Para endpoints nuevos,
   extendé BaseTenantService.
2. Los permisos van en guards, no en ifs adentro de los servicios.
3. Un producto agotado no desaparece de la carta: se marca.
4. Nunca inventes un precio. Si no hay valor confirmado va null +
   precioPendiente: true.

## El menú ya está aprobado por la clienta

menu/ es la reconstrucción del site v35.2 que ella aprobó. El criterio no
es "parecido": es idéntico. Después de CADA cambio en el menú corré
menu/verificacion/ y compará contra el baseline. Tiene que dar 0 píxeles
distintos y 0 diferencias de estilo computado. Si da distinto de cero,
algo se movió y hay que revertirlo, no justificarlo.

## Seguridad — tratá esto como un sistema que alguien va a querer romper

Leé docs/seguridad.md: ahí está lo hecho y lo que falta. Sobre cada cosa
que construyas:

- Pensá primero cómo la atacarías, y escribí esa prueba antes que el
  código feliz. No me alcanza con que funcione bien cuando se usa bien.
- La prueba más importante que todavía falta: sembrar un SEGUNDO negocio
  y verificar que su usuario no pueda leer ni escribir nada del primero,
  ni siquiera pidiendo por id directo. Si eso falla, se filtran datos
  entre clientes. Hacela antes que cualquier feature nueva.
- Probá también: token vencido, token firmado con otra clave, token con
  el rol editado a mano, payloads con campos de más, tipos equivocados,
  strings larguísimos, e intentos de inyección en todo campo de texto
  que termine en una consulta.
- El endpoint público /menu no lleva login: revisá que no devuelva nada
  que no sea el menú.
- Las 18 vulnerabilidades de dependencias (1 crítica) piden subir
  versiones mayores de NestJS: hacelo con test/roles.sh corriendo
  después de cada paso, nunca a ciegas. Ojo que `npm audit fix
  --omit=dev` poda las dependencias de desarrollo y deja el proyecto sin
  arrancar; si pasa, `npm install`.
- Nada de secretos en el repo. Si ves uno commiteado, frená y avisame.

Mobile-first a 390px. Primera pantalla en menos de 2 segundos en 4G.
Escribime en español rioplatense, directo, sin relleno.
```

---

## Lo que conviene tener a mano

En `Documentos/Morena/chalu`:

- `v35-original/` — el site aprobado completo, con las 3 tipografías
- `referencia-visual/` — las 16 capturas que son el baseline del diff
- `analisis/` — los informes de datos, CSS y extracción de contenido
