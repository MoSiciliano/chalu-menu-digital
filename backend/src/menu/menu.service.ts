import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Negocio } from '../negocios/negocio.entity';
import { Categoria } from '../categorias/categoria.entity';
import { Combo } from '../combos/combo.entity';
import { DisponibilidadSucursal } from '../productos/disponibilidad-sucursal.entity';
import { Producto } from '../productos/producto.entity';
import { Sucursal } from '../sucursales/sucursal.entity';
import { aSlug } from '../common/slug';
import { DIAS_SEMANA, DiaSemana } from '../common/dias-semana';
import {
  CategoriaPublica, ComboPublico, MenuPublico, MotivoNoDisponible, ProductoPublico,
} from './menu.types';

/**
 * El endpoint público: lo que ve el cliente al escanear el QR de la mesa.
 * Sin login, sin cookies, sin estado.
 *
 * Arma la carta de UNA sucursal: el catálogo es compartido entre locales,
 * pero lo que se agotó es de cada uno.
 */
@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Negocio) private readonly negocios: Repository<Negocio>,
    @InjectRepository(Categoria) private readonly categorias: Repository<Categoria>,
    @InjectRepository(Combo) private readonly combos: Repository<Combo>,
    @InjectRepository(Sucursal) private readonly sucursales: Repository<Sucursal>,
    @InjectRepository(DisponibilidadSucursal) private readonly disponibilidad: Repository<DisponibilidadSucursal>,
  ) {}

  async getMenu(slugNegocio: string, slugSucursal?: string): Promise<MenuPublico> {
    const negocio = await this.negocios.findOne({ where: { slug: slugNegocio } });
    if (!negocio) throw new NotFoundException('No encontramos ese local');

    const sucursal = slugSucursal
      ? await this.sucursales.findOne({ where: { slug: slugSucursal, negocio: { id: negocio.id }, activa: true } })
      : null;
    if (slugSucursal && !sucursal) throw new NotFoundException('No encontramos esa sucursal');

    const agotadosHoy = sucursal ? await this.agotadosDe(sucursal.id) : new Set<string>();
    const hoy = this.diaDeHoy(negocio.zonaHoraria);
    const minutosAhora = this.minutosDeAhora(negocio.zonaHoraria);

    const categorias = await this.categorias.find({
      where: { negocio: { id: negocio.id }, activa: true },
      relations: { productos: true },
      order: { orden: 'ASC' },
    });

    const combos = await this.combos.find({
      where: { negocio: { id: negocio.id }, activo: true },
      relations: { items: { producto: true } },
      order: { orden: 'ASC' },
    });

    return {
      negocio: { nombre: negocio.nombre, slug: negocio.slug, instagram: negocio.instagram ?? null },
      sucursal: sucursal
        ? { id: sucursal.id, nombre: sucursal.nombre, slug: sucursal.slug, direccion: sucursal.direccion ?? null, horario: sucursal.horario ?? null }
        : null,
      generadoEn: new Date().toISOString(),
      categorias: categorias.map((c) => this.aCategoriaPublica(c, agotadosHoy, hoy)),
      combos: combos.map((c) => this.aComboPublico(c, hoy, minutosAhora)),
    };
  }

  private async agotadosDe(sucursalId: string): Promise<Set<string>> {
    const filas = await this.disponibilidad.find({
      where: { sucursal: { id: sucursalId }, agotado: true },
      relations: { producto: true },
    });
    return new Set(filas.map((f) => f.producto.id));
  }

  private aCategoriaPublica(c: Categoria, agotados: Set<string>, hoy: DiaSemana): CategoriaPublica {
    return {
      id: c.id,
      nombre: c.nombre,
      slug: c.slug,
      recorrido: c.recorrido ?? null,
      grupo: c.grupo ?? null,
      avisoDisponibilidad: c.avisoDisponibilidad ?? null,
      productos: (c.productos ?? [])
        .filter((p) => p.activo)
        .sort((a, b) => a.orden - b.orden)
        .map((p) => this.aProductoPublico(p, agotados, hoy)),
    };
  }

  private aProductoPublico(p: Producto, agotados: Set<string>, hoy: DiaSemana): ProductoPublico {
    const motivo = this.motivoNoDisponible(p, agotados, hoy);
    return {
      id: p.id,
      clave: p.clave ?? aSlug(p.nombre),
      nombre: p.nombre,
      descripcion: p.descripcion ?? null,
      precios: {
        unico: this.aCentavos(p.precio),
        S: this.aCentavos(p.precioS),
        M: this.aCentavos(p.precioM),
        L: this.aCentavos(p.precioL),
        sinEtiquetar: p.preciosSinEtiquetar?.length ? p.preciosSinEtiquetar.map((v) => Math.round(Number(v) * 100)) : null,
        pendiente: p.precioPendiente || this.sinNingunPrecio(p),
      },
      foto: p.fotoUrl
        ? { url: p.fotoUrl, alt: p.fotoAlt ?? p.nombre, posicion: p.fotoPosicion ?? null, ilustrativa: !p.tieneFotoReal }
        : null,
      disponible: motivo === null,
      motivoNoDisponible: motivo,
      vuelve: motivo === 'otro_dia' ? this.proximoDia(p.diasDisponibles ?? [], hoy) : null,
      notaDisponibilidad: p.notaDisponibilidad ?? null,
      diasDisponibles: p.diasDisponibles ?? null,
    };
  }

  /** null = está disponible. Nunca filtra: solo explica. */
  private motivoNoDisponible(p: Producto, agotados: Set<string>, hoy: DiaSemana): MotivoNoDisponible | null {
    if (agotados.has(p.id)) return 'agotado_hoy';
    if (p.disponibilidad === 'dias_especificos') {
      const dias = p.diasDisponibles ?? [];
      return dias.includes(hoy) ? null : 'otro_dia';
    }
    return null;
  }

  private proximoDia(dias: DiaSemana[], hoy: DiaSemana): DiaSemana | null {
    const desde = DIAS_SEMANA.indexOf(hoy);
    const semana = [1, 2, 3, 4, 5, 6].map((n) => DIAS_SEMANA[(desde + n) % 7]);
    return semana.find((d) => dias.includes(d)) ?? null;
  }

  private aComboPublico(c: Combo, hoy: DiaSemana, minutosAhora: number): ComboPublico {
    const franja = c.desdeHora && c.hastaHora ? { desde: c.desdeHora, hasta: c.hastaHora } : null;
    const diaOk = !c.diasDisponibles?.length || c.diasDisponibles.includes(hoy);
    const horaOk = !franja || this.dentroDeFranja(minutosAhora, franja.desde, franja.hasta);

    return {
      id: c.id,
      nombre: c.nombre,
      slug: c.slug,
      descripcion: c.descripcion ?? null,
      precio: this.aCentavos(c.precio as any),
      precioPendiente: c.precioPendiente,
      franja,
      diasDisponibles: c.diasDisponibles?.length ? c.diasDisponibles : null,
      enFranjaAhora: diaOk && horaOk,
      items: (c.items ?? [])
        .sort((a, b) => a.orden - b.orden)
        .map((i) => ({ nombre: i.producto?.nombre ?? i.textoLibre ?? '', cantidad: i.cantidad })),
    };
  }

  private dentroDeFranja(minutos: number, desde: string, hasta: string): boolean {
    const [hd, md] = desde.split(':').map(Number);
    const [hh, mh] = hasta.split(':').map(Number);
    return minutos >= hd * 60 + md && minutos < hh * 60 + mh;
  }

  /** Postgres devuelve numeric como string. Lo pasamos a centavos enteros. */
  private aCentavos(valor: string | number | null | undefined): number | null {
    if (valor === null || valor === undefined) return null;
    const n = typeof valor === 'number' ? valor : Number(valor);
    return Number.isFinite(n) ? Math.round(n * 100) : null;
  }

  private sinNingunPrecio(p: Producto): boolean {
    return !p.precio && !p.precioS && !p.precioM && !p.precioL && !p.preciosSinEtiquetar?.length;
  }

  private diaDeHoy(zona: string): DiaSemana {
    const nombre = new Intl.DateTimeFormat('en-US', { timeZone: zona, weekday: 'long' })
      .format(new Date()).toLowerCase();
    const mapa: Record<string, DiaSemana> = {
      sunday: 'domingo', monday: 'lunes', tuesday: 'martes', wednesday: 'miercoles',
      thursday: 'jueves', friday: 'viernes', saturday: 'sabado',
    };
    return mapa[nombre] ?? DIAS_SEMANA[new Date().getDay()];
  }

  private minutosDeAhora(zona: string): number {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hour12: false });
    const [h, m] = fmt.format(new Date()).split(':').map(Number);
    return h * 60 + m;
  }
}
