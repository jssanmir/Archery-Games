import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AvisoActualizacionComponente } from './actualizacion/aviso-actualizacion';
import { Actualizacion } from './actualizacion/actualizacion.service';
import { Cuenta } from './archerytrack/cuenta.service';
import { Push } from './archerytrack/push.service';
import { Sincronizacion } from './archerytrack/sincronizacion.service';
import { TPipe } from './i18n/t.pipe';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, AvisoActualizacionComponente, TPipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly cuenta = inject(Cuenta);
  protected readonly sincronizacion = inject(Sincronizacion);
  private readonly router = inject(Router);
  private readonly actualizacion = inject(Actualizacion);
  private readonly push = inject(Push);

  constructor() {
    const conSesion = !!this.cuenta.usuario();
    void this.cuenta.comprobar().then(() => {
      // ArcheryTrack ha rechazado la sesión: hay que volver a entrar
      if (conSesion && !this.cuenta.usuario()) void this.router.navigateByUrl('/entrar');
      void this.sincronizacion.procesar();
      // Avisos de los retos con la app cerrada (solo si ya dio permiso: se pide al crear o unirse a un reto)
      void this.push.iniciar();
    });
    // ¿Hay versión nueva en Google Play? (solo en la app Android)
    void this.actualizacion.comprobar(true);
  }

  protected salir(): void {
    this.push.darDeBaja();
    this.cuenta.salir();
    void this.router.navigateByUrl('/entrar');
  }
}
