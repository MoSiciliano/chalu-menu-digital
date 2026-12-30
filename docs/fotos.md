# Dónde alojar las fotos — propuesta, sin decidir (30/12)

**Recomendación: Cloudflare R2 con dominio propio, y las medidas generadas al
subir la foto.** Nada de esto está construido.

| | Gratis | Problema |
|---|---|---|
| **Cloudflare R2** | 10 GB, 10 millones de lecturas/mes, sin cobro por transferencia | hay que cargar un medio de pago y tener el dominio en Cloudflare |
| Cloudinary | 25 créditos/mes, compartidos entre espacio, tráfico y conversiones | el tráfico gasta el cupo: un mes bueno puede cortar las fotos. Lo pago arranca cerca de USD 100/mes |
| Supabase Storage | 1 GB y 5 GB de tráfico/mes | un proyecto gratis se pausa tras una semana sin uso |
| Junto al menú (como hoy) | sí | cada foto nueva exige publicar el sitio: Lucía no puede subirlas |

Precios tomados de sitios de terceros, no de las páginas oficiales:
confirmarlos antes de contratar.

## Por qué es lo más rápido

1. Al subir, el backend la convierte **una sola vez** a WebP en dos anchos
   (480 y 960 px). El celu baja unos 30–60 KB (estimado) y nadie espera una conversión.
2. El nombre sale del contenido (`a1b2c3-480.webp`): se guarda para siempre en
   el celu y en la red de Cloudflare. Una foto cambiada tiene nombre nuevo.
3. La carta ya pide cada foto recién cuando hace falta.

Cuenta: 85 productos × 2 medidas × 60 KB ≈ 10 MB por cliente. El límite
gratis alcanza para cientos de cartas.

Seguridad de la carga: ver el punto "Carga de fotos" en `seguridad.md`.
