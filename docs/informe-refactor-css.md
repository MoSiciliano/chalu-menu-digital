# Informe de refactor CSS — Chálu v35.2

Refactor puro: **13 hojas → 17 archivos en capas, sin mover un pixel.**
Verificado con regresión visual contra `/home/claude/referencia-v35/`.

| | Antes | Después | Δ |
|---|---:|---:|---:|
| Hojas | 13 | 17 (1 token + 1 base + 14 patrones + 1 marca) | — |
| **Reglas** | **1.111** | **409** | **−63 %** |
| Selectores | 1.197 | 450 | −62 % |
| Declaraciones | 3.071 | 1.420 | −54 % |
| CSS sin comentarios | 81,8 KB | 48,7 KB | **−40 %** |

> La reducción de reglas (63 %) es mayor que la de bytes (40 %) porque lo que se
> borró eran reglas chicas de la coreografía vieja, y lo que quedó son las reglas
> largas de composición. El informe previo estimaba 46 %: la diferencia sale de
> colapsar además los 164 selectores pisados entre hojas y los 52 repetidos
> dentro de la misma hoja.

---

## 1. Verificación

### 1.1 Píxel a píxel — las 16 secciones + página completa

Capturadas con **el mismo `/home/claude/scripts/capturar.js`** (copia en
`/home/claude/verif/capturar.js`; las únicas 3 líneas distintas son la carpeta de
salida y el puerto). Comparación con `pixelmatch` a `threshold: 0`.

| Captura | Píxeles distintos |
|---|---:|
| `00-pagina-completa.png` (390 × 16.280, a 2x) | **0** |
| `01-inicio` · `02-cafe` · `03-especiales` · `04-sin-cafe` | **0 · 0 · 0 · 0** |
| `05-te` · `06-season-host` · `07-desayunos` · `08-brunch` | **0 · 0 · 0 · 0** |
| `09-comida` · `10-pasteleria` · `11-dulce-de-cocina` | **0 · 0 · 0** |
| `12-salado` · `13-salado-de-mostrador` · `14-pan` | **0 · 0 · 0** |
| `15-almuerzos` · `16-de-cocina` | **0 · 0** |
| **TOTAL** | **0** |

### 1.2 Estilos computados — las 121 firmas

`estilos-computados.json` regenerado y comparado propiedad por propiedad:

```
Firmas: baseline=121  candidato=121  soloBaseline=0  soloCandidato=0
Diferencias de propiedad computada: 0
```

### 1.3 Controles extra (no pedidos, pero el diff de 16 fotos no alcanza)

| Control | Qué compara | Resultado |
|---|---|---|
| **Volcado completo** | 1.021 elementos × 451 propiedades = **460.471 valores** | 8 diferencias, todas explicadas (§1.4) |
| **`prefers-reduced-motion: reduce`** | las 17 capturas + los 460.471 valores en la rama que la captura normal no ejecuta | **0 px**, las mismas 8 |
| **Estados interactivos** | diálogo abierto, panel del explorador desplegado, hotspot de cookie seleccionado, foco visible, carrusel pausado | **0 px**, mismos valores computados, 0 errores de JS |
| **Determinismo del arnés** | se volvió a capturar el original **sin tocar** y se comparó contra la referencia | **0 px, 0 diferencias** — el arnés es confiable |

El control de determinismo es el que hace válido todo lo demás: si el original no
se reprodujera a sí mismo en cero, un cero posterior no probaría nada.

### 1.4 Las 8 diferencias que no quedaron en cero

Son 4 elementos × 2 nombres de la misma propiedad (`top` y su alias lógico
`inset-block-start`):

| Elemento | `top` antes | `top` ahora | `position` | Caja |
|---|---|---|---|---|
| `section#especiales` | `5908px` | `auto` | `static` | **idéntica** |
| `section#pasteleria` | `5317.2px` | `auto` | `static` | **idéntica** |
| `article#tortas` | `7385px` | `auto` | `static` | **idéntica** |
| `article#laminados` | `8566.6px` | `auto` | `static` | **idéntica** |

Son los `top:Nsvh` que quedaron colgados de la coreografía de scroll vieja
(`#especiales{top:700svh}` de `evolucion.css`, `#tortas{top:875svh}` de `v5.css`…).
**Los cuatro elementos están en `position:static`, así que `top` no tiene ningún
efecto**: la caja de los cuatro es byte a byte la misma y el diff de píxeles da 0.
`getComputedStyle` devuelve igual el valor especificado, por eso aparecen.

Borrarlas es exactamente la poda que pedía la consigna. Dejarlas para que un
string coincida habría sido conservar código muerto. **Si preferís el cero
absoluto en la tabla, se restauran en una línea y no cambia nada más.**

---

## 2. Paso 1 — qué se borró

Método: en vez de buscar los selectores con grep en el HTML, se cargó la página
en Chromium **después de que corriera todo el JS y de recorrer la página entera**
(para disparar los `IntersectionObserver`) y se evaluó cada selector con
`document.querySelectorAll`. Un selector que no matchea nada ahí está muerto de
verdad, incluidos los nodos que el JS borra al cargar.

### 2.1 Las dos trampas de la consigna

**DOM construido por JS.** Resuelto por construcción: el análisis corre sobre el
DOM final, no sobre el HTML. Por eso sobrevivieron los ~60 selectores `.chalu-*`
que inyecta `chalu-editorial.js`, los `.cup-option61`/`.liquid61` que escribe
`carta.js` en un template string, y `.product-choice`/`.product-inline-panel` de
`explorador-productos.js`.

**Estados que solo existen al interactuar.** Un selector puede no matchear durante
la captura y estar vivo igual. Se detectaron con un segundo pase: para cada
selector muerto se probó también su versión sin pseudo-clases y sin filtros de
atributo; si **esa** matcheaba, el selector fue a revisión manual. Salieron 24
casos, todos revisados uno por uno y **conservados**:

| Caso | Por qué se conserva |
|---|---|
| `button:focus-visible`, `a:focus-visible`, `summary:focus-visible` | foco sobre elementos que existen |
| `.chalu-closing-actions button:focus-visible`, `#tortas .tortas-track:focus-visible`, `.product-explorer .product-choice:focus-visible(::before)`, `#cookies [data-cookie]:focus-visible` | ídem |
| `#cookies [data-cookie][aria-pressed="true"]` y los 4 `[data-selected="…"] [data-for="…"]` | `cookies.js` prende esos atributos al tocar |
| `#tortas [data-tortas-credit]:not([hidden])`, `#tortas .tortas-autoplay[data-paused] span` | `tortas.js` los prende y apaga |
| `body.modal-open` | `carta.js` línea 8, al abrir el diálogo |
| `.on-wine .topbar`, `.on-pink .topbar` + sus `.journey-progress` | `carta.js` línea 82 las prende según el scroll |
| los 6 `[data-narrative="…"].gastro-enter …` | `gastronomia.js`, al entrar en viewport |

Único caso descartado del grupo: `.scene:nth-of-type(2…10)` — hay **un solo**
`.scene` en el DOM, son la coreografía vieja.

### 2.2 Poda por hoja

| Hoja original | Reglas | Borradas | Quedaron | % borrado |
|---|---:|---:|---:|---:|
| `estilos.css` | 159 | 97 | 62 | 61 % |
| `refinamiento.css` | 122 | 107 | 15 | 88 % |
| `evolucion.css` | 139 | 136 | 3 | 98 % |
| `pulido.css` | 57 | 56 | 1 | 98 % |
| `v5.css` | 259 | 209 | 50 | 81 % |
| `v61.css` | 76 | 13 | 63 | 17 % |
| `v62.css` | 42 | 11 | 31 | 26 % |
| `v63.css` | 20 | 2 | 18 | 10 % |
| `navegacion.css` | 21 | 1 | 20 | 5 % |
| `chalu-editorial.css` | 113 | 3 | 110 | 3 % |
| `cookies.css` | 23 | 0 | 23 | 0 % |
| `gastronomia.css` | 60 | 0 | 60 | 0 % |
| `explorador-productos.css` | 20 | 0 | 20 | 0 % |
| **TOTAL** | **1.111** | **635** | **476** | **57 %** |

**Diff después del paso 1: 0 píxeles, 0 estilos computados.** (El volcado completo
de 460.471 valores también dio 0 acá: en este punto ni siquiera estaban las 8 de §1.4.)

Lo gordo que se fue: las escenas v1 (`.welcome*`, `.coffee-*`, `.quick*` con `dl`,
`.season*`, `.pastry*`, `.waypoints`, `.actor`), el bloque `.sizes*`/`.size-*`/
`.coffee-option`/`.sweet-*` de `evolucion`+`v5`, `.cup-study`, `.cookie-piece`/
`.cookie-fragment` (el sprite recortado), `.cake-*`, `.laminated-*`,
`.season-window`, `#preview-*`, y los contenedores intermedios `.season61`/`.food61`/
`.route-switch61`, `.food-actor62`/`.food-photo62`/`.cookie-photo62`,
`.chapter-links-sweet` y `.chalu-photo--table/--lunch/--sweet`.

### 2.3 Reglas "muertas en runtime"

Las que el JS borra del DOM apenas carga (`.table-chapters`, `.table-note`,
`.return-start`, `.food-continuation62`, `.food-caption62`, `.food-next62`,
`.season-girl63`, `.season-hands63`, `.route-switch61`, los `<a>` originales de
`.index-links`) **matchean 0 en el DOM final**, así que las borró el mismo paso,
sin tratamiento especial.

Tres excepciones conservadas a propósito:

- **`.journey-progress` entera.** `carta.js` la oculta en cada frame, así que no se
  ve nunca. La consigna pide `patrones/journey-progress.css`, así que queda como
  patrón documentado y desactivado, con el comentario de qué hay que tocar para
  revivirlo. Son 9 reglas.
- **`#full-menu` y `.menu-list*`.** `chalu-editorial.js` línea 135 le pone `hidden`,
  pero el nodo sigue en el DOM: sacarle el `hidden` devuelve la carta completa. 11
  reglas en `patrones/indice.css`.
- **`.scene` / `.stage`.** Siguen sosteniendo el cierre de `#mesa`.

### 2.4 Reglas enteramente pisadas que el análisis estático no ve

`gastronomia.css` tenía rediseño encima de rediseño. Tres reglas matcheaban
elementos reales pero **no aportaban ni una propiedad**, porque
`#salado :is(#salado-de-mostrador, #pan, #almuerzos)` (2 ids) las pisa entera y
más abajo en la misma hoja:

- `#salado #salado-de-mostrador` (fondo rosa, `margin-inline`, `border-radius`)
- `#salado #pan` (fondo, borde, `color: var(--ink)`)
- `#salado #almuerzos` (`border-top: 2px solid var(--ink)`)

Se borraron. Ojo: `.chalu-savory #pan { background: var(--pink) }` de
`chalu-editorial.css` **tampoco se aplicaba hoy** — es 1 id contra 2. Se conservó
solo lo que sí gana (`border-radius`).

---

## 3. Paso 2 — la estructura nueva

```
tokens.css                      1 regla  (:root) + 3 @font-face
base.css                       27 reglas
patrones/
  topbar.css                    8
  indice.css                   23
  entrada.css                  31
  orbita-cafe.css              17
  escena-tamanos.css           12
  lista-productos.css          13   ← incluye el estado "no disponible"
  explorador-productos.css     15
  escena-cookies.css           16
  carrusel-tortas.css          21
  foto-editorial.css           12
  chapter-links.css             8
  puente-bebidas.css           12
  journey-progress.css          9
  narrativa.css                 8   + los 6 @keyframes
chalu.css                     176
```

Los 7 patrones que pedía la consigna están con ese nombre exacto. Los otros 7
salieron de no querer que `chalu.css` se convirtiera en el nuevo cajón de sastre:
el carrusel, la escena de cookies, la foto editorial, la órbita de cafés, el
puente de bebidas, la topbar y la narrativa son patrones reutilizables, no marca.

### 3.1 `patrones/` no tiene un solo color ni tipografía a mano

Verificado por grep: **0 literales de color y 0 familias tipográficas** en los 14
patrones y en `base.css`. Todo pasa por `var(--…)`. `chalu.css` tampoco tiene
colores literales (solo `#000` dentro de dos `mask-image`, que son paradas de
máscara, no color).

`tokens.css` quedó con 60 variables, contra las 9 que había (4 de marca + `--vh` +
3 muertas + las coordenadas de cookies):

| Grupo | Qué resuelve |
|---|---|
| Paleta (4) | sin cambios |
| Familias (9) | los stacks tipográficos, ver §3.3 |
| Medidas (7) | `--tap: 44px` (17 apariciones literales), `--alto-topbar`, los 3 `--scroll-offset`, el ancho del marco |
| Separadores (21) | las 9 intensidades de vino escritas como hex con alfa + las 8 que ya venían como `color-mix` |
| Velados (6) | los `color-mix` de fondo |
| Esquina Chálu (10) | el gesto de marca, que estaba escrito de 8 formas distintas |
| Motion (3) | las dos curvas y `--entry-offset` |
| Estado no disponible (2) | nuevos |

### 3.2 Mapeo viejo → nuevo

| Hoja original | A dónde fue |
|---|---|
| `estilos.css` | `@font-face` + `:root` → **tokens**; reset, `.experience`, `.grid-paper`, `.stage`, `.scene`, `.skip`, `.ink-note`, `body.modal-open` → **base**; `dialog` → **patrones/indice**; `.topbar` → **patrones/topbar**; `.journey-progress` → **patrones/journey-progress**; el resto (97 reglas) **borrado** |
| `refinamiento.css` | 15 reglas de `.topbar` y `.journey-progress` → sus patrones; el resto **borrado** |
| `evolucion.css` | **borrada entera** (quedaban 3 `top:Nsvh` inertes, §1.4) |
| `pulido.css` | **borrada entera** salvo `.scene{isolation:isolate}` → **base** |
| `v5.css` | `.sr-only` → **base**; tipografía del diálogo → **patrones/indice**; `.drinks-bridge` + `.espresso-note` + `@keyframes invite` → **patrones/puente-bebidas**; `.table-*` → **chalu**; el resto (209 reglas) **borrado** |
| `v61.css` | `.entry*` → **patrones/entrada**; `.orbit*`/`.cup-*`/`.side-cup61`/`.liquid61`/`.selected61` → **patrones/orbita-cafe**; `.size-chat61`/`.scheme-note61` → **patrones/escena-tamanos**; `.topbar` → **patrones/topbar**; `.coffee61`/`.eyebrow61`/`.quick61` → **chalu** |
| `v62.css` | `.food-list62` → **patrones/lista-productos**; el resto → **chalu** |
| `v63.css` | `.beverage-list63` → **patrones/lista-productos**; el resto → **chalu** |
| `navegacion.css` | `.food-choice*` + `#comida` → **patrones/entrada**; `.chapter-links` → **patrones/chapter-links**; `#salado .food-list62 li` → **chalu** |
| `chalu-editorial.css` | `.chalu-photo*` → **patrones/foto-editorial**; `.chalu-description` + variantes en grilla → **patrones/lista-productos**; `.chalu-*-jump`/`.chalu-closing-actions` → **patrones/chapter-links**; `.chalu-index-*` → **patrones/indice**; `.tortas-*` → **patrones/carrusel-tortas**; `.coffee-size-scene` → **patrones/escena-tamanos**; el resto → **chalu** |
| `cookies.css` | todo → **patrones/escena-cookies**; las coordenadas `--x`/`--y` de cada cookie → **chalu** |
| `gastronomia.css` | los 5 `@keyframes` + `[data-narrative]` → **patrones/narrativa**; `.gastro-photo` → **patrones/foto-editorial**; `#tortas` → **patrones/carrusel-tortas**; `#inicio .entry-brand` → **patrones/entrada**; el resto → **chalu** |
| `explorador-productos.css` | casi tal cual → **patrones/explorador-productos**; `#tortas .product-choice` y `#laminados` → **chalu** |

### 3.3 Decisiones que hubo que tomar para no mover un pixel

**No se declaró `@layer`.** Se probó `@layer tokens, base, patrones, chalu` y
**rompió el render en 5 lugares**, porque las capas ganan *antes* que la
especificidad: reglas de descendiente amplias de `chalu.css` empezaron a pisar el
interior de los patrones. Medido: `.food-group62 p` pisando `.cookie-annotation` y
`.tortas-label`; `.chalu-savory .food-list62 li` pisando el `padding` del
explorador; `.chalu-description` perdiendo contra
`.product-explorer … > li > p`. Las secciones crecieron hasta 614 px y el diff dio
2.508 px distintos.

Arreglarlo con capas exigía escribir `:not(:has(…))` en `chalu.css` — peor código
para sostener un mecanismo que la consigna no pedía. El análisis previo ya
avisaba: *"hoy muchas reglas de marca ganan por ser `#id`… hay que cambiarlas de a
una, no todas juntas"*. **`@layer` es el paso siguiente, y cuesta exactamente esos
5 arreglos** (de-scopear los `#id` de marca, que toca HTML y JS). El orden de los
`<link>` ya es `tokens → base → patrones → chalu`, así que una hoja de otra
cafetería cargada al final gana igual.

**Tokens de separador con valor literal.** Pasar `#761a3c40` a
`color-mix(in srgb, var(--wine) 25.098%, transparent)` da **el mismo pixel** pero
Chromium serializa el valor computado distinto
(`color(srgb 0.46 0.1 0.24 / 0.251)` vs `rgba(118, 26, 60, 0.25)`), y eso rompe el
criterio de 0 diferencias en estilos computados. Los 9 separadores de vino
guardan el hex literal **en `tokens.css`**, que es el archivo que se cambia; los
patrones solo ven `var(--linea-lista)`. Está comentado en el archivo, con la
cuenta del alfa, para poder regenerarlos al cambiar `--wine`.

**Dos stacks tipográficos por familia.** El proyecto escribió `Archivo` en 20
lugares y `Archivo, sans-serif` en 11 (ídem `DM`). Unificar no mueve un pixel pero
cambia el `font-family` computado, así que quedaron `--tipo-titulo` y
`--tipo-titulo-sf` (*sin fallback*), con el comentario de que unificarlos es una
línea.

**Tres selectores que hubo que reescribir.** Al sacarles el `#id` perdían
especificidad contra `.food-group62 p` y contra el explorador:

| Antes | Ahora | Por qué |
|---|---|---|
| `#cookies .cookie-annotation` | `.cookie-photo .cookie-annotation` | (0,2,0) le gana a `.food-group62 p` (0,1,1) sin usar id |
| `#tortas .tortas-label` | `.tortas-gallery .tortas-label` | ídem |
| `.product-explorer .food-list62 > li > p` | `… > p:not(.chalu-description)` | la descripción se compone sola; antes ganaba por `#route-content` |

**Duplicados internos colapsados.** `.topbar` (4 definiciones), `.topbar button`
(3), `.journey-progress` (3), `.entry-choices button span` (2), `.drinks-bridge
span` (3), `#pan .gastro-bread-heading` (2), `#almuerzos .gastro-hours` (2),
`#pan .gastro-bread-photo` (2) y sus `img` (2) quedaron en una sola regla con el
valor que ganaba en cada propiedad.

---

## 4. Paso 3 — el estado "producto no disponible"

En `patrones/lista-productos.css`. **El producto agotado no se va de la carta:**
queda en su lugar, legible, marcado con los recursos de la marca.

```html
<li data-disponible="no">
  <span>Medialuna XL</span><strong>$9.000</strong>
</li>
```

Texto por defecto **"se acabó"**. Para cambiarlo, la capa de datos setea una
custom property en el `<li>` (las custom properties heredan, así que llega al
`::after`):

```js
li.style.setProperty('--nota', "'vuelve el jueves'");
```

### Cómo está resuelto

- **Fondo de papel milimetrado** — el mismo gesto que `.grid-paper` usa en todo el
  sitio, a 13 px (un tercio de la grilla de la página), con la **esquina Chálu**
  (`--radio-xxs`) arriba a la derecha. La fila se lee como "marcada", no como
  "rota".
- **Pastilla en vino con la esquina Chálu**, colgada del nombre del producto.
  Cuelga del `<span>` y no del `<li>` a propósito: así **el precio sigue alineado
  con el resto de la lista**. La primera versión la colgaba del `<li>` y en las
  listas en flex el precio se corría al medio — se rehízo.
- **El texto baja de intensidad con `color`, no con `opacity`**, para que la
  pastilla mantenga su contraste. `--texto-apagado` está en **75 %**, que sobre
  crema da **5,0:1** de contraste — por encima del 4,5:1 de WCAG AA. A 62 % se veía
  mejor "apagado" pero daba 3,6:1, abajo del mínimo.
- **Nada de gris genérico ni tachado**: todo sale de `--wine`, `--cream` y
  `currentColor`.
- **Se adapta al fondo**: la grilla y el texto apagado usan `currentColor`, así que
  funcionan igual sobre crema, sobre rosa y sobre vino. Sobre el vino de *De
  temporada* la pastilla se invierte (crema sobre vino) — esa inversión está en
  `chalu.css`, que es donde va la composición de marca.
- Funciona en las dos listas (`.food-list62` en flex y `.beverage-list63` en
  grilla) y con descripción (`.chalu-description`).

**No afecta el diff**: ningún producto tiene el atributo todavía. Probado aparte en
`/home/claude/demo-nodisp/` marcando ítems en cuatro contextos (crema, rosa, con
descripción, sobre vino) y mirando las capturas.

---

## 5. Qué queda pendiente (no entra en un refactor de 0 px)

Todo esto **sí mueve píxeles** o toca HTML/JS, así que necesita tu visto bueno:

1. **Declarar `@layer`** — cuesta los 5 arreglos de §3.3. Es lo que hace que la
   hoja de otra cafetería pise a los patrones sin pelear por especificidad.
2. **Unificar los nombres duplicados**: `.entry-choices` / `.food-choice-options`,
   `.chalu-photo` / `.gastro-photo`, y los **4 nombres distintos** para el mismo
   link de capítulo (`.chapter-links button`, `.chalu-chapter-jump`,
   `.chalu-season-jump`, `.chalu-combos-links a`). Es el cambio que más CSS borra.
3. **Colapsar los 21 separadores a 3** (`suave` / `media` / `fuerte`) y los 10
   radios a 3. Hoy son 21 intensidades del mismo vino para hacer lo mismo. Mueve
   píxeles de a uno o dos, pero deja el sistema entendible.
4. **Unificar los 3 `--scroll-offset`** (70 / 76 / 80 px) y los 2 media queries de
   alto (`700px` / `740px`).
5. **Decidir sobre `.journey-progress`**: hoy existe, está documentada y no se ve.
   O se revive (hay que sacar una línea de `carta.js` y hacer que los textos se
   actualicen) o se borra el nodo del HTML y las 9 reglas.
6. **Sacarle el `hidden` a `#full-menu`** si la carta completa vuelve: el CSS ya está.
7. **Quitar el `#id` de los patrones**: `#comida`, `#cafe` y `#inicio` ya quedaron
   de-scopeados a `.food-choice`, `.coffee61` y `.entry61`, pero `#tortas`,
   `#cookies` y `#laminados` siguen en `chalu.css` porque comparten la clase
   `food-group62` y no se pueden distinguir sin tocar el HTML.

---

## 6. Cómo reproducir la verificación

```bash
# capturar una versión (usa el capturar.js original, solo cambia salida y puerto)
bash /home/claude/verif/verificar.sh /home/claude/css-refactor /tmp/cap 8899

# diff de píxeles + las 121 firmas de estilo
node /home/claude/verif/diff.js /home/claude/referencia-v35 /tmp/cap

# control estricto: 1.021 elementos × 451 propiedades
node /home/claude/verif/computados-full.js /home/claude/css-refactor 8899 /tmp/full.json
node /home/claude/verif/diff-computados.js /home/claude/verif/full-original.json /tmp/full.json

# estados interactivos
node /home/claude/verif/interacciones.js /home/claude/css-refactor 8899 /tmp/inter
```

Los dos primeros salen con código 0 si todo está en cero.
