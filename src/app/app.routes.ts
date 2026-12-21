import { inject } from '@angular/core';
import { type CanActivateFn, Router, type Routes } from '@angular/router';
import { Cuenta } from './archerytrack/cuenta.service';

/** Los retos van por ArcheryTrack: hace falta cuenta. */
const conCuenta: CanActivateFn = () => (inject(Cuenta).usuario() ? true : inject(Router).parseUrl('/entrar'));
const sinCuenta: CanActivateFn = () => (inject(Cuenta).usuario() ? inject(Router).parseUrl('/') : true);

export const routes: Routes = [
  { path: 'entrar', canActivate: [sinCuenta], title: 'Entrar · Archery Games', loadComponent: () => import('./pantallas/entrar/entrar').then((m) => m.Entrar) },
  { path: '', pathMatch: 'full', canActivate: [conCuenta], title: 'Archery Games', loadComponent: () => import('./pantallas/inicio/inicio').then((m) => m.Inicio) },
  { path: 'nuevo/:juego', canActivate: [conCuenta], title: 'Nuevo reto · Archery Games', loadComponent: () => import('./pantallas/nuevo/nuevo').then((m) => m.Nuevo) },
  { path: 'reglas/:juego', title: 'Reglas · Archery Games', loadComponent: () => import('./reglas/reglas-pantalla').then((m) => m.ReglasPantalla) },
  { path: 'unirse', canActivate: [conCuenta], title: 'Unirse · Archery Games', loadComponent: () => import('./pantallas/unirse/unirse').then((m) => m.Unirse) },
  { path: 'reto/:codigo', canActivate: [conCuenta], title: 'Reto · Archery Games', loadComponent: () => import('./pantallas/reto/reto').then((m) => m.RetoPantalla) },
  { path: '**', redirectTo: '' },
];
