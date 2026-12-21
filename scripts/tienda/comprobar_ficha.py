"""Comprueba los límites de Google Play en docs/google-play/ficha.txt."""
import re
import sys
from pathlib import Path

LIMITES = {"titulo": 30, "breve": 80, "completa": 4000}
texto = Path(__file__).resolve().parents[2].joinpath("docs/google-play/ficha.txt").read_text(encoding="utf-8")
mal = False
for idioma, bloque in re.findall(r"<([\w-]+)>\n(.*?)\n</\1>", texto, re.S):
    partes = dict(re.findall(r"\[(\w+)\]\n(.*?)(?=\n\[\w+\]\n|\Z)", bloque, re.S))
    fila = []
    for campo, limite in LIMITES.items():
        n = len(partes.get(campo, "").strip())
        aviso = "" if 0 < n <= limite else " ✗"
        mal |= bool(aviso)
        fila.append(f"{campo} {n}/{limite}{aviso}")
    print(f"{idioma:6} " + " · ".join(fila))
sys.exit(1 if mal else 0)
