# Verificación visual

El menú es una reconstrucción del site v35.2 que la clienta ya aprobó.
**El criterio no es "parecido": es idéntico.**

```bash
npm install          # una sola vez
npm test             # la carta contra la API real (backend compilado y Postgres andando)
bash verificar.sh <carpeta-del-menu> <carpeta-de-salida> 8899
node diff.js <baseline> <salida>
```

El baseline son las 16 capturas a 390px que están en
`Documentos/Morena/chalu/referencia-visual/`. `diff.js` sale con código 0
solo si da 0 píxeles distintos y 0 diferencias de estilo computado, así
que sirve como check antes de cada commit del menú.

Después de cada costura de datos, correr esto. Si da distinto de cero,
algo se movió.

Si no tenés a mano las capturas de Morena, el baseline sirve igual sacándolo
del último commit bueno: capturá esa versión, capturá la tuya y comparalas.

Las capturas usan siempre `carta-aprobada.json`, para comparar el dibujo y no los
datos del día. `backend/test/menu.test.js` controla que sea lo que devuelve la API.
Si cambia el contenido del seed: `ACTUALIZAR_CARTA=1 node --test test/menu.test.js`.
