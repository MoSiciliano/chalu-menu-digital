import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { Categoria, Recorrido } from '../categorias/categoria.entity';
import { Combo } from '../combos/combo.entity';
import { aSlug } from '../common/slug';
import { DiaSemana } from '../common/dias-semana';
import { Disponibilidad, Producto } from '../productos/producto.entity';

/** Los importes del JSON son centavos enteros. */
interface ProductoJson {
  nombre: string;
  descripcion: string | null;
  orden: number;
  precios: Record<'unico' | 'S' | 'M' | 'L', number | null>;
  preciosSinEtiquetar: number[] | null;
  precioPendiente: boolean;
  disponibilidad: Disponibilidad;
  diasDisponibles: DiaSemana[] | null;
  notaDisponibilidad: string | null;
  foto: { archivo: string; alt: string; esFotoReal: boolean | null; posicion: string | null } | null;
}
interface CategoriaJson {
  nombre: string;
  slug: string;
  recorrido: Recorrido | null;
  grupo: string | null;
  orden: number;
  avisoDisponibilidad: string | null;
  productos: ProductoJson[];
}
interface ComboJson {
  nombre: string;
  slug: string;
  descripcion: string | null;
  precio: number | null;
  desdeHora: string | null;
  hastaHora: string | null;
  items: { textoLibre: string; cantidad: number }[];
}

const aPesos = (centavos: number | null): string | null => (centavos === null ? null : (centavos / 100).toFixed(2));

/**
 * Carga la carta real en un negocio. Solo agrega lo que falta: si Lucía ya
 * tocó algo desde el panel, correr esto de nuevo no se lo pisa.
 *
 * Los precios salieron del sitio anterior: entran como último valor conocido,
 * nunca como confirmados.
 */
export async function cargarContenido(ds: DataSource, negocioId: string): Promise<{ productos: number; combos: number }> {
  const contenido: { categorias: CategoriaJson[]; combos: ComboJson[] } = JSON.parse(
    readFileSync(join(__dirname, '../../src/seed/contenido-chalu.json'), 'utf8'),
  );
  const total = { productos: 0, combos: 0 };

  // Todo o nada: una carta a medio cargar es peor que ninguna.
  await ds.transaction(async (tx) => {
    const categorias = tx.getRepository(Categoria);
    const productos = tx.getRepository(Producto);
    const combos = tx.getRepository(Combo);

    for (const c of contenido.categorias) {
      let categoria = await categorias.findOne({ where: { slug: c.slug, negocio: { id: negocioId } } });
      categoria ??= await categorias.save(
        categorias.create({
          nombre: c.nombre,
          slug: c.slug,
          recorrido: c.recorrido,
          grupo: c.grupo ?? undefined,
          orden: c.orden,
          avisoDisponibilidad: c.avisoDisponibilidad ?? undefined,
          negocio: { id: negocioId },
        }),
      );

      const yaEstan = new Set((await productos.findBy({ categoriaId: categoria.id })).map((p) => p.nombre));
      const nuevos = c.productos.filter((p) => !yaEstan.has(p.nombre));
      await productos.save(
        nuevos.map((p) =>
          productos.create({
            nombre: p.nombre,
            clave: aSlug(p.nombre),
            descripcion: p.descripcion ?? undefined,
            orden: p.orden,
            precio: aPesos(p.precios.unico),
            precioS: aPesos(p.precios.S),
            precioM: aPesos(p.precios.M),
            precioL: aPesos(p.precios.L),
            preciosSinEtiquetar: p.preciosSinEtiquetar?.map((n) => String(n / 100)) ?? null,
            precioPendiente: p.precioPendiente,
            precioConfirmado: false,
            disponibilidad: p.disponibilidad,
            diasDisponibles: p.diasDisponibles,
            notaDisponibilidad: p.notaDisponibilidad ?? undefined,
            fotoUrl: p.foto?.archivo,
            fotoAlt: p.foto?.alt,
            fotoPosicion: p.foto?.posicion ?? undefined,
            tieneFotoReal: p.foto?.esFotoReal === true,
            categoriaId: categoria.id,
          }),
        ),
      );
      total.productos += nuevos.length;
    }

    for (const c of contenido.combos) {
      if (await combos.existsBy({ slug: c.slug, negocio: { id: negocioId } })) continue;
      await combos.save(
        combos.create({
          nombre: c.nombre,
          slug: c.slug,
          descripcion: c.descripcion ?? undefined,
          precio: c.precio === null ? undefined : c.precio / 100,
          precioPendiente: c.precio === null,
          desdeHora: c.desdeHora ?? undefined,
          hastaHora: c.hastaHora ?? undefined,
          negocio: { id: negocioId },
          items: c.items.map((i, orden) => ({ textoLibre: i.textoLibre, cantidad: i.cantidad, orden })),
        }),
      );
      total.combos++;
    }
  });
  return total;
}
