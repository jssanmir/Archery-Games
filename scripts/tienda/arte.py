#!/usr/bin/env python3
"""Arte de las tiendas a partir del icono (scripts/iconos.py) y de las capturas de la app
(docs/tienda/capturas-app, sacadas con scripts/tienda/capturas.mjs):

- docs/google-play/ficha/icono-512.png y grafico-destacado-1024x500.png
- docs/google-play/ficha/capturas-<idioma>/ (1080 x 1920) y docs/app-store/capturas-<idioma>/ (1320 x 2868),
  con un titular arriba (textos en scripts/tienda/textos-capturas.json)

    python3 scripts/tienda/arte.py          (necesita Pillow)
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / 'scripts'))
from iconos import ACENTO, FONDO, diana  # noqa: E402

CAPTURAS = RAIZ / 'docs/tienda/capturas-app'
PLAY = RAIZ / 'docs/google-play/ficha'
APPLE = RAIZ / 'docs/app-store'
NEGRITA = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
NORMAL = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
TEXTO = (236, 240, 232)
GRIS = (160, 170, 160)


def fuente(ruta: str, tam: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(ruta, tam)


def partir(d: ImageDraw.ImageDraw, texto: str, f, ancho: int) -> list[str]:
    lineas, linea = [], ''
    for palabra in texto.split():
        prueba = f'{linea} {palabra}'.strip()
        if d.textlength(prueba, font=f) <= ancho or not linea:
            linea = prueba
        else:
            lineas.append(linea)
            linea = palabra
    return lineas + [linea]


def centrado(d, y, lineas, f, ancho_img, color, interlinea):
    for linea in lineas:
        d.text(((ancho_img - d.textlength(linea, font=f)) / 2, y), linea, font=f, fill=color)
        y += interlinea
    return y


def icono_512() -> None:
    img = diana(512, 0.4).convert('RGB')
    img.save(PLAY / 'icono-512.png')


def grafico_destacado() -> None:
    ancho, alto = 1024, 500
    img = Image.new('RGB', (ancho, alto), FONDO)
    d = ImageDraw.Draw(img)
    dib = diana(420, 0.48).convert('RGB')
    img.paste(dib, (ancho - 430, 40))
    d.text((60, 120), 'Archery Games', font=fuente(NEGRITA, 60), fill=ACENTO)
    f = fuente(NORMAL, 34)
    y = 230
    for linea in ['Retos de tiro con arco', 'con tus flechas de verdad', 'Cricket · Poker · Batalla Naval…']:
        d.text((62, y), linea, font=f, fill=TEXTO if y < 300 else GRIS)
        y += 50
    img.save(PLAY / 'grafico-destacado-1024x500.png')


def marco(captura: Image.Image, titular: str, ancho: int, alto: int) -> Image.Image:
    img = Image.new('RGB', (ancho, alto), FONDO)
    d = ImageDraw.Draw(img)
    f = fuente(NEGRITA, int(ancho * 0.062))
    lineas = partir(d, titular, f, int(ancho * 0.86))
    interlinea = int(f.size * 1.25)
    arriba = int(alto * 0.045)
    fin = centrado(d, arriba, lineas, f, ancho, TEXTO, interlinea)
    # la captura, reducida, con esquinas redondeadas y borde del color de acento
    hueco_alto = alto - fin - int(alto * 0.035)
    escala = min(ancho * 0.84 / captura.width, hueco_alto / captura.height)
    w, h = int(captura.width * escala), int(captura.height * escala)
    cap = captura.convert('RGB').resize((w, h), Image.LANCZOS)
    radio = int(w * 0.06)
    mascara = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mascara).rounded_rectangle([0, 0, w - 1, h - 1], radio, fill=255)
    x, y = (ancho - w) // 2, fin + int(alto * 0.02)
    borde = max(3, ancho // 270)
    d.rounded_rectangle([x - borde, y - borde, x + w + borde, y + h + borde], radio + borde, fill=ACENTO)
    img.paste(cap, (x, y), mascara)
    return img


def capturas() -> None:
    textos = json.loads((RAIZ / 'scripts/tienda/textos-capturas.json').read_text(encoding='utf-8'))
    for idioma, titulares in textos.items():
        for carpeta, (ancho, alto) in ((PLAY / f'capturas-{idioma}', (1080, 1920)),
                                       (APPLE / f'capturas-{idioma}', (1320, 2868))):
            carpeta.mkdir(parents=True, exist_ok=True)
            for nombre, titular in titulares.items():
                with Image.open(CAPTURAS / f'{nombre}.png') as cap:
                    marco(cap, titular, ancho, alto).save(carpeta / f'{nombre}.png')
            print(carpeta.relative_to(RAIZ), len(titulares))


if __name__ == '__main__':
    PLAY.mkdir(parents=True, exist_ok=True)
    icono_512()
    grafico_destacado()
    capturas()
