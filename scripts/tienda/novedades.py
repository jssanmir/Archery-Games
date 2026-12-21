#!/usr/bin/env python3
"""(Copiado de ArcheryTrack, scripts/tiendas/novedades.py.) Novedades de cada versión (docs/google-play/novedades-vNNN.txt) para las tiendas.

El fichero trae un bloque por idioma con las etiquetas de Google Play, tal cual se pegan en la consola:

    <es-ES>
    Novedades:
    • ...
    </es-ES>
    <en-US>
    ...
    </en-US>

Uso desde los workflows de publicación:

    novedades.py buscar [--numero 122]            ruta del fichero (sin número: el más reciente)
    novedades.py play FICHERO CARPETA             valida y escribe whatsnew-<idioma> para Google Play
    novedades.py json FICHERO                     imprime {idioma: texto} en JSON

Solo usa la biblioteca estándar.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
CARPETA_NOVEDADES = RAIZ / 'docs' / 'google-play'

# Idiomas de la app con su etiqueta de Google Play
IDIOMAS_PLAY = ['es-ES', 'en-US', 'ca', 'fr-FR', 'it-IT', 'de-DE', 'ko-KR']
# Google Play no admite más de 500 caracteres por idioma; la App Store, 4000
LIMITE_PLAY = 500
LIMITE_APP_STORE = 4000

_BLOQUE = re.compile(r'<([A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*)>[ \t]*\r?\n(.*?)\r?\n[ \t]*</\1>', re.DOTALL)
_FICHERO = re.compile(r'^novedades-v(\d+)\.txt$')


class ErrorNovedades(Exception):
    pass


def leer(texto: str) -> dict[str, str]:
    """Devuelve {etiqueta: texto} de cada bloque <etiqueta>...</etiqueta>."""
    notas: dict[str, str] = {}
    for etiqueta, cuerpo in _BLOQUE.findall(texto):
        if etiqueta in notas:
            raise ErrorNovedades(f'El idioma {etiqueta} aparece dos veces')
        cuerpo = cuerpo.strip()
        if not cuerpo:
            raise ErrorNovedades(f'El bloque {etiqueta} está vacío')
        notas[etiqueta] = cuerpo
    if not notas:
        raise ErrorNovedades('No hay ningún bloque <idioma>...</idioma>')
    return notas


def leer_fichero(ruta: str | Path) -> dict[str, str]:
    return leer(Path(ruta).read_text(encoding='utf-8'))


def errores_play(notas: dict[str, str]) -> list[str]:
    """Problemas por los que Google Play rechazaría las notas."""
    return [f'{etiqueta}: {len(texto)} caracteres (Google Play admite {LIMITE_PLAY})'
            for etiqueta, texto in notas.items() if len(texto) > LIMITE_PLAY]


def idiomas_que_faltan(notas: dict[str, str]) -> list[str]:
    """Idiomas de la app sin bloque: Play les enseña el texto del idioma predeterminado."""
    return [etiqueta for etiqueta in IDIOMAS_PLAY if etiqueta not in notas]


def escribir_play(notas: dict[str, str], carpeta: str | Path) -> list[Path]:
    """Escribe un whatsnew-<etiqueta> por idioma, el formato de la acción upload-google-play."""
    carpeta = Path(carpeta)
    carpeta.mkdir(parents=True, exist_ok=True)
    rutas = []
    for etiqueta, texto in notas.items():
        ruta = carpeta / f'whatsnew-{etiqueta}'
        ruta.write_text(texto, encoding='utf-8')
        rutas.append(ruta)
    return rutas


def para_app_store(notas: dict[str, str], locale: str) -> str | None:
    """Texto para un idioma de App Store Connect (it, ko, hi, es-MX, en-GB...).

    Primero la etiqueta exacta y después el mismo idioma (es-MX usa es-ES); None si no hay ninguno.
    """
    if locale in notas:
        return notas[locale][:LIMITE_APP_STORE]
    idioma = locale.split('-')[0].lower()
    for etiqueta, texto in notas.items():
        if etiqueta.split('-')[0].lower() == idioma:
            return texto[:LIMITE_APP_STORE]
    return None


def buscar(numero: int | str | None = None, carpeta: str | Path = CARPETA_NOVEDADES) -> Path:
    """novedades-v<numero>.txt, o el de número más alto si no se indica."""
    carpeta = Path(carpeta)
    if numero not in (None, ''):
        ruta = carpeta / f'novedades-v{int(numero)}.txt'
        if not ruta.is_file():
            raise ErrorNovedades(f'No existe {ruta.relative_to(RAIZ) if ruta.is_relative_to(RAIZ) else ruta}')
        return ruta
    candidatos = [(int(m.group(1)), p) for p in carpeta.iterdir() if (m := _FICHERO.match(p.name))]
    if not candidatos:
        raise ErrorNovedades(f'No hay ningún novedades-vNNN.txt en {carpeta}')
    return max(candidatos)[1]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest='orden', required=True)
    p_buscar = sub.add_parser('buscar')
    p_buscar.add_argument('--numero')
    p_play = sub.add_parser('play')
    p_play.add_argument('fichero')
    p_play.add_argument('carpeta')
    p_json = sub.add_parser('json')
    p_json.add_argument('fichero')
    args = parser.parse_args(argv)
    try:
        if args.orden == 'buscar':
            print(buscar(args.numero))
        elif args.orden == 'play':
            notas = leer_fichero(args.fichero)
            errores = errores_play(notas)
            if errores:
                for e in errores:
                    print(f'::error::{args.fichero}: {e}')
                return 1
            for etiqueta in idiomas_que_faltan(notas):
                print(f'::warning::{args.fichero}: falta el idioma {etiqueta}')
            for ruta in escribir_play(notas, args.carpeta):
                print(ruta)
        else:
            print(json.dumps(leer_fichero(args.fichero), ensure_ascii=False))
    except ErrorNovedades as e:
        print(f'::error::{e}')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
