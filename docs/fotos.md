# Fotos — Cloudinary, plan gratis (decidido el 30/12)

Está todo construido y sin ninguna foto cargada. Faltan solo las claves.

## Activarlo

1. Crear la cuenta en cloudinary.com.
2. Copiar de *Settings → API Keys* las tres `CLOUDINARY_*` de
   `backend/.env.example` al `backend/.env` (y, al publicar, a las variables del
   alojamiento). **No van por chat, ni al repo, ni al panel.**
3. `cd backend && npm run probar-fotos`: sube un punto, lo pide y lo borra.
4. En *Settings → Security*, activar **Strict transformations**. La carta usa
   direcciones firmadas y sigue andando; un extraño ya no puede gastar el cupo
   pidiendo otras medidas. Repetir el paso 3.

## Cómo funciona

- **Subir:** Productos → Editar → Foto. El panel la achica a 1600 px y le saca
  los datos ocultos (la ubicación, por ejemplo). El backend controla permiso,
  peso (8 MB) y que sea de verdad JPG, PNG o WebP; firma y la manda a Cloudinary.
- **Quién:** dueña y encargada, solo en productos de su negocio. La tablet, no.
- **Dónde:** una carpeta por negocio, `<slug>/<id al azar>`. La base guarda solo
  esa referencia (`productos.fotoPublicId`).
- **Ver:** `f_auto`, `q_auto` y tres anchos (400, 700 y 1000). El celu baja uno
  solo, y recién cuando la foto está por verse.
- **Borrar o cambiar** la foto, el producto o la categoría la borra también de
  Cloudinary. Al quitarla vuelve la ilustrativa, si había.

## Dónde se ven en la carta de Chálu

El diseño aprobado muestra foto por producto en Tortas, Laminados, Dulce de
cocina, De mostrador, Almuerzos y De cocina. En bebidas, cookies, pan y
desayunos se guarda, pero la carta no tiene dónde ponerla.

## Cupo

25 créditos por mes, compartidos: 1 crédito = 1 GB de tráfico, 1 GB guardado o
1.000 conversiones (según sitios de terceros; confirmarlo en la cuenta).
Estimado: 85 fotos × 3 anchos × 2 o 3 formatos son menos de un crédito, una
sola vez. El tráfico es lo que hay que mirar: a unos 50 KB por foto, 1 GB son
unas 20.000 fotos vistas. El cupo es **uno solo para todos los negocios**.
