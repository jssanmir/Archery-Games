import { inject } from '@angular/core';
import { type CanActivateFn, Router, type Routes } from '@angular/router';
import { Cuenta } from './archerytrack/cuenta.service';
import type { Clave } from './i18n/traductor';

/** Los retos van por ArcheryTrack: hace falta cuenta. */
const conCuenta: CanActivateFn = () => (inject(Cuenta).usuario() ? true : inject(Router).parseUrl('/entrar'));
const sinCuenta: CanActivateFn = () => (inject(Cuenta).usuario() ? inject(Router).parseUrl('/') : true);

/** Los títulos son claves de traducción (los traduce `TituloTraducido`). */
const titulo = (clave: Clave): string => clave;

export const routes: Routes = [
  { path: 'entrar', canActivate: [sinCuenta], title: titulo('titulos.entrar'), loadComponent: () => import('./pantallas/entrar/entrar').then((m) => m.Entrar) },
  { path: '', pathMatch: 'full', canActivate: [conCuenta], loadComponent: () => import('./pantallas/inicio/inicio').then((m) => m.Inicio) },
  { path: 'nuevo/:juego', canActivate: [conCuenta], title: titulo('titulos.nuevo'), loadComponent: () => import('./pantallas/nuevo/nuevo').then((m) => m.Nuevo) },
  { path: 'reglas/:juego', title: titulo('titulos.reglas'), loadComponent: () => import('./reglas/reglas-pantalla').then((m) => m.ReglasPantalla) },
  { path: 'unirse', canActivate: [conCuenta], title: titulo('titulos.unirse'), loadComponent: () => import('./pantallas/unirse/unirse').then((m) => m.Unirse) },
  { path: 'reto/:codigo', canActivate: [conCuenta], title: titulo('titulos.reto'), loadComponent: () => import('./pantallas/reto/reto').then((m) => m.RetoPantalla) },
  { path: '**', redirectTo: '' },
];
