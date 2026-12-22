import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AvisoActualizacionComponente } from './actualizacion/aviso-actualizacion';
import { Actualizacion } from './actualizacion/actualizacion.service';
import { Cuenta } from './archerytrack/cuenta.service';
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

  constructor() {
    void this.cuenta.comprobar().then(() => this.sincronizacion.procesar());
    // ¿Hay versión nueva en Google Play? (solo en la app Android)
    void this.actualizacion.comprobar(true);
  }

  protected salir(): void {
    this.cuenta.salir();
    void this.router.navigateByUrl('/entrar');
  }
}
