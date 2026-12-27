import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Negocio } from './models';

@Injectable({ providedIn: 'root' })
export class NegociosService {
  constructor(private readonly http: HttpClient) {}

  findAll() {
    return this.http.get<Negocio[]>(`${environment.apiBase}/negocios`);
  }

  update(id: string, dto: Partial<Negocio>) {
    return this.http.patch<Negocio>(`${environment.apiBase}/negocios/${id}`, dto);
  }
}
