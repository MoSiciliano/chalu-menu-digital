# Informe de extracción — contenido Chálu v35 → `contenido-chalu.json`

Fuente: `/home/claude/chalu-v35-original/` (1 HTML, 13 CSS, 9 JS, 37 assets).
Salida: `/home/claude/seed/contenido-chalu.json` — **85 productos, 17 categorías, 1 combo**.
Ningún archivo original fue modificado.

Generador: `/home/claude/scripts/extraer_contenido_chalu.py`
Validador: `/home/claude/scripts/validar_contenido_chalu.py`

---

## 1. Cuántos productos salieron de cada archivo

| Archivo | Productos (registro completo) | Qué más aportó |
|---|---|---|
| `index.html` | **78** | nombre + precio de todo lo visible; 23 descripciones inline; 6 fotos de tortas (carrusel `data-variety`); los avisos por sección |
| `menu-data.js` | **7** (café — único bloque que no está en el HTML) | descripciones de 26 bebidas que el HTML no tiene (`especiales`, `sinCafe`, `te`, `temporada`) |
| `chalu-editorial.js` | 0 | el combo **Brunch para dos** entero; 2 descripciones de Desayunos (Yogurt, Super Bowl); 4 textos de sección que pisan al HTML |
| `fotos-productos.js` | 0 | **35 asignaciones de foto** + el flag `illustrative` → `esFotoReal` |
| `exploradores-data.js` | 0 | 1 foto (Cappuccino). Archivo muerto: nadie lo consume |
| `carta.js` (`pastryItems`) | 0 | 19 ítems, **todos duplicados** de cookies/tortas/laminados. Se usó sólo como contraste de precios |
| **Total** | **85** | |

**85 = 78 (HTML) + 7 (café).** El café es el único contenido que vive exclusivamente en un
archivo de datos; todo el resto está escrito a mano en el HTML.

Reparto por categoría:

| # | slug | categoría | grupo | recorrido | Productos |
|---|---|---|---|---|---|
| 1 | `cafe` | Café | — | para_tomar_algo | 7 |
| 2 | `especiales` | Especiales | Más bebidas. | para_tomar_algo | 4 |
| 3 | `sin-cafe` | Sin café | Más bebidas. | para_tomar_algo | 9 |
| 4 | `te` | Té | Más bebidas. | para_tomar_algo | 8 |
| 5 | `temporada` | De temporada. | — | para_tomar_algo | 5 |
| 6 | `desayunos` | Combos / Desayunos | — | combos | 7 |
| 7 | `cookies` | Cookies | Pastelería | para_comer | 4 |
| 8 | `tortas` | Tortas | Pastelería | para_comer | 6 |
| 9 | `laminados` | Laminados | Pastelería | para_comer | 9 |
| 10 | `dulce-de-cocina-para-empezar` | Para empezar | Dulce de cocina | para_comer | 2 |
| 11 | `dulce-de-cocina-algo-mas-dulce` | Algo más dulce | Dulce de cocina | para_comer | 2 |
| 12 | `salado-de-mostrador` | De mostrador | Salado | para_comer | 5 |
| 13 | `pan` | Pan | Salado | para_comer | 2 |
| 14 | `almuerzos` | Almuerzos | Salado | para_comer | 5 |
| 15 | `de-cocina-prensados` | Prensados | De cocina | para_comer | 3 |
| 16 | `de-cocina-tostados-y-ciabatta` | Tostados y ciabatta | De cocina | para_comer | 4 |
| 17 | `de-cocina-tostones-y-bowl` | Tostones y bowl | De cocina | para_comer | 3 |

---

## 2. Conflictos encontrados y cómo se resolvieron

### 2.1 Conflictos de precio: **ninguno**

Crucé los 78 precios de `index.html` contra las 37 tuplas de `menu-data.js` y los 19 ítems de
`carta.js pastryItems`. **Donde un producto aparece en dos archivos, el precio coincide
exacto en todos los casos.** No hubo que aplicar la regla de desempate.

Lo que sí hay son **6 productos con el mismo nombre y dos precios distintos, en contextos
distintos** — no es conflicto, es lo que la consigna anticipaba (el combo incluye bebida):

| Producto | Suelto | En Combos/Desayunos | Diferencia |
|---|---|---|---|
| Medialuna XL | $3.900 (Laminados) | $9.000 | +$5.100 |
| Chipá | $5.200 (De mostrador) | $8.900 | +$3.700 |
| Croissant con JYQ | $8.500 (De mostrador) | $11.500 | +$3.000 |
| Tostado Clásico | $12.000 (De cocina) | $15.000 | +$3.000 |
| Tostón de Palta | $14.000 (De cocina) | $17.000 | +$3.000 |
| Super Bowl | $16.500 (De cocina) | $19.000 | +$2.500 |

Quedaron como productos separados, cada uno en su categoría. Los 5 sobreprecios de $3.000 o
más son consistentes con "incluye bebida + mini exprimido".

### 2.2 Conflictos de descripción: 2, resueltos a favor de `index.html`

| Producto | `index.html` (elegida) | `menu-data.js` (descartada) |
|---|---|---|
| Tostadas | "Pan de masa madre o de molde con semillas, **con dos dips a elección: queso, manteca, mermelada o dulce de leche**." | "Pan de masa madre o de molde con semillas **y dos dips a elección**." |
| French toast | "**Brioche pasado por huevos, leche y crema, dorado en manteca y caramelizado.** Con fruta de estación, granola y helado." | "**Brioche caramelizado** con fruta de estación, granola y helado." |

En los dos casos el HTML es más largo y específico, y es lo que efectivamente se ve: la copia
de `menu-data.js` (`const dulce`) nunca se renderiza en ningún lado. Las otras 2
descripciones de Dulce de cocina (Bowl de yogurt, Cookie con helado) son idénticas en ambos
archivos.

### 2.3 Textos que el JS reescribe en runtime

Acá la regla "gana `index.html`" no alcanza, porque `chalu-editorial.js` **pisa el texto del
HTML antes de que el cliente lo lea**. Criterio aplicado: **gana el texto renderizado**, que
es el que ve el cliente. Las dos versiones quedan acá:

| Dato | HTML | Renderizado (elegido) |
|---|---|---|
| Nombre × 2 (temporada) | `Strawbery Matcha` / `Strawbery Milkshake` | `Strawberry…` (`chalu-editorial.js:129`) |
| Aviso de Té | "Fríos o calientes." | "Puede ser frío o caliente." (`:110`) |
| Aviso de temporada | "Una imagen de nuestros sabores. Tamaño L." | "Tamaño L" (`:132`) |
| Aviso de pastelería | "Cada día, una selección. / La producción cambia todos los días… consultá la vitrina… / Las fotos son representativas." | "La producción cambia todos los días. Consultá en la vitrina la selección de hoy y los especiales del fin de semana." (`:89`) |
| Título de sección | "Tortas y porciones" | "Tortas" (`:90`) |
| Grupo | "Pastelería y laminados" | "Pastelería" (`:86`) |

**Excepción: Super Bowl de "De cocina".** `chalu-editorial.js:93-97` intenta cambiar
" y dip" por ", rúcula y dip", pero el parche **falla en silencio**: `explorador-productos.js:40`
ya hizo `label.replaceWith(button)` sobre ese `<li>`, así que el selector
`row.querySelector('span')` no encuentra nada. Verificado leyendo los dos archivos. Entonces
el texto renderizado **es** el del HTML, y eso es lo que quedó guardado (termina en "y dip",
sin punto final, tal cual el original). **Es un bug del v35, no un dato ambiguo:** si se
arregla el parche, la descripción debería terminar en ", rúcula y dip".

---

## 3. Productos sin precio (6 de 85)

Las **6 tortas**, todas con el centinela `'Precio pendiente'` en el HTML
(`index.html:114`) y lo mismo en `carta.js pastryItems`:

Húmeda de pistachos · Matilda · Carrot cake · Red velvet · Amanda · Banoffee

Quedaron con `precios` en null + `"precioPendiente": true` + `"disponibilidad": "variable_stock"`.
**Motivo: el precio nunca se cargó**, no es que esté a consultar. Son el primer dato que hay
que pedirle a Lucía.

Los otros 79 productos tienen precio real. Caso aparte, abajo: el Espresso.

---

## 4. Productos sin foto real (81 de 85)

Sólo **4 productos tienen foto real** del local según el flag `illustrative:false` de
`fotos-productos.js`:

| Producto | Archivo |
|---|---|
| Matilda (torta) | `assets/matilda.webp` |
| Roll de pistacho con pastelera | `assets/v5/laminado_02_roll_pistacho.webp` |
| Fosforito con JYQ | `assets/editorial/mostrador-fosforitos.webp` |
| Croissant con JYQ | `assets/v5/laminado_03_croissant_jyq.webp` |

El resto:

- **35 con foto marcada como ilustrativa** (`esFotoReal: false`). 13 archivos distintos
  reutilizados entre 35 productos: `tostado-mesa.webp` aparece en 7 productos,
  `dulce-frutos-mesa.webp` en 3, `sandwich-caprese.webp` en 4, etc.
- **45 sin ninguna foto** (`"foto": null`): los 6 cafés sin foto, las 26 bebidas de
  Especiales/Sin café/Té/Temporada, los 7 de Desayunos, las 4 Cookies y los 2 Panes.
- **1 con flag desconocido**: Cappuccino (ver §6.2).

Dicho de otra forma: **de 85 productos, 4 tienen foto propia verificada.** Esto es lo que más
pesa para el launch, más que los precios.

### 4.1 Casos de foto que conviene mirar

- **Chipá** comparte archivo con **Fosforito con JYQ** (`mostrador-fosforitos.webp`) pero
  `fotos-productos.js:35` lo marca con `illustrative:true` mientras que para el fosforito es
  `false`. O sea: la misma imagen es real para un producto e ilustrativa para el otro.
  Respeté el flag de cada uno.
- **Amanda** y **Húmeda de pistachos** comparten `tortas-capas-cacao.webp`; **Banoffee** y
  **Carrot cake** comparten `tortas-frutos-rojos.webp`. 6 tortas, 4 archivos.
- **Croissant / Medialuna XL / Croissant con nutella** comparten `medialunas.webp`.
- `#pan` tiene `data-product` en sus 2 `<li>` pero **no tiene entrada en `fotos-productos.js`**:
  el selector corre en vacío y nadie avisa. Por eso quedaron sin foto.

---

## 5. Decisiones de modelado que tomé (y por qué)

### 5.1 Precios en centavos

`$5.500` → `550000`. Entero siempre, nunca string ni float. La conversión la hace una función
sobre el string original (`cents()`), no está tipeada a mano: el generador guarda el string
tal cual figura en el archivo y lo convierte. Así cualquier typo se cazaría al re-validar.

### 5.2 `grupo` = sección padre inmediata

El esquema tiene un solo `grupo` por categoría, así que lo usé para **la sección padre
inmediata**, y `nombre` es el encabezado propio de cada lista. Con eso se puede reconstruir el
render con un `GROUP BY grupo`. Ejemplo: `{nombre:"Prensados", grupo:"De cocina"}`.

**Lo que se pierde:** el HTML tiene 3 niveles en dos ramas —
`Salado > De cocina > Prensados` y `Dulce > Pastelería > Cookies`. Con un solo campo entra el
nivel de abajo y el del medio; **se pierde el nivel "Salado" y "Dulce"**, que son justo los dos
botones de "¿Y vos para qué estás?". Si eso importa para el render multitenant, el esquema
necesita `categoria.parent_id` (árbol) en vez de un `grupo` plano. Es la decisión de esquema
más importante que queda abierta.

### 5.3 Dos campos que agregué al esquema

Los agregué porque sin ellos se perdía dato real. Están en **todos** los productos (null donde
no aplica), así que la forma sigue siendo uniforme:

1. **`preciosSinEtiquetar: [int] | null`** — sólo el Espresso. Ver §6.1.
2. **`foto.posicion: string | null`** — el `object-position` de CSS
   (`'center 82%'`, `'50% 77%'`). Sin esto, al re-renderizar las fotos quedan recortadas
   distinto de como están hoy. Son 35 valores de `fotos-productos.js` + 6 inline de las tortas.

También agregué `combo.notaHorario` (para "Todo el día") y, en `negocio`, `origen` y los
campos `direccion`/`horarios` en null por sucursal.

### 5.4 El `<p>` de Pan no es descripción, es disponibilidad

"Todos los días, hasta agotar stock." y "Solo los jueves, hasta agotar stock." están en el
HTML con el mismo marcado que una descripción, pero son reglas de disponibilidad. Las puse en
`notaDisponibilidad` y dejé `descripcion: null`:

- Campo de masa madre → `variable_stock`
- Molde integral con semillas → `dias_especificos` + `["jueves"]` (la parte "hasta agotar
  stock" queda en la nota, porque el enum sólo admite un valor)

### 5.5 Desayunos quedó como categoría, no como combos

Los 7 ítems de "Combos / Desayunos" tienen **precio individual**, así que van como productos de
una categoría. El horario (7:30 a 11 hs.) y la inclusión de bebida quedaron en
`avisoDisponibilidad` de la categoría, porque el esquema no tiene `horarioDesde`/`horarioHasta`
a nivel categoría (sí a nivel combo). **Ver §6.4.**

El único `combo` es **Brunch para dos** ($49.000, "Todo el día", 5 inclusiones), que sí tiene
un precio propio y no se descompone en productos con precio.

Las inclusiones las partí en `cantidad` + `textoLibre` ("2 bebidas a elección" →
`{cantidad:2, textoLibre:"bebidas a elección"}`). El validador recompone los 5 strings
originales desde los campos y verifica que den idénticos.

### 5.6 Disponibilidad: 77 `siempre`, 7 `variable_stock`, 1 `dias_especificos`

`variable_stock` = las 6 tortas + Campo de masa madre. **Ver §6.3** por lo que dejé en
`siempre` y habría que confirmar.

---

## 6. Lo que necesita que una persona decida

### 6.1 Los dos precios del Espresso — el más urgente

`menu-data.js:2` dice `'$4.300 / $4.800'`: **dos precios sin etiqueta de tamaño**.
`carta.js:3` ni siquiera los parsea — tiene un `if (name === 'Espresso')` que imprime el string
crudo con la nota "Dos opciones · consultá tamaño".

No sé si son S/M, simple/doble, o para tomar acá / para llevar, y **no lo voy a inventar**.
Quedó así:

```json
"precios": { "unico": null, "S": null, "M": null, "L": null },
"preciosSinEtiquetar": [430000, 480000]
```

**Hay que preguntarle a Lucía a qué corresponde cada uno.** Hasta que no se resuelva, el
Espresso no se puede renderizar en la misma tabla S/M/L que los otros 6 cafés.

### 6.2 `esFotoReal` del Cappuccino: no hay flag

`assets/cappuccino.webp` sale de `exploradores-data.js`, que es el **único archivo con el
esquema bien hecho y el único que nadie consume**. Ese archivo no tiene el campo
`illustrative`; tiene `presentation:'photo'` y un comentario en la cabecera que dice que el
`src` se setea "when a verified asset arrives".

Eso **sugiere** que es foto real, pero es una inferencia mía sobre un comentario, no un flag.
Lo dejé en **`esFotoReal: null`** (= no sé) en vez de poner `true`. Es el único null del campo.
Mirando la foto se resuelve en 5 segundos.

### 6.3 ¿Cookies y laminados también son stock variable?

El aviso de la sección Pastelería dice "La producción cambia todos los días. Consultá en la
vitrina la selección de hoy" y **cubre las tres categorías**: Cookies, Tortas y Laminados.
Pero la consigna sólo nombraba a las tortas.

Dejé Cookies y Laminados en `"siempre"` con el aviso a nivel categoría, y sólo las tortas en
`variable_stock` (ellas además tienen su propio "La selección cambia cada día").
**Si en la práctica las cookies y los laminados también rotan, hay que pasar esas 13
filas a `variable_stock`.** Es una línea de SQL, pero es una decisión de negocio.

Relacionado: Laminados tiene el aviso "Los fines de semana sacamos especiales — consultá y no
te los pierdas", que apunta a **productos de fin de semana que no están cargados en ningún
lado**. Si existen, falta ese bloque entero. (Esto se cruza con lo que ya está en el contexto
del proyecto: el bloque aparte para los productos que varían.)

### 6.4 Horarios por categoría: el esquema no los tiene

Tres categorías tienen horario y lo metí en `avisoDisponibilidad` como texto, que es
exactamente el problema que estamos tratando de sacarnos de encima:

| Categoría | Texto |
|---|---|
| Combos / Desayunos | "7:30 a 11 hs. Incluyen bebida (Latte, Capu o Chocochalu) + mini exprimido." |
| Almuerzos | "12 a 16 hs." |
| De cocina (×3) | "Todo el día." |

**Recomendación:** agregar `desdeHora`/`hastaHora` a `categoria` igual que ya los tiene
`combo`, y separar la inclusión de bebida de los Desayunos a su propio campo. Si no, no se
puede filtrar "qué puedo pedir ahora", que es justo lo que querés que haga el menú.

### 6.5 Las sucursales no están en el sitio

`index.html` **no tiene dirección, ni horarios, ni mención de sucursales**. San Telmo y Wilde
salen del encargo, no de los archivos. Las cargué con `direccion: null` y `horarios: null`, y
**ningún producto tiene asignación de sucursal**: el v35 no distingue. Para el modelo
multitenant hace falta decidir si el precio y la disponibilidad son por sucursal o compartidos
(en pastelería suelen diferir), y pedirle a Lucía direcciones y horarios de las dos.

### 6.6 Nombres con punto final

Dos nombres quedaron con el punto del encabezado editorial: la categoría **"De temporada."** y
el grupo **"Más bebidas."**. Es literal del `<h2>` (todos los títulos del v35 llevan punto: "La
carta.", "Más bebidas."). No se lo saqué para no tocar el dato, pero **en una base conviene
guardar el nombre sin puntuación** y que el punto lo ponga el CSS. Un `UPDATE` de dos filas.

### 6.7 Datos que quedaron fuera del esquema (no se perdieron, están acá)

El esquema pedido no tiene dónde ponerlos. Si hacen falta, están identificados:

- **Hotspots de cookies**: las 4 cookies comparten una foto (`editorial/cookies-vitrina.webp`)
  con coordenadas en `cookies.css:68-71`
  (`red-velvet 18%/43%`, `brownie 44.5%/42%`, `pistachos 67.5%/48%`, `clasica 84%/69% + 26%×23%`)
  y 4 `<path>` SVG de flechas en `index.html:85-88`. Hoy `cookies.js` lee el nombre y el precio
  **del DOM**. Para reconstruir la escena desde la base hace falta
  `hotspot: {x, y, w, h}` + `flechaSvg` por cookie.
- **Ilustración del arco de café**: `carta.js:76` tiene 7 gradientes CSS y 7 leyendas
  acopladas **por índice** a `cafe`. Si la API devuelve los cafés en otro orden, el gradiente
  queda apareado con la bebida equivocada, **en silencio**. Va como
  `ilustracion: {capas, forma, leyenda}` en el producto.
- **`width`/`height` de las fotos de tortas** (`index.html:97-102`): guardé `posicion` pero no
  las dimensiones. Están ahí si hacen falta para evitar layout shift.
- **Nombre de display vs. nombre de dato**: `carta.js` renombra `Capuccino`→`Cappuccino` (por
  posición: `i===4`) y `Flat white`→`Flat White`. Guardé `Cappuccino` (lo renderizado) y
  `Flat white` (el dato, porque el renombre es sólo de capitalización). Si querés que esto
  deje de ser un `if`, hace falta `nombreDisplay`.
- **~40 textos editoriales** (kickers, títulos de escena, notas de cierre como "10% de
  descuento abonando en efectivo, excepto en Combos.", "Tortas enteras y mesas dulces para
  eventos.") están mapeados en `/home/claude/analisis-v35/mapa-datos.md` §3.2 y §3.3. No
  entran en este JSON porque el esquema pedido es sólo productos; necesitan su propia tabla
  `textos` (clave → valor).

---

## 7. Validación

`python3 -I /home/claude/scripts/validar_contenido_chalu.py` → **exit 0, sin fallas.**

```
[ok] 1. el JSON parsea
[ok] 2. precios enteros o null — 87 valores numericos, 0 strings, 0 floats
[ok] 3. nombres, slugs, origen y disponibilidad: todos presentes y validos
[ok] 4. totales: 85 productos / 17 categorias / 1 combos (coincide con el informe)
[ok] 5. fotos: 18 archivos distintos referenciados, 0 faltantes
[ok] 6a. index.html: 78 pares (nombre, precio) re-extraidos por regex,
         78 coinciden exacto con el JSON, 0 diferencias
[ok] 6b. menu-data.js: 37 tuplas leidas; de los 33 productos cuyo origen la cita,
         33 tienen la descripcion identica al original y 0 divergen
[ok] 6c. cafe: 23 valores de precio por tamano re-parseados del original
         y comparados uno por uno
[ok] 6d. esFotoReal: 4 reales, 35 ilustrativas, 1 sin flag en el origen
[ok] 6e. Dulce de cocina: 2 descripciones iguales en ambos archivos,
         2 en conflicto real (gana index.html en las 2)
[ok] 6f. combo Brunch: precio y las 5 inclusiones se recomponen exacto
         desde chalu-editorial.js
```

Qué chequea cada uno:

1. **Parsea** como JSON válido.
2. **Precios**: los 4 campos de `precios` existen en los 85 productos; todo valor no-null es
   `int` (se rechaza explícitamente `bool`, que en Python pasa por `int`); `preciosSinEtiquetar`
   es lista de enteros; y `precioPendiente` es coherente (true ⟺ sin ningún precio).
3. **Integridad**: ningún nombre ni slug vacío, `origen` presente en los 85, `disponibilidad`
   dentro del enum, `diasDisponibles` poblado si y sólo si es `dias_especificos`, slugs de
   categoría únicos.
4. **Totales** contra las constantes del informe (85/17/1).
5. **Assets**: los 18 archivos de `foto.archivo` existen en disco bajo
   `chalu-v35-original/assets/`.
6. **Re-extracción independiente** (lo que de verdad caza errores de transcripción): el
   validador no lee el generador, vuelve a sacar los datos de los originales por regex y
   compara multiconjuntos.
   - **6a** es el chequeo fuerte: los 78 pares `(nombre, precio)` de `index.html` contra los 78
     del JSON, reconvirtiendo centavos → `'$7.600'`. Coincidencia exacta, 0 diferencias en
     ambas direcciones. Esto cubre también los 6 "Precio pendiente" y los 6 nombres duplicados
     con precio distinto.
   - **6c** re-parsea los precios por tamaño del café con la misma regex que usa `carta.js` y
     compara los 23 valores uno por uno.
   - **6f** recompone los 5 strings de inclusiones del Brunch desde `cantidad` + `textoLibre` y
     verifica que den idénticos a los de `chalu-editorial.js`.

Corrido 3 veces (la última tras agregar 6e y 6f), siempre exit 0. No hubo que arreglar nada:
el único cambio al validador fue ampliar la cobertura, no corregir el JSON.
