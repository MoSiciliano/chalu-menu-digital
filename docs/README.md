# Contexto del proyecto

Estos documentos son la fuente de verdad del proyecto. Viven en el Project
"chalu" de claude.ai y se exportan acá para que cualquier sesión de Claude Code
(o cualquier persona) los tenga al lado del código.

**Regla de fuente de verdad:** se trabaja y se decide en el Project de claude.ai.
Esta carpeta es un snapshot con fecha. Si editás acá, avisá, o van a divergir.

| Archivo | Qué es | Estado |
|---|---|---|
| `sistema-visual.md` | Tokens, tipografía, formas, movimiento, decisiones de producto de F0 | exportado 28/12 — con aviso: los tokens reales mandan desde el site v35.2 |
| `alcance-contratado-chalu.md` | **El contrato.** Los dos presupuestos que Lucía recibió, qué se prometió y qué falta construir | pendiente de exportar |
| `contexto-chalu.md` | Doc raíz: cliente, contenido real del menú con precios, principios de diseño, navegación, fases, preguntas abiertas | pendiente de exportar |
| `modelo-comercial-producto.md` | Cómo se vende esto a otras cafeterías: posicionamiento, escenas, precios, planes | pendiente de exportar |
| `propuesta-nueva-direccion.md` | Histórico: dirección de arte, plantillas de composición, comportamiento de personajes | pendiente de exportar |

## Cómo completar el export

Desde claude.ai, Project "chalu" → cada doc → copiar su contenido a un archivo
con el mismo nombre en esta carpeta. Son copiar y pegar, sin editar nada.

## Lo que el loop de build necesita saber ya

Mientras falte el export, esto es lo mínimo imprescindible:

- **Cliente:** Chálu Pastelería y Café. Dos locales: Defensa 670 (San Telmo) y
  Brandsen 5861 (Wilde). Martes a domingo, 7:30 a 20 hs. IG `@chalu.pasteleria`.
- **Qué es:** carta digital mobile-first a la que se entra por QR en la mesa.
  No es e-commerce: sin carrito, sin pedidos, sin pagos.
- **Diseño:** ya aprobado por la clienta. Vive en
  `chalu-menu-digital.jocosebud2.chatgpt.site` (v35.2). **No se rediseña.**
  Se reconstruye idéntico y se verifica píxel contra píxel.
- **Reglas duras del proyecto:**
  1. No inventar datos de marca ni precios. Lo que falta se marca visible.
  2. Mobile-first a 390px, siempre.
  3. Primera pantalla visible en menos de 2 segundos en 4G.
  4. Datos separados de la vista: los productos vienen de la API, nunca escritos
     a mano en el HTML.
  5. Si algo no funciona, se rehace. No se explica por qué falla.
- **Precios:** muchos vienen del site viejo y pueden estar desactualizados. Se
  cargan como **último valor conocido**, con `precioConfirmado` y
  `precioActualizadoEn`, nunca como verdad.
- **Disponibilidad:** un producto agotado **no desaparece** de la carta — se
  marca de forma prolija. La regla de disponibilidad es compartida entre
  sucursales; el "se agotó hoy" es por sucursal.
- **Fotos:** las actuales son provisorias. Las reales las manda Lucía. El
  Character Kit y las fotos originales están en la compu de Morena, en
  `Documentos/Morena/chalu/`.
