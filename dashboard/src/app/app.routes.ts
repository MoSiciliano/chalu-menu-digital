import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/layout/layout.component').then((m) => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'categorias', pathMatch: 'full' },
      {
        path: 'categorias',
        loadComponent: () =>
          import('./features/categorias/categorias.component').then(
            (m) => m.CategoriasComponent,
          ),
      },
      {
        path: 'productos',
        loadComponent: () =>
          import('./features/productos/productos.component').then(
            (m) => m.ProductosComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
