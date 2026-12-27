import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

const TOKEN_KEY = 'chalu_dashboard_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // signal en vez de un BehaviorSubject: alcanza para este tamaño de app
  // y es más simple de leer en los templates.
  readonly logueado = signal<boolean>(!!localStorage.getItem(TOKEN_KEY));

  constructor(private readonly http: HttpClient) {}

  async login(email: string, password: string): Promise<void> {
    const resp = await firstValueFrom(
      this.http.post<{ accessToken: string }>(`${environment.apiBase}/auth/login`, {
        email,
        password,
      }),
    );
    localStorage.setItem(TOKEN_KEY, resp.accessToken);
    this.logueado.set(true);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.logueado.set(false);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }
}
