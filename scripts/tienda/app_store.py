#!/usr/bin/env python3
"""(Copiado de ArcheryTrack, scripts/tiendas/app_store.py, con el bundle ID de Archery Games.)
Envía a revisión de la App Store una compilación ya subida a App Store Connect (API oficial).

Pasos: espera a que Apple procese la compilación, prepara la versión de la App Store (la crea o reutiliza
la que esté en preparación), le asigna la compilación, pone las «Novedades» en cada idioma que tenga la
ficha y la envía a revisión. Con --simular solo consulta y cuenta lo que haría.

    app_store.py --version 1.0.140 --build 140 --novedades docs/google-play/novedades-v115.txt \\
                 [--lanzamiento manual|automatico] [--simular]

Credenciales en variables de entorno: APP_STORE_CONNECT_KEY_ID, APP_STORE_CONNECT_ISSUER_ID y
APP_STORE_CONNECT_KEY_FILE (ruta del AuthKey_XXXX.p8). Necesita PyJWT y cryptography.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import novedades  # noqa: E402

API = 'https://api.appstoreconnect.apple.com'
BUNDLE_ID = 'com.archerytrack.games'

# Estados de una versión de la App Store en los que todavía se puede editar y enviar
EDITABLES = {'PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED',
             'INVALID_BINARY'}
# Estados en los que hay una versión en marcha y Apple no deja preparar otra
EN_MARCHA = {'WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'PENDING_APPLE_RELEASE',
             'PROCESSING_FOR_DISTRIBUTION', 'WAITING_FOR_EXPORT_COMPLIANCE', 'ACCEPTED'}
LANZAMIENTO = {'manual': 'MANUAL', 'automatico': 'AFTER_APPROVAL'}


class ErrorApi(Exception):
    def __init__(self, estado: int, detalle: str):
        super().__init__(f'HTTP {estado}: {detalle}')
        self.estado = estado


def aviso(nivel: str, texto: str) -> None:
    """Mensaje con el formato de anotaciones de GitHub Actions (notice, warning, error)."""
    print(f'::{nivel}::{texto}', flush=True)


class Api:
    """Cliente mínimo de la API de App Store Connect, con token JWT ES256 renovado cada 15 minutos."""

    def __init__(self, key_id: str, issuer_id: str, clave_pem: str):
        self.key_id, self.issuer_id, self.clave_pem = key_id, issuer_id, clave_pem
        self._token, self._caduca = None, 0.0

    def token(self) -> str:
        import jwt  # PyJWT, solo hace falta al hablar con Apple de verdad
        ahora = time.time()
        if not self._token or ahora > self._caduca:
            self._token = jwt.encode(
                {'iss': self.issuer_id, 'iat': int(ahora), 'exp': int(ahora) + 1200, 'aud': 'appstoreconnect-v1'},
                self.clave_pem, algorithm='ES256', headers={'kid': self.key_id, 'typ': 'JWT'})
            self._caduca = ahora + 900
        return self._token

    def peticion(self, metodo: str, ruta: str, cuerpo: dict | None = None, params: dict | None = None) -> dict:
        url = API + ruta + ('?' + urllib.parse.urlencode(params) if params else '')
        datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
        req = urllib.request.Request(url, data=datos, method=metodo, headers={
            'Authorization': f'Bearer {self.token()}', 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                texto = r.read()
        except urllib.error.HTTPError as e:
            texto = e.read().decode(errors='replace')
            try:
                errores = json.loads(texto).get('errors', [])
                texto = '; '.join(f"{x.get('title', '')}: {x.get('detail', '')}" for x in errores) or texto
            except ValueError:
                pass
            raise ErrorApi(e.code, texto) from None
        return json.loads(texto) if texto else {}


def _estado(version: dict) -> str:
    a = version['attributes']
    return a.get('appVersionState') or a.get('appStoreState') or ''


def buscar_app(api: Api, bundle_id: str) -> str:
    datos = api.peticion('GET', '/v1/apps', params={'filter[bundleId]': bundle_id, 'limit': 1})['data']
    if not datos:
        raise SystemExit(f'::error::No hay ninguna app con el identificador {bundle_id} en App Store Connect')
    return datos[0]['id']


def esperar_build(api: Api, app_id: str, build: str, espera_max: int, intervalo: int, dormir=time.sleep) -> dict:
    """Espera a que Apple termine de procesar la compilación (suele tardar entre 5 y 30 minutos)."""
    limite = time.monotonic() + espera_max
    while True:
        datos = api.peticion('GET', '/v1/builds', params={
            'filter[app]': app_id, 'filter[version]': build,
            'filter[preReleaseVersion.platform]': 'IOS', 'limit': 1})['data']
        estado = datos[0]['attributes'].get('processingState') if datos else 'NO_APARECE'
        if estado == 'VALID':
            return datos[0]
        if estado in ('FAILED', 'INVALID'):
            raise SystemExit(f'::error::Apple marcó la compilación {build} como {estado}: revisa el correo de App Store Connect')
        if time.monotonic() > limite:
            raise SystemExit(f'::error::La compilación {build} sigue en {estado} tras {espera_max // 60} minutos. '
                             'Vuelve a lanzar el workflow con destino «app-store-ya-subida» cuando aparezca en TestFlight.')
        print(f'Compilación {build}: {estado}; nueva consulta en {intervalo} s', flush=True)
        dormir(intervalo)


def preparar_version(api: Api, app_id: str, version: str, lanzamiento: str, simular: bool) -> str | None:
    """Id de la versión de la App Store que se va a enviar (creada o reutilizada)."""
    versiones = api.peticion('GET', f'/v1/apps/{app_id}/appStoreVersions',
                             params={'filter[platform]': 'IOS', 'limit': 50})['data']
    for v in versiones:
        if _estado(v) in EN_MARCHA:
            raise SystemExit(f"::error::La versión {v['attributes']['versionString']} está en {_estado(v)}: "
                             'Apple no deja enviar otra hasta que salga o se retire de revisión.')
    editable = next((v for v in versiones if _estado(v) in EDITABLES), None)
    atributos = {'versionString': version, 'releaseType': LANZAMIENTO[lanzamiento]}
    if editable:
        anterior = editable['attributes']['versionString']
        print(f'Se reutiliza la versión en preparación {anterior} ({_estado(editable)}) como {version}')
        if not simular:
            api.peticion('PATCH', f"/v1/appStoreVersions/{editable['id']}", {'data': {
                'type': 'appStoreVersions', 'id': editable['id'], 'attributes': atributos}})
        return editable['id']
    print(f'Se crea la versión {version} en la App Store')
    if simular:
        return None
    creada = api.peticion('POST', '/v1/appStoreVersions', {'data': {
        'type': 'appStoreVersions', 'attributes': {'platform': 'IOS', **atributos},
        'relationships': {'app': {'data': {'type': 'apps', 'id': app_id}}}}})
    return creada['data']['id']


def poner_novedades(api: Api, version_id: str, notas: dict[str, str], simular: bool) -> None:
    """«Novedades de esta versión» en cada idioma de la ficha; los que no tengan texto llevan el inglés."""
    locs = api.peticion('GET', f'/v1/appStoreVersions/{version_id}/appStoreVersionLocalizations',
                        params={'limit': 50})['data']
    for loc in locs:
        locale = loc['attributes']['locale']
        texto = novedades.para_app_store(notas, locale) or novedades.para_app_store(notas, 'en-US')
        if not texto:
            aviso('warning', f'Sin novedades para {locale}')
            continue
        print(f'Novedades en {locale}: {texto.splitlines()[0]}…')
        if simular:
            continue
        try:
            api.peticion('PATCH', f"/v1/appStoreVersionLocalizations/{loc['id']}", {'data': {
                'type': 'appStoreVersionLocalizations', 'id': loc['id'], 'attributes': {'whatsNew': texto}}})
        except ErrorApi as e:
            # La primera versión de una app no admite «Novedades»
            if e.estado != 409:
                raise
            aviso('warning', f'App Store Connect no acepta las novedades en {locale}: {e}')


def enviar(api: Api, app_id: str, version_id: str) -> None:
    """Añade la versión a un envío a revisión (el abierto, si lo hay) y lo envía."""
    abiertos = api.peticion('GET', '/v1/reviewSubmissions', params={
        'filter[app]': app_id, 'filter[platform]': 'IOS', 'filter[state]': 'READY_FOR_REVIEW', 'limit': 1})['data']
    if abiertos:
        envio_id = abiertos[0]['id']
    else:
        envio_id = api.peticion('POST', '/v1/reviewSubmissions', {'data': {
            'type': 'reviewSubmissions', 'attributes': {'platform': 'IOS'},
            'relationships': {'app': {'data': {'type': 'apps', 'id': app_id}}}}})['data']['id']
    try:
        api.peticion('POST', '/v1/reviewSubmissionItems', {'data': {
            'type': 'reviewSubmissionItems', 'relationships': {
                'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': envio_id}},
                'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': version_id}}}}})
    except ErrorApi as e:
        # 409 si la versión ya estaba en ese envío; si falta algo, lo dirá Apple al enviarlo
        if e.estado != 409:
            raise
        aviso('warning', f'La versión ya estaba en el envío a revisión o falta algo: {e}')
    api.peticion('PATCH', f'/v1/reviewSubmissions/{envio_id}', {'data': {
        'type': 'reviewSubmissions', 'id': envio_id, 'attributes': {'submitted': True}}})


def publicar(api: Api, version: str, build: str, notas: dict[str, str], lanzamiento: str = 'manual',
             simular: bool = False, espera_max: int = 3600, intervalo: int = 30, dormir=time.sleep,
             bundle_id: str = BUNDLE_ID) -> None:
    app_id = buscar_app(api, bundle_id)
    compilacion = esperar_build(api, app_id, build, espera_max, intervalo, dormir)
    version_id = preparar_version(api, app_id, version, lanzamiento, simular)
    if simular:
        if version_id:
            poner_novedades(api, version_id, notas, simular=True)
        aviso('notice', f'Simulación: se enviaría {version} ({build}) a revisión; no se ha cambiado nada.')
        return
    api.peticion('PATCH', f'/v1/appStoreVersions/{version_id}/relationships/build',
                 {'data': {'type': 'builds', 'id': compilacion['id']}})
    poner_novedades(api, version_id, notas, simular=False)
    enviar(api, app_id, version_id)
    cuando = 'cuando la apruebe Apple' if lanzamiento == 'automatico' else 'cuando pulses «Publicar esta versión» tras la aprobación'
    aviso('notice', f'Enviada a revisión la versión {version} ({build}). Saldrá en la App Store {cuando}.')


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--version', required=True, help='versión visible, p. ej. 1.0.140')
    parser.add_argument('--build', required=True, help='número de compilación, p. ej. 140')
    parser.add_argument('--novedades', required=True, help='fichero novedades-vNNN.txt')
    parser.add_argument('--lanzamiento', choices=sorted(LANZAMIENTO), default='manual')
    parser.add_argument('--simular', action='store_true')
    parser.add_argument('--espera-max', type=int, default=3600, help='segundos de espera al procesado')
    args = parser.parse_args(argv)
    notas = novedades.leer_fichero(args.novedades)
    api = Api(os.environ['APP_STORE_CONNECT_KEY_ID'], os.environ['APP_STORE_CONNECT_ISSUER_ID'],
              Path(os.environ['APP_STORE_CONNECT_KEY_FILE']).read_text())
    try:
        publicar(api, args.version, args.build, notas, args.lanzamiento, args.simular, args.espera_max)
    except ErrorApi as e:
        aviso('error', f'App Store Connect: {e}')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
