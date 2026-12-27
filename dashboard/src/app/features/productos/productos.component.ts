import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CategoriasService } from '../../core/categorias.service';
import { Categoria, Disponibilidad, Producto } from '../../core/models';
import { ProductosService } from '../../core/productos.service';

interface ProductoEditable extends Producto {
  diasDisponiblesTexto: string;
}

// El backend guarda precios como numeric(10,2), que viaja como string
// "17000.00". Para editar es más cómodo ver "17000" — si de verdad hay
// centavos (ej. "17000.50") se respetan.
function limpiarNumero(valor?: string | null): string | null | undefined {
  if (valor === null || valor === undefined) return valor;
  return valor.endsWith('.00') ? valor.slice(0, -3) : valor;
}

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1>Productos</h1>

    <label class="filtro">
      Categoría:
      <select [(ngModel)]="categoriaSeleccionada" (change)="cargar()">
        <option value="">Todas</option>
        @for (cat of categorias(); track cat.id) {
          <option [value]="cat.id">{{ cat.nombre }}</option>
        }
      </select>
    </label>

    <div class="tabla-scroll">
    <table>
      <colgroup>
        <col style="width: 190px" />
        <col style="width: 200px" />
        <col style="width: 76px" />
        <col style="width: 64px" />
        <col style="width: 64px" />
        <col style="width: 64px" />
        <col style="width: 54px" />
        <col style="width: 150px" />
        <col style="width: 130px" />
        <col style="width: 170px" />
        <col style="width: 170px" />
        <col style="width: 54px" />
        <col style="width: 54px" />
        <col style="width: 70px" />
      </colgroup>
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Descripción</th>
          <th>Precio</th>
          <th>S</th>
          <th>M</th>
          <th>L</th>
          <th title="Precio pendiente">¿Pend.?</th>
          <th>Disponibilidad</th>
          <th>Días (si aplica)</th>
          <th>Nota</th>
          <th>Foto URL</th>
          <th title="Tiene foto real">¿Foto?</th>
          <th>Activo</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (p of productos(); track p.id) {
          <tr [class.inactivo]="!p.activo">
            <td><input [(ngModel)]="p.nombre" (change)="guardar(p)" /></td>
            <td><input [(ngModel)]="p.descripcion" (change)="guardar(p)" /></td>
            <td class="col-precio"><input [(ngModel)]="p.precio" (change)="guardar(p)" /></td>
            <td class="col-precio"><input [(ngModel)]="p.precioS" (change)="guardar(p)" /></td>
            <td class="col-precio"><input [(ngModel)]="p.precioM" (change)="guardar(p)" /></td>
            <td class="col-precio"><input [(ngModel)]="p.precioL" (change)="guardar(p)" /></td>
            <td class="col-angosta">
              <input type="checkbox" [(ngModel)]="p.precioPendiente" (change)="guardar(p)" />
            </td>
            <td>
              <select [(ngModel)]="p.disponibilidad" (change)="guardar(p)">
                <option value="siempre">Siempre</option>
                <option value="dias_especificos">Días específicos</option>
                <option value="variable_stock">Variable (stock del día)</option>
              </select>
            </td>
            <td>
              <input
                [(ngModel)]="p.diasDisponiblesTexto"
                (change)="guardar(p)"
                [placeholder]="p.disponibilidad === 'dias_especificos' ? 'jueves,viernes' : '—'"
                [disabled]="p.disponibilidad !== 'dias_especificos'"
              />
            </td>
            <td><input [(ngModel)]="p.notaDisponibilidad" (change)="guardar(p)" /></td>
            <td><input [(ngModel)]="p.fotoUrl" (change)="guardar(p)" /></td>
            <td class="col-angosta">
              <input type="checkbox" [(ngModel)]="p.tieneFotoReal" (change)="guardar(p)" />
            </td>
            <td class="col-angosta">
              <input type="checkbox" [(ngModel)]="p.activo" (change)="guardar(p)" />
            </td>
            <td>
              <button class="peligro" (click)="eliminar(p)">Borrar</button>
            </td>
          </tr>
        }
      </tbody>
    </table>
    </div>

    <h2>Agregar producto</h2>
    <form class="form-nueva" (ngSubmit)="crear()">
      <select [(ngModel)]="nuevo.categoriaId" name="categoriaId" required>
        <option value="" disabled selected>Categoría</option>
        @for (cat of categorias(); track cat.id) {
          <option [value]="cat.id">{{ cat.nombre }}</option>
        }
      </select>
      <input [(ngModel)]="nuevo.nombre" name="nombre" placeholder="Nombre" required />
      <input [(ngModel)]="nuevo.precio" name="precio" placeholder="Precio (o dejar vacío)" />
      <button class="primario" type="submit">+ Agregar</button>
    </form>
    <p class="ayuda">
      Si todavía no tenés el precio real, dejalo vacío y tildá "Precio pendiente" en la
      fila una vez creado — el menú público va a mostrar "Precio pendiente" en vez de
      inventar un número.
    </p>
  `,
  styles: [
    `
      .tabla-scroll {
        overflow-x: auto;
        max-width: 100%;
        border: 1px solid var(--arena);
        border-radius: 8px;
      }
      table {
        font-size: 0.8rem;
        table-layout: fixed;
        min-width: 1200px;
      }
      td, th {
        overflow: hidden;
      }
      input,
      select {
        width: 100%;
        box-sizing: border-box;
        font-size: 0.78rem;
        padding: 6px 7px;
      }
      input:disabled {
        background: var(--crema);
        opacity: 0.6;
      }
      .col-angosta {
        text-align: center;
      }
      .col-angosta input[type="checkbox"] {
        width: auto;
      }
      .inactivo {
        opacity: 0.5;
      }
      .filtro {
        display: inline-flex;
        gap: 8px;
        align-items: center;
        margin-bottom: 14px;
        font-weight: 700;
      }
      .filtro select {
        width: auto;
      }
      .form-nueva {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .form-nueva input,
      .form-nueva select {
        width: auto;
      }
      .ayuda {
        max-width: 640px;
        opacity: 0.8;
        font-size: 0.85rem;
      }
    `,
  ],
})
export class ProductosComponent implements OnInit {
  categorias = signal<Categoria[]>([]);
  productos = signal<ProductoEditable[]>([]);
  categoriaSeleccionada = '';
  nuevo: { categoriaId: string; nombre: string; precio: string } = {
    categoriaId: '',
    nombre: '',
    precio: '',
  };

  constructor(
    private readonly productosService: ProductosService,
    private readonly categoriasService: CategoriasService,
  ) {}

  ngOnInit() {
    this.categoriasService
      .findAll()
      .subscribe((cats) => this.categorias.set(cats.sort((a, b) => a.orden - b.orden)));
    this.cargar();
  }

  cargar() {
    this.productosService.findAll(this.categoriaSeleccionada || undefined).subscribe((prods) => {
      this.productos.set(
        prods
          .sort((a, b) => a.orden - b.orden)
          .map((p) => ({
            ...p,
            precio: limpiarNumero(p.precio),
            precioS: limpiarNumero(p.precioS),
            precioM: limpiarNumero(p.precioM),
            precioL: limpiarNumero(p.precioL),
            diasDisponiblesTexto: (p.diasDisponibles ?? []).join(','),
          })),
      );
    });
  }

  guardar(p: ProductoEditable) {
    const diasDisponibles =
      p.disponibilidad === 'dias_especificos'
        ? p.diasDisponiblesTexto
            .split(',')
            .map((d) => d.trim().toLowerCase())
            .filter(Boolean)
        : undefined;

    this.productosService
      .update(p.id, {
        nombre: p.nombre,
        descripcion: p.descripcion,
        precio: p.precio || undefined,
        precioS: p.precioS || undefined,
        precioM: p.precioM || undefined,
        precioL: p.precioL || undefined,
        precioPendiente: p.precioPendiente,
        disponibilidad: p.disponibilidad as Disponibilidad,
        diasDisponibles,
        notaDisponibilidad: p.notaDisponibilidad,
        fotoUrl: p.fotoUrl,
        tieneFotoReal: p.tieneFotoReal,
        activo: p.activo,
      })
      .subscribe();
  }

  crear() {
    if (!this.nuevo.categoriaId) {
      alert('Elegí una categoría.');
      return;
    }
    this.productosService
      .create({
        categoriaId: this.nuevo.categoriaId,
        nombre: this.nuevo.nombre,
        precio: this.nuevo.precio || undefined,
        precioPendiente: !this.nuevo.precio,
      })
      .subscribe(() => {
        this.nuevo = { categoriaId: this.nuevo.categoriaId, nombre: '', precio: '' };
        this.cargar();
      });
  }

  eliminar(p: Producto) {
    if (!confirm(`¿Borrar "${p.nombre}"?`)) return;
    this.productosService.remove(p.id).subscribe(() => this.cargar());
  }
}
