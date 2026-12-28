# Sistema visual — Chálu carta digital

> Snapshot exportado del Project "chalu" de claude.ai el 2026-12-28.
> La copia viva está en claude.ai; esta es la que lee el loop de build.

Base del prototipo F0. Los valores salen de muestrear el PDF de la carta, no de inventar.
**Los hex son aproximados** (tomados de un render del PDF): confirmar contra el archivo original o el manual de marca antes de F1.

> ⚠️ **Desactualizado respecto del site v35.2** (detectado el 28/12). Los tokens
> reales que corren hoy en `chalu-menu-digital.jocosebud2.chatgpt.site` son solo
> seis y no coinciden con la tabla de abajo:
> `--wine:#761a3c` · `--cream:#f9ecdf` · `--pink:#e8a9bb` · `--ink:#282842`
> · `--motion:cubic-bezier(.22,.61,.36,1)` · `--vh:100svh`.
> No existen `--indigo`, `--papel`, `--arena` ni `--bordo-dk`. **Para construir,
> mandan los del site.** Esta tabla queda por trazabilidad histórica.

## Color

| Token | Valor | Uso |
|---|---|---|
| `--bordo` | `#6F1D3C` | Color de marca. Bloques sólidos, titulares, botones |
| `--bordo-dk` | `#4A1026` | Pie, fondo fuera de la hoja |
| `--crema` | `#FBF4E9` | Fondo de página |
| `--papel` | `#FFFCF6` | Superficie de la ficha de producto |
| `--indigo` | `#4C62A8` | Titulares de sección de comida (almuerzos, de cocina, dulce) |
| `--rosa` | `#F7D2DE` | Avisos — es el color de los recuadros de nota del PDF |
| `--arena` | `#E9DAC2` | Bloques secundarios, fondo de fotos pendientes |
| `--tinta` | `#3A2128` | Texto. Marrón derivado del bordó, no gris |

**Regla heredada del PDF:** el bordó manda en bebidas y bloques de marca; el índigo aparece solo en los titulares de comida. No es decorativo, separa dos mundos de la carta.

## Tipografía

| Rol | Familia | Ajuste |
|---|---|---|
| Titulares | **Archivo** variable | `wght 800`, `wdth 108–112%`, mayúsculas, `letter-spacing .035–.055em` |
| Texto | **DM Sans** variable | 400/500/700, `opsz` activo |

Son **sustitutos web** de las fuentes reales de la marca. El logotipo del prototipo está compuesto en Archivo 800; hay que reemplazarlo por el SVG real de "CHÁLU" apenas lo tengan.

## Los tres activos gráficos que tienen y nadie estaba usando

1. **Papel milimetrado.** En el PDF es un marco decorativo. Acá es el fondo de toda la página, en `rgba(bordó,.16)` cada 24px. Es lo que hace que la pantalla se sienta Chálu antes de leer una palabra.
2. **Borde festoneado.** El bloque bordó del PDF termina en semicírculos. Acá cierra el bloque de vitrina. Es borde de tartera, y es de ellos.
3. **Personajes con patitas.** Vaso y galleta con brazos y piernas. En el PDF están quietos; en pantalla caminan. **Los del prototipo son dibujos originales de reemplazo** — hay que pedirles los vectores reales. (El Character Kit real está en la compu de Morena, en `Documentos/Morena/chalu/characterKit`.)

## Forma

- **Arco** (`border-radius: 50% 50% 10px 10px`) para las fotos de vitrina y de la ficha: boca de horno, ventana de vitrina.
- **Radio chico** (8–10px) para miniaturas de lista.
- **Radio grande** (14–16px) para bloques de contenido.

Tres radios distintos según jerarquía, a propósito. No un radio único para todo.

## Movimiento

Un solo momento orquestado al cargar: los personajes entran caminando y las fichas de vitrina suben escalonadas. Después, nada se mueve solo salvo el bobeo de los personajes.

Todo el resto del movimiento responde a una acción: la ficha sube al tocar un producto, los chips se marcan al scrollear. **Sin fade-up por sección.**

`prefers-reduced-motion` desactiva todo.

## Decisiones de producto tomadas en F0

1. **La vitrina va arriba de todo, antes de la carta.** Es lo único que no existe en el menú de papel.
2. **Toda la carta es tocable.** Cada ítem abre una ficha con foto grande y la descripción completa. Resuelve el problema original: no saber de qué está hecho lo que vas a pedir.
3. **El local sabe qué hora es.** Encabezado con abierto/cerrado real y chip "Ahora" en la franja vigente (desayunos 7:30–11, almuerzos 12–16).
4. **El aviso de pastelería cambia de sentido.** Deja de ser "andá al mostrador" y pasa a ser "lo del día está arriba, en la vitrina".
5. **Sin ES/EN todavía.** Entra en F1 con el contenido duplicado en la estructura de datos.

## Pendiente de verificar

- Hex exactos y fuentes reales de la marca.
- **Mapeo S/M/L del café:** las columnas del PDF son angostas y la correspondencia tamaño-precio puede tener un corrimiento. Es el único dato del prototipo que puede estar mal.
- Vectores originales de los personajes.
