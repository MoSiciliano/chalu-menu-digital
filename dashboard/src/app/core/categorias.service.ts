import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Categoria } from './models';

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  constructor(private readonly http: HttpClient) {}

  private get base() {
    return `${environment.apiBase}/categorias`;
  }

  findAll() {
    return this.http.get<Categoria[]>(this.base);
  }

  create(dto: Partial<Categoria>) {
    return this.http.post<Categoria>(this.base, dto);
  }

  update(id: string, dto: Partial<Categoria>) {
    return this.http.patch<Categoria>(`${this.base}/${id}`, dto);
  }

  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
