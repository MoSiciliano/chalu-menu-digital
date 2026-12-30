import { Routes } from '@angular/router';
import { conSesion, soloRoles } from './core/sesion.guard';

// Los guards acá son comodidad: quien manda es la API, que revisa el rol en cada pedido.
const gestion = soloRoles('duena', 'encargada');

export const routes: Routes = [
  { path: 'entrar', loadComponent: () => import('./pantallas/entrar.component').then((m) => m.EntrarComponent) },
  {
    path: '',
    canActivate: [conSesion],
    loadComponent: () => import('./pantallas/marco.component').then((m) => m.MarcoComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pantallas/disponibilidad.component').then((m) => m.DisponibilidadComponent) },
      { path: 'productos', canActivate: [gestion], loadComponent: () => import('./pantallas/productos.component').then((m) => m.ProductosComponent) },
      { path: 'aumento', canActivate: [soloRoles('duena')], loadComponent: () => import('./pantallas/aumento.component').then((m) => m.AumentoComponent) },
      { path: 'combos', canActivate: [gestion], loadComponent: () => import('./pantallas/combos.component').then((m) => m.CombosComponent) },
      { path: 'categorias', canActivate: [gestion], loadComponent: () => import('./pantallas/categorias.component').then((m) => m.CategoriasComponent) },
      { path: 'locales', canActivate: [gestion], loadComponent: () => import('./pantallas/locales.component').then((m) => m.LocalesComponent) },
      { path: 'accesos', canActivate: [soloRoles('duena')], loadComponent: () => import('./pantallas/accesos.component').then((m) => m.AccesosComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
