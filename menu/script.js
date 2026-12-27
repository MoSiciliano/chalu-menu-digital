// Menú digital de Chálu — esqueleto mobile-first.
// Todo el contenido sale de la API (/menu), nada está escrito a mano acá:
// así el día de mañana Morena carga/edita todo desde el dashboard sin
// tocar este archivo.

// Cambiar esto por la URL real del backend una vez deployado.
const API_BASE = window.CHALU_API_BASE || 'http://localhost:3000';

const formateadorPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

function formatearPrecio(valor) {
  if (valor === null || valor === undefined) return null;
  return formateadorPrecio.format(Number(valor));
}

function textoPrecio(producto) {
  if (producto.precioPendiente || (!producto.precio && !producto.precioS && !producto.precioM && !producto.precioL)) {
    return { texto: 'Precio pendiente', pendiente: true };
  }
  if (producto.precio) {
    return { texto: formatearPrecio(producto.precio), pendiente: false };
  }
  // Tamaños S/M/L: mostrar los que existan.
  const partes = [];
  if (producto.precioS) partes.push(`S ${formatearPrecio(producto.precioS)}`);
  if (producto.precioM) partes.push(`M ${formatearPrecio(producto.precioM)}`);
  if (producto.precioL) partes.push(`L ${formatearPrecio(producto.precioL)}`);
  return { texto: partes.join(' · '), pendiente: partes.length === 0 };
}

function crearProductoEl(producto) {
  const tpl = document.getElementById('tpl-producto');
  const li = tpl.content.firstElementChild.cloneNode(true);

  li.querySelector('.producto__nombre').textContent = producto.nombre;
  if (producto.descripcion) {
    li.querySelector('.producto__descripcion').textContent = producto.descripcion;
  }

  const { texto, pendiente } = textoPrecio(producto);
  const precioEl = li.querySelector('.producto__precio');
  precioEl.textContent = texto;
  precioEl.classList.toggle('producto__precio--pendiente', pendiente);

  if (producto.notaDisponibilidad) {
    li.querySelector('.producto__nota').textContent = producto.notaDisponibilidad;
  }

  const fotoEl = li.querySelector('.producto__foto');
  if (producto.tieneFotoReal && producto.fotoUrl) {
    const img = document.createElement('img');
    img.src = producto.fotoUrl;
    img.alt = producto.nombre;
    img.loading = 'lazy';
    img.decoding = 'async';
    fotoEl.appendChild(img);
  } else {
    // Placeholder explícito — ver styles.css .producto__foto--placeholder.
    // Deliberadamente NO es una foto genérica: es un bloque con la
    // textura de marca para que se note que es un lugar a completar,
    // no un error de carga.
    fotoEl.classList.add('producto__foto--placeholder');
    fotoEl.setAttribute('title', 'Foto pendiente');
  }

  if (!producto.disponibleHoy) {
    li.classList.add('producto--no-disponible-hoy');
  }

  return li;
}

function crearCategoriaEl(categoria) {
  const tpl = document.getElementById('tpl-categoria');
  const art = tpl.content.firstElementChild.cloneNode(true);
  art.id = `cat-${categoria.slug}`;
  art.querySelector('.categoria__titulo').textContent = categoria.nombre;
  if (categoria.avisoDisponibilidad) {
    art.querySelector('.categoria__aviso').textContent = categoria.avisoDisponibilidad;
  }
  const ul = art.querySelector('.categoria__productos');
  categoria.productos.forEach((producto) => {
    ul.appendChild(crearProductoEl(producto));
  });
  return art;
}

function slugificar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function agruparPorGrupo(categorias) {
  const grupos = new Map();
  categorias.forEach((categoria) => {
    const clave = categoria.grupo || 'Otros';
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave).push(categoria);
  });
  return grupos;
}

function renderizarMenu(data, recorridoPrimero) {
  const contenido = document.getElementById('contenido-menu');
  const indice = document.getElementById('indice');
  contenido.innerHTML = '';
  indice.innerHTML = '';

  // Entrada bifurcada: ordena qué mitad (Para comer / Para tomar algo)
  // aparece primero, sin eliminar la otra — decisión ya tomada y
  // documentada en contexto-chalu.md §3bis/§6.
  const categorias = [...data.categorias].sort((a, b) => {
    if (recorridoPrimero && a.recorrido !== b.recorrido) {
      if (a.recorrido === recorridoPrimero) return -1;
      if (b.recorrido === recorridoPrimero) return 1;
    }
    return 0;
  });

  const grupos = agruparPorGrupo(categorias);

  grupos.forEach((categoriasDelGrupo, nombreGrupo) => {
    const tpl = document.getElementById('tpl-grupo');
    const seccion = tpl.content.firstElementChild.cloneNode(true);
    seccion.id = `grupo-${slugificar(nombreGrupo)}`;
    if (nombreGrupo === 'Pastelería y laminados') {
      seccion.classList.add('grupo--pasteleria');
    }
    seccion.querySelector('.grupo__titulo').textContent = nombreGrupo;
    const contCategorias = seccion.querySelector('.grupo__categorias');
    categoriasDelGrupo.forEach((categoria) => {
      contCategorias.appendChild(crearCategoriaEl(categoria));
    });
    contenido.appendChild(seccion);

    const link = document.createElement('a');
    link.href = `#${seccion.id}`;
    link.textContent = nombreGrupo;
    indice.appendChild(link);
  });

  observarEntradaDeCategorias();
}

// Cada categoría anima su título una sola vez, la primera vez que entra
// en viewport — ver §2/§4 de contexto-chalu.md ("movimiento como parte
// de la composición, no agregado posterior", límite de momentos con
// animación). Sin scroll-jacking, sin librerías.
function observarEntradaDeCategorias() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.categoria').forEach((el) => el.classList.add('categoria--visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('categoria--visible');
          observer.unobserve(entrada.target);
        }
      });
    },
    { threshold: 0.2 },
  );
  document.querySelectorAll('.categoria').forEach((el) => observer.observe(el));
}

async function cargarMenu() {
  const cargando = document.getElementById('cargando');
  try {
    const resp = await fetch(`${API_BASE}/menu`);
    if (!resp.ok) throw new Error(`API respondió ${resp.status}`);
    const data = await resp.json();

    cargando.remove();
    document.getElementById('encabezado-ubicacion').textContent = data.negocio.direccion || '';
    document.getElementById('encabezado-horario').textContent = data.negocio.horario || '';
    document.getElementById('pie-direccion').textContent = data.negocio.direccion || '';
    document.getElementById('pie-instagram').textContent = data.negocio.instagram || '';

    renderizarMenu(data, null);

    document.querySelectorAll('.bifurcacion__boton').forEach((boton) => {
      boton.addEventListener('click', () => {
        document
          .querySelectorAll('.bifurcacion__boton')
          .forEach((b) => b.classList.toggle('activo', b === boton));
        renderizarMenu(data, boton.dataset.recorrido);
        document.getElementById('contenido-menu').scrollIntoView({ behavior: 'smooth' });
      });
    });
  } catch (err) {
    cargando.textContent = 'No pudimos cargar la carta. Probá de nuevo en un rato.';
    // eslint-disable-next-line no-console
    console.error(err);
  }
}

cargarMenu();
