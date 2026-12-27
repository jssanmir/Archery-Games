import { type ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { TitleStrategy, provideRouter, withInMemoryScrolling, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { Cuenta } from './archerytrack/cuenta.service';
import { I18n } from './i18n/i18n.service';
import { TituloTraducido } from './i18n/titulo-traducido';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }), withComponentInputBinding()),
    provideAppInitializer(() => inject(I18n).iniciar()),
    provideAppInitializer(() => inject(Cuenta).restaurar()),
    { provide: TitleStrategy, useExisting: TituloTraducido },
  ],
};
