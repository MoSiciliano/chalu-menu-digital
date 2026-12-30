# Panel de Chálu

Angular 22 (Node 22.22.3 o más nuevo). Usa la API de `../backend`.

```bash
npm install
npm start        # http://localhost:4200, contra la API en :3000
npm run e2e      # navegador real contra la API real, con un negocio descartable
npm run build    # producción
```

`npm run e2e` necesita el backend compilado (`cd ../backend && npm run build`),
la base andando y Playwright instalado.

| Pantalla | Quién la ve |
|---|---|
| Disponibilidad | todos. Para la tablet es la única, y solo de su local |
| Productos, Combos, Categorías, Locales | dueña y encargada |
| Aumentar precios, Accesos | dueña |

Ocultar una pantalla es comodidad: el permiso lo revisa la API en cada pedido.

**Antes de publicar:** poner la dirección de la API en
`src/environments/environment.prod.ts` y el dominio del panel en
`ORIGENES_PERMITIDOS` del backend.

**Instalarlo en la tablet:** abrir el panel en Chrome, menú, "Agregar a la
pantalla principal". Necesita https.
