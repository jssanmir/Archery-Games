/**
 * En iOS la app se sirve desde `capacitor://localhost`, un origen que el CORS de ArcheryTrack no
 * admite (en Android es https://localhost, que sí). Para no depender de eso, en iOS las llamadas
 * al API van por el HTTP nativo de Capacitor (`CapacitorHttp`), que no pasa por CORS.
 */
import { Capacitor, CapacitorHttp, type HttpOptions, type HttpResponse } from '@capacitor/core';
import { ESPERA_MS, type Fetch } from './api';

/** Lo que se usa de CapacitorHttp (aparte para poder sustituirlo en los tests). */
export type PeticionNativa = (opciones: HttpOptions) => Promise<HttpResponse>;

/** Un `fetch` mínimo (método, cabeceras y cuerpo JSON) sobre el HTTP nativo. */
export function fetchNativo(peticion: PeticionNativa = (o) => CapacitorHttp.request(o)): Fetch {
  return async (url, init = {}) => {
    const headers: Record<string, string> = {};
    new Headers(init.headers).forEach((v, k) => (headers[k] = v));
    const cuerpo = typeof init.body === 'string' ? init.body : undefined;
    const json = /application\/json/i.test(headers['content-type'] ?? '');
    const r = await peticion({
      url,
      method: init.method ?? 'GET',
      headers,
      data: cuerpo === undefined ? undefined : json ? JSON.parse(cuerpo) : cuerpo,
      responseType: 'text',
      // Por defecto iOS espera 10 minutos, y las peticiones perdidas ocupan las conexiones
      connectTimeout: ESPERA_MS,
      readTimeout: ESPERA_MS,
    });
    // CapacitorHttp ya convierte las respuestas JSON en objeto: se vuelven a texto para `Response`
    const texto = r.data == null ? '' : typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
    const sinCuerpo = r.status === 204 || r.status === 205 || r.status === 304;
    return new Response(sinCuerpo ? null : texto, { status: r.status, headers: r.headers });
  };
}

/** `fetch` del navegador, salvo en la app iOS. */
export function fetchDeLaPlataforma(): Fetch {
  if (Capacitor.getPlatform() === 'ios') return fetchNativo();
  return (u, i) => fetch(u, i);
}
