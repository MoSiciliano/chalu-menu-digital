import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CategoriasService } from '../../core/categorias.service';
import { Categoria, Recorrido } from '../../core/models';
import { NegociosService } from '../../core/negocios.service';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1>Categorías</h1>
    <p class="ayuda">
      El orden decide en qué parte de la carta aparece cada una. "Grupo" agrupa
      varias categorías bajo un mismo título visible (ej. "Pastelería y
      laminados" agrupa Cookies, Tortas, Laminados, Salado y Pan).
    </p>

    <table>
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Slug</th>
          <th>Recorrido</th>
          <th>Grupo</th>
          <th>Orden</th>
          <th>Aviso de disponibilidad</th>
          <th>Activa</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        @for (cat of categorias(); track cat.id) {
          <tr>
            <td><input [(ngModel)]="cat.nombre" (change)="guardar(cat)" /></td>
            <td><input [(ngModel)]="cat.slug" (change)="guardar(cat)" /></td>
            <td>
              <select [(ngModel)]="cat.recorrido" (change)="guardar(cat)">
                <option [ngValue]="null">—</option>
                <option value="para_comer">Para comer</option>
                <option value="para_tomar_algo">Para tomar algo</option>
              </select>
            </td>
            <td><input [(ngModel)]="cat.grupo" (change)="guardar(cat)" /></td>
            <td class="col-angosta">
              <input type="number" [(ngModel)]="cat.orden" (change)="guardar(cat)" />
            </td>
            <td>
              <input
                [(ngModel)]="cat.avisoDisponibilidad"
                (change)="guardar(cat)"
                placeholder="ej: tibias, hasta agotar stock…"
              />
            </td>
            <td class="col-angosta">
              <input type="checkbox" [(ngModel)]="cat.activa" (change)="guardar(cat)" />
            </td>
            <td>
              <button class="peligro" (click)="eliminar(cat)">Borrar</button>
            </td>
          </tr>
        }
      </tbody>
    </table>

    <h2>Agregar categoría</h2>
    <form class="form-nueva" (ngSubmit)="crear()">
      <input [(ngModel)]="nueva.nombre" name="nombre" placeholder="Nombre" required />
      <input [(ngModel)]="nueva.slug" name="slug" placeholder="slug-sin-espacios" required />
      <select [(ngModel)]="nueva.recorrido" name="recorrido">
        <option [ngValue]="null">— recorrido —</option>
        <option value="para_comer">Para comer</option>
        <option value="para_tomar_algo">Para tomar algo</option>
      </select>
      <input [(ngModel)]="nueva.grupo" name="grupo" placeholder="Grupo (opcional)" />
      <button class="primario" type="submit">+ Agregar</button>
    </form>
  `,
  styles: [
    `
      .ayuda {
        max-width: 640px;
        opacity: 0.8;
        font-size: 0.88rem;
      }
      input,
      select {
        width: 100%;
      }
      .col-angosta {
        width: 70px;
      }
      .form-nueva {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 10px;
      }
      .form-nueva input,
      .form-nueva select {
        width: auto;
      }
    `,
  ],
})
export class CategoriasComponent implements OnInit {
  categorias = signal<Categoria[]>([]);
  negocioId = '';
  nueva: { nombre: string; slug: string; recorrido: Recorrido | null; grupo: string } = {
    nombre: '',
    slug: '',
    recorrido: null,
    grupo: '',
  };

  constructor(
    private readonly categoriasService: CategoriasService,
    private readonly negociosService: NegociosService,
  ) {}

  ngOnInit() {
    this.negociosService.findAll().subscribe((negocios) => {
      this.negocioId = negocios[0]?.id ?? '';
    });
    this.cargar();
  }

  cargar() {
    this.categoriasService
      .findAll()
      .subscribe((cats) => this.categorias.set(cats.sort((a, b) => a.orden - b.orden)));
  }

  guardar(cat: Categoria) {
    this.categoriasService
      .update(cat.id, {
        nombre: cat.nombre,
        slug: cat.slug,
        recorrido: cat.recorrido,
        grupo: cat.grupo,
        orden: Number(cat.orden),
        avisoDisponibilidad: cat.avisoDisponibilidad,
        activa: cat.activa,
      })
      .subscribe();
  }

  crear() {
    if (!this.negocioId) {
      alert('Todavía no cargó el negocio, esperá un segundo e intentá de nuevo.');
      return;
    }
    this.categoriasService
      .create({ ...this.nueva, negocioId: this.negocioId })
      .subscribe(() => {
        this.nueva = { nombre: '', slug: '', recorrido: null, grupo: '' };
        this.cargar();
      });
  }

  eliminar(cat: Categoria) {
    if (!confirm(`¿Borrar "${cat.nombre}" y todos sus productos?`)) return;
    this.categoriasService.remove(cat.id).subscribe(() => this.cargar());
  }
}
