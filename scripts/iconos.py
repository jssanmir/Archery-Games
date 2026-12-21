#!/usr/bin/env python3
"""Icono y pantalla de arranque de Archery Games (Android e iOS), dibujados aquí: una diana WA con una flecha
clavada en el centro sobre fondo oscuro. Reescribe los PNG que ya existen con su mismo tamaño.

    python3 scripts/iconos.py          (necesita Pillow)
"""
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parents[1]
FONDO = (16, 20, 16)
ANILLOS = [  # de fuera a dentro: color de la zona y del borde
    ((244, 244, 240), (60, 60, 60)),
    ((26, 26, 26), (120, 120, 120)),
    ((65, 183, 230), (20, 90, 120)),
    ((246, 64, 63), (120, 20, 20)),
    ((255, 229, 82), (150, 120, 10)),
]
ACENTO = (124, 255, 79)


def diana(lado: int, radio: float, fondo=FONDO, transparente=False) -> Image.Image:
    """Diana centrada de radio `radio` (fracción del lado) con una flecha en el centro."""
    s = 4  # se dibuja a 4x y se reduce, para que los bordes salgan suaves
    L = lado * s
    img = Image.new('RGBA', (L, L), (0, 0, 0, 0) if transparente else fondo + (255,))
    d = ImageDraw.Draw(img)
    c = L / 2
    r = radio * L
    for i, (color, borde) in enumerate(ANILLOS):
        ri = r * (1 - i / len(ANILLOS))
        d.ellipse([c - ri, c - ri, c + ri, c + ri], fill=color, outline=borde, width=max(1, int(r * 0.012)))
    # X
    rx = r / len(ANILLOS) / 2
    d.ellipse([c - rx, c - rx, c + rx, c + rx], outline=(150, 120, 10), width=max(1, int(r * 0.01)))
    # flecha clavada en el centro, entrando desde arriba a la derecha
    import math
    ang = math.radians(-40)
    largo = r * 1.05
    x2, y2 = c + math.cos(ang) * largo, c + math.sin(ang) * largo
    grosor = max(2, int(r * 0.055))
    d.line([c, c, x2, y2], fill=(40, 30, 20), width=grosor + max(2, int(r * 0.02)))
    d.line([c, c, x2, y2], fill=(176, 122, 60), width=grosor)
    # plumas
    for k in (0.78, 0.9):
        bx, by = c + math.cos(ang) * largo * k, c + math.sin(ang) * largo * k
        for lado_p in (-1, 1):
            a2 = ang + lado_p * math.radians(140)
            px, py = bx + math.cos(a2) * r * 0.16, by + math.sin(a2) * r * 0.16
            d.polygon([(bx, by), (px, py), (bx + math.cos(ang) * r * 0.12, by + math.sin(ang) * r * 0.12)], fill=ACENTO)
    d.ellipse([c - grosor, c - grosor, c + grosor, c + grosor], fill=(40, 30, 20))
    return img.resize((lado, lado), Image.LANCZOS)


def guardar(ruta: Path, img: Image.Image) -> None:
    img.save(ruta)
    print(ruta.relative_to(RAIZ), img.size)


def rehacer(ruta: Path, hacer) -> None:
    with Image.open(ruta) as viejo:
        ancho, alto = viejo.size
    guardar(ruta, hacer(ancho, alto))


def arranque(ancho: int, alto: int) -> Image.Image:
    lado = min(ancho, alto)
    img = Image.new('RGB', (ancho, alto), FONDO)
    dibujo = diana(int(lado * 0.5), 0.48).convert('RGB')
    img.paste(dibujo, ((ancho - dibujo.width) // 2, (alto - dibujo.height) // 2))
    return img


def redondo(lado: int) -> Image.Image:
    img = diana(lado, 0.4)
    mascara = Image.new('L', (lado * 4, lado * 4), 0)
    ImageDraw.Draw(mascara).ellipse([0, 0, lado * 4, lado * 4], fill=255)
    img.putalpha(mascara.resize((lado, lado), Image.LANCZOS))
    return img


def main() -> None:
    res = RAIZ / 'android/app/src/main/res'
    for carpeta in sorted(res.glob('mipmap-*dpi')):
        rehacer(carpeta / 'ic_launcher.png', lambda w, h: diana(w, 0.4).convert('RGB'))
        rehacer(carpeta / 'ic_launcher_round.png', lambda w, h: redondo(w))
        # Icono adaptativo: la diana dentro de la zona segura (66 %), el fondo lo pone ic_launcher_background
        rehacer(carpeta / 'ic_launcher_foreground.png', lambda w, h: diana(w, 0.27, transparente=True))
    for ruta in sorted(res.glob('drawable*/splash.png')):
        rehacer(ruta, arranque)
    assets = RAIZ / 'ios/App/App/Assets.xcassets'
    rehacer(assets / 'AppIcon.appiconset/AppIcon-512@2x.png', lambda w, h: diana(w, 0.4).convert('RGB'))
    for ruta in sorted((assets / 'Splash.imageset').glob('*.png')):
        rehacer(ruta, arranque)
    (res / 'values/ic_launcher_background.xml').write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#101410</color>\n</resources>\n'
    )
    # Favicon de la web
    diana(64, 0.46, transparente=True).save(RAIZ / 'public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])


if __name__ == '__main__':
    main()
