import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from '../categorias/categoria.entity';
import { diaDeHoy } from '../common/dias-semana';
import { Negocio } from '../negocios/negocio.entity';
import { Producto } from '../productos/producto.entity';

export interface ProductoPublico {
  id: string;
  nombre: string;
  descripcion?: string;
  precio: string | null;
  precioS: string | null;
  precioM: string | null;
  precioL: string | null;
  precioPendiente: boolean;
  notaDisponibilidad?: string;
  disponibleHoy: boolean;
  fotoUrl: string | null;
  tieneFotoReal: boolean;
}

export interface CategoriaPublica {
  id: string;
  nombre: string;
  slug: string;
  recorrido: string | null;
  grupo: string | null;
  avisoDisponibilidad?: string;
  productos: ProductoPublico[];
}

// Endpoint público, SIN login: lo consume el menú que ve el cliente
// sentado en la mesa. Separado a propósito de /categorias y /productos
// (que son del dashboard) para no mezclar superficie de administración
// con la pública, y para poder calcular acá cosas que el dashboard no
// necesita (disponibleHoy).
@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Negocio)
    private readonly negociosRepo: Repository<Negocio>,
    @InjectRepository(Categoria)
    private readonly categoriasRepo: Repository<Categoria>,
  ) {}

  async getMenu(slugNegocio?: string): Promise<{
    negocio: Pick<Negocio, 'nombre' | 'slug' | 'instagram' | 'direccion' | 'horario'>;
    categorias: CategoriaPublica[];
  }> {
    const negocio = slugNegocio
      ? await this.negociosRepo.findOne({ where: { slug: slugNegocio } })
      : await this.negociosRepo.findOne({ where: {} }); // v1: un solo negocio

    if (!negocio) {
      throw new NotFoundException('No encontré el negocio pedido');
    }

    const categorias = await this.categoriasRepo.find({
      where: { negocioId: negocio.id, activa: true },
      relations: { productos: true },
      order: { orden: 'ASC' },
    });

    const hoy = diaDeHoy();

    return {
      negocio: {
        nombre: negocio.nombre,
        slug: negocio.slug,
        instagram: negocio.instagram,
        direccion: negocio.direccion,
        horario: negocio.horario,
      },
      categorias: categorias.map((categoria) => ({
        id: categoria.id,
        nombre: categoria.nombre,
        slug: categoria.slug,
        recorrido: categoria.recorrido ?? null,
        grupo: categoria.grupo ?? null,
        avisoDisponibilidad: categoria.avisoDisponibilidad,
        productos: categoria.productos
          .filter((producto) => producto.activo)
          .sort((a, b) => a.orden - b.orden)
          .map((producto) => this.aProductoPublico(producto, hoy)),
      })),
    };
  }

  private aProductoPublico(producto: Producto, hoy: string): ProductoPublico {
    const disponibleHoy =
      producto.disponibilidad !== 'dias_especificos' ||
      !producto.diasDisponibles ||
      producto.diasDisponibles.includes(hoy as never);

    return {
      id: producto.id,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio ?? null,
      precioS: producto.precioS ?? null,
      precioM: producto.precioM ?? null,
      precioL: producto.precioL ?? null,
      precioPendiente: producto.precioPendiente,
      notaDisponibilidad: producto.notaDisponibilidad,
      disponibleHoy,
      fotoUrl: producto.tieneFotoReal ? producto.fotoUrl ?? null : null,
      tieneFotoReal: producto.tieneFotoReal,
    };
  }
}
