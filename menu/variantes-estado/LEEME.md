# Variantes del estado "no disponible"

La primera versión (pastilla en bordó que decía SE ACABÓ) quedó
descartada: se leía como un cartel de error y le sacaba la gracia a la
carta.

Estas tres usan **Kalam**, la tipografía manuscrita que ya está en los
assets de la marca. Son notas escritas a mano sobre el menú, que es lo
que hace un café de verdad.

| | Qué hace | Precio |
|---|---|---|
| **A** | "se acabó" manuscrito al lado del nombre, apenas inclinado | se mantiene |
| **B** | el precio se reemplaza por "se acabó" manuscrito | desaparece |
| **C** | un punto bordó al margen + "hoy no" manuscrito | se mantiene |

Ninguna usa gris, tachado ni caja. El producto queda siempre visible y
legible: **no desaparece de la carta**.

El texto se cambia por producto desde la capa de datos:
`li.style.setProperty('--nota', "'vuelve el jueves'")`

**Pendiente: que Morena elija.** Cuando elija, el CSS de esa variante se
mueve a `patrones/lista-productos.css` y las otras dos se borran.
