import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, explicar } from '../core/api';
import { achicarFoto } from '../core/achicar-foto';
import { Avisos } from '../core/avisos';
import { escribirImporte, leerImporte, pesos } from '../core/importes';
import { Categoria, DIAS, Foto, Producto, ReglaDisponibilidad } from '../core/models';

const CAMPOS_PRECIO = ['precio', 'precioS', 'precioM', 'precioL'] as const;
type CampoPrecio = (typeof CAMPOS_PRECIO)[number];

interface Borrador {
  nombre: string;
  descripcion: string;
  categoriaId: string;
  porTamano: boolean;
  importes: Record<CampoPrecio, string>;
  disponibilidad: ReglaDisponibilidad;
  dias: Record<string, boolean>;
  notaDisponibilidad: string;
  activo: boolean;
}

@Component({
  standalone: true,
  imports: [FormsModule, NgTemplateOutlet],
  templateUrl: './productos.component.html',
  styles: `
    .filtros { display: grid; gap: 12px 16px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); align-items: end; }
    section { display: grid; gap: 8px; }
    .foto { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; }
    .foto img { width: 112px; height: 84px; object-fit: cover; border-radius: 6px; background: var(--linea); }
    .foto label { position: relative; overflow: hidden; }
    .foto label input { inset: 0; width: 1px; min-width: 0; padding: 0; }
    .foto label:focus-within { outline: 2px solid var(--wine); outline-offset: 2px; }
    .foto label.ocupado { opacity: .55; pointer-events: none; }
    .precio { flex: none; text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
    .precio .marca { font-weight: 600; }
    @media (max-width: 600px) {
      .renglon { flex-wrap: wrap; }
      .renglon .datos { flex-basis: 100%; }
      .precio { flex: 1; text-align: left; }
    }
  `,
})
export class ProductosComponent implements OnInit {
  private readonly api = inject(Api);
  private readonly avisos = inject(Avisos);

  readonly dias = DIAS;
  readonly categorias = signal<Categoria[]>([]);
  readonly productos = signal<Producto[] | null>(null);
  readonly error = signal('');
  readonly busqueda = signal('');
  readonly categoria = signal('');
  readonly soloSinConfirmar = signal(false);

  /** null = nada abierto. 'nuevo' = alta. */
  readonly abierto = signal<string | null>(null);
  readonly guardando = signal(false);
  readonly subiendo = signal(false);
  readonly errorFoto = signal('');
  readonly errorFormulario = signal('');
  borrador!: Borrador;

  readonly sinConfirmar = computed(() => this.productos()?.filter((p) => !p.precioConfirmado).length ?? 0);
  readonly grupos = computed(() => {
    const buscado = this.busqueda().trim().toLowerCase();
    return this.categorias()
      .filter((c) => !this.categoria() || c.id === this.categoria())
      .map((c) => ({
        ...c,
        filas: (this.productos() ?? []).filter((p) =>
          p.categoriaId === c.id && p.nombre.toLowerCase().includes(buscado) && (!this.soloSinConfirmar() || !p.precioConfirmado)),
      }))
      .filter((c) => c.filas.length);
  });

  ngOnInit() {
    this.cargar();
  }

  async cargar() {
    this.error.set('');
    try {
      const [categorias, productos] = await Promise.all([this.api.leer<Categoria[]>('/categorias'), this.api.leer<Producto[]>('/productos')]);
      this.categorias.set(categorias);
      this.productos.set(productos);
    } catch (e) {
      this.error.set(explicar(e));
    }
  }

  tienePrecio(p: Producto): boolean {
    return CAMPOS_PRECIO.some((c) => p[c] !== null) || !!p.preciosSinEtiquetar?.length;
  }

  tieneFotoSubida(p: Producto): boolean {
    return !!p.foto?.url.startsWith('https://');
  }

  precioEnTexto(p: Producto): string {
    if (p.precio !== null) return pesos(p.precio);
    const tamanos = (['S', 'M', 'L'] as const).flatMap((t) => { const v = p[`precio${t}`]; return v === null ? [] : [`${t}\u00a0${pesos(v)}`]; });
    return tamanos.join(' · ') || (p.preciosSinEtiquetar ?? []).map(pesos).join(' / ');
  }

  abrir(p?: Producto) {
    this.errorFoto.set('');
    this.errorFormulario.set('');
    this.borrador = {
      nombre: p?.nombre ?? '',
      descripcion: p?.descripcion ?? '',
      categoriaId: p?.categoriaId ?? (this.categoria() || this.categorias()[0]?.id),
      porTamano: !!p && p.precio === null && !!(p.precioS ?? p.precioM ?? p.precioL),
      importes: {
        precio: escribirImporte(p?.precio ?? null),
        precioS: escribirImporte(p?.precioS ?? null),
        precioM: escribirImporte(p?.precioM ?? null),
        precioL: escribirImporte(p?.precioL ?? null),
      },
      disponibilidad: p?.disponibilidad ?? 'siempre',
      dias: Object.fromEntries((p?.diasDisponibles ?? []).map((d) => [d, true])),
      notaDisponibilidad: p?.notaDisponibilidad ?? '',
      activo: p?.activo ?? true,
    };
    this.abierto.set(p?.id ?? 'nuevo');
  }

  async guardar(p?: Producto) {
    const b = this.borrador;
    if (!b.nombre.trim()) return this.errorFormulario.set('Falta el nombre.');

    const datos: Record<string, unknown> = {
      nombre: b.nombre.trim(),
      descripcion: b.descripcion.trim(),
      categoriaId: b.categoriaId,
      disponibilidad: b.disponibilidad,
      notaDisponibilidad: b.notaDisponibilidad.trim(),
      activo: b.activo,
    };

    for (const campo of CAMPOS_PRECIO) {
      const corresponde = (campo !== 'precio') === b.porTamano;
      const valor = corresponde ? leerImporte(b.importes[campo]) : null;
      if (valor === undefined) return this.errorFormulario.set('Revisá el precio: va en números, por ejemplo 7.900');
      const actual = p?.[campo] ?? null;
      // Solo viaja lo que cambió: mandar un precio lo da por confirmado.
      if (valor === null ? actual !== null : actual === null || Number(valor) !== Number(actual)) datos[campo] = valor;
    }

    const dias = DIAS.filter((d) => b.dias[d.valor]).map((d) => d.valor);
    if (b.disponibilidad === 'dias_especificos') {
      if (!dias.length) return this.errorFormulario.set('Elegí al menos un día.');
      datos['diasDisponibles'] = dias;
    } else if (p?.diasDisponibles) {
      datos['diasDisponibles'] = null;
    }

    this.guardando.set(true);
    this.errorFormulario.set('');
    try {
      await (p ? this.api.cambiar(`/productos/${p.id}`, datos) : this.api.crear('/productos', datos));
      this.abierto.set(null);
      this.avisos.bien('Guardado');
      await this.cargar();
    } catch (e) {
      this.errorFormulario.set(explicar(e));
    } finally {
      this.guardando.set(false);
    }
  }

  /** Se guarda sola, sin tocar "Guardar". */
  async subirFoto(p: Producto, campo: HTMLInputElement) {
    const archivo = campo.files?.[0];
    campo.value = ''; // para poder elegir la misma de nuevo
    if (!archivo) return;
    await this.cambiarFoto(p, 'Foto guardada', async () => {
      const foto = await achicarFoto(archivo);
      if (!foto) {
        this.errorFoto.set('No pudimos leer esa foto. Probá con una JPG o PNG.');
        return null;
      }
      const datos = new FormData();
      datos.append('foto', foto, 'foto.jpg');
      return this.api.crear<{ foto: Foto | null }>(`/productos/${p.id}/foto`, datos);
    });
  }

  async quitarFoto(p: Producto) {
    if (!confirm(`¿Quitar la foto de "${p.nombre}"?`)) return;
    await this.cambiarFoto(p, 'Foto quitada', () => this.api.borrar<{ foto: Foto | null }>(`/productos/${p.id}/foto`));
  }

  private async cambiarFoto(p: Producto, aviso: string, hacer: () => Promise<{ foto: Foto | null } | null>) {
    this.subiendo.set(true);
    this.errorFoto.set('');
    try {
      const r = await hacer();
      if (!r) return;
      this.productos.update((l) => l && l.map((x) => (x.id === p.id ? { ...x, foto: r.foto } : x)));
      this.avisos.bien(aviso);
    } catch (e) {
      this.errorFoto.set(explicar(e));
    } finally {
      this.subiendo.set(false);
    }
  }

  async confirmar(p: Producto) {
    try {
      await this.api.cambiar(`/productos/${p.id}`, { precioConfirmado: true });
      this.productos.update((l) => l && l.map((x) => (x.id === p.id ? { ...x, precioConfirmado: true } : x)));
      this.avisos.bien('Precio confirmado');
    } catch (e) {
      this.avisos.mal(explicar(e));
    }
  }

  async borrar(p: Producto) {
    if (!confirm(`¿Borrar "${p.nombre}" para siempre?\n\nSi solo querés que no se vea, destildá "Se muestra en la carta".`)) return;
    try {
      await this.api.borrar(`/productos/${p.id}`);
      this.abierto.set(null);
      this.avisos.bien('Borrado');
      await this.cargar();
    } catch (e) {
      this.errorFormulario.set(explicar(e));
    }
  }
}
