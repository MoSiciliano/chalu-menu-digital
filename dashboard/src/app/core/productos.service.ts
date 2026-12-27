import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Producto } from './models';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  constructor(private readonly http: HttpClient) {}

  private get base() {
    return `${environment.apiBase}/productos`;
  }

  findAll(categoriaId?: string) {
    const params: Record<string, string> = categoriaId ? { categoriaId } : {};
    return this.http.get<Producto[]>(this.base, { params });
  }

  create(dto: Partial<Producto>) {
    return this.http.post<Producto>(this.base, dto);
  }

  update(id: string, dto: Partial<Producto>) {
    return this.http.patch<Producto>(`${this.base}/${id}`, dto);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
