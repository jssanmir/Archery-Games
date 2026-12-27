#!/usr/bin/env python3
"""Capturas con titular a partir de las de la app (docs/tienda/capturas-app/<idioma>, sacadas
con scripts/tienda/capturas.mjs). El icono y el gráfico destacado salen de scripts/tienda/arte.mjs.

- docs/google-play/ficha/capturas-<idioma>/ (1080 x 1920) y docs/app-store/capturas-<idioma>/ (1320 x 2868, iPhone de 6,9"),
  y docs/app-store/capturas-6.3/<idioma>/ (1206 x 2622, iPhone de 6,1" y 6,3"; no se guardan en el repositorio),
  en JPEG (las dos tiendas lo admiten), con un titular arriba (textos en scripts/tienda/textos-capturas.json)

    python3 scripts/tienda/arte.py          (necesita Pillow y las fuentes fonts-inter y fonts-noto-cjk)
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
FONDO = ((34, 84, 38), (7, 13, 7))  # centro y bordes, como el icono
ACENTO = (124, 255, 79)

CAPTURAS = RAIZ / 'docs/tienda/capturas-app'
PLAY = RAIZ / 'docs/google-play/ficha'
APPLE = RAIZ / 'docs/app-store'
NEGRITA = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
COREANO = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
COREANO_CARA = 1  # la cara KR dentro del .ttc
TEXTO = (236, 240, 232)


def fuente(texto: str, tam: int) -> ImageFont.FreeTypeFont:
    if any('\uac00' <= c <= '\ud7a3' for c in texto):
        return ImageFont.truetype(COREANO, tam, index=COREANO_CARA)
    return ImageFont.truetype(NEGRITA, tam)


def fondo(ancho: int, alto: int) -> Image.Image:
    """Verde con luz detrás del titular, que se apaga hacia los bordes."""
    # radial_gradient no llega a 255 en el centro de los lados: se estira para que ahí la luz ya sea 0
    radial = Image.radial_gradient('L')
    tope = radial.getpixel((128, 0))
    luz = radial.point(lambda v: 255 - min(255, v * 255 // tope)).resize((ancho * 2, int(alto * 1.3)), Image.BICUBIC)
    mascara = Image.new('L', (ancho, alto), 0)
    mascara.paste(luz, (-ancho // 2, -int(alto * 0.5)))
    return Image.composite(Image.new('RGB', (ancho, alto), FONDO[0]), Image.new('RGB', (ancho, alto), FONDO[1]), mascara)


def partir(d: ImageDraw.ImageDraw, texto: str, f, ancho: int) -> list[str]:
    """Parte el texto en líneas; con dos, busca que queden parecidas para no dejar una palabra suelta."""
    palabras = texto.split()
    if d.textlength(texto, font=f) > ancho:
        cortes = [(' '.join(palabras[:i]), ' '.join(palabras[i:])) for i in range(1, len(palabras))]
        mejor = min(cortes, key=lambda c: max(d.textlength(x, font=f) for x in c))
        if max(d.textlength(x, font=f) for x in mejor) <= ancho:
            return list(mejor)
    lineas, linea = [], ''
    for palabra in palabras:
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


def marco(captura: Image.Image, titular: str, ancho: int, alto: int) -> Image.Image:
    img = fondo(ancho, alto)
    d = ImageDraw.Draw(img)
    f = fuente(titular, int(ancho * 0.07))
    lineas = partir(d, titular, f, int(ancho * 0.9))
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
                                       (APPLE / f'capturas-{idioma}', (1320, 2868)),
                                       (APPLE / f'capturas-6.3/{idioma}', (1206, 2622))):
            carpeta.mkdir(parents=True, exist_ok=True)
            for nombre, titular in titulares.items():
                with Image.open(CAPTURAS / idioma.split('-')[0] / f'{nombre}.png') as cap:
                    marco(cap, titular, ancho, alto).save(carpeta / f'{nombre}.jpg', quality=88)
            print(carpeta.relative_to(RAIZ), len(titulares))


if __name__ == '__main__':
    capturas()
