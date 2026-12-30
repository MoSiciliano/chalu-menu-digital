# Hacer otra carta con el mismo sistema

Un negocio nuevo = datos nuevos en la misma API + una página propia. El
backend y el panel no se tocan.

| Capa | Dónde | Se reutiliza |
|---|---|---|
| Datos, permisos, panel | `backend/`, `dashboard/` | todo: el negocio sale del token |
| Pedir la carta, llenar listas, agotados, sin conexión | `menu/nucleo/` | todo: no nombra a Chálu |
| Dibujo, textos y escenas (tazas, cookies, tortas) | el resto de `menu/` | no: es el diseño de Chálu |

1. Cargar el negocio, sus sucursales y su primer acceso (hoy, adaptando
   `backend/src/seed/bootstrap.ts`: no hay alta de negocios en el panel).
2. Copiar `menu/nucleo/` y partir de `menu/verificacion/otra-carta.html`,
   que es la página mínima que funciona.
3. En el `<body>`: `data-negocio`, `data-api` y `data-pasos`. La API va también
   en `connect-src` de la política de seguridad de la página.
4. Marcar el HTML con `data-categoria`, `data-nombre`, `data-aviso` y
   `data-bloque` (explicados arriba de todo en `nucleo/listas.js`).
5. Si hay dibujos propios, engancharlos a la **clave** del producto, que no
   cambia nunca, y no al nombre, que se edita desde el panel.

   Para las fotos, `Carta.ponerFoto(img, producto.foto)`, y
   `https://res.cloudinary.com` en `img-src`.

El QR de cada mesa abre la página con `?sucursal=<slug>`. El negocio **no** se
puede cambiar desde la dirección, a propósito.

`GET /menu` es público y se puede leer desde cualquier dominio; todo lo demás
solo desde los de `ORIGENES_PERMITIDOS`.
