"""Genera la ficha del App Store (docs/app-store/ficha-app-store.txt) a partir de la de Google Play.

La descripción es la misma, salvo el último párrafo: en iOS se entra con Apple o con el email, no con
Google. Comprueba los límites del App Store: nombre 30, subtítulo 30,
texto promocional 170, palabras clave 100 (separadas por comas), descripción 4000.

    python3 scripts/tienda/ficha_app_store.py
"""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
PLAY = RAIZ / 'docs/google-play/ficha.txt'
SALIDA = RAIZ / 'docs/app-store/ficha-app-store.txt'

# Idioma de Play → idioma de App Store Connect
IDIOMAS = {
    'es-ES': 'Español (España)', 'en-US': 'English (U.S.)', 'ca': 'Català', 'fr-FR': 'Français',
    'it-IT': 'Italiano', 'de-DE': 'Deutsch', 'ko-KR': '한국어',
}

APPLE = {
    'es-ES': {
        'subtitulo': 'Retos de tiro con arco',
        'promocional': 'Cricket, Poker, Batalla Naval y más con tus flechas de verdad. Reta con un QR: cada arquero apunta en su móvil y el marcador se ve en todos.',
        'claves': 'tiro con arco,arco,arquero,diana,juegos,reto,flechas,recurvo,compuesto,ArcheryTrack,cricket,poker',
        'final': 'Necesitas una cuenta de ArcheryTrack (gratis). Entra con Apple o con tu email.',
    },
    'en-US': {
        'subtitulo': 'Archery games and challenges',
        'promocional': 'Cricket, Poker, Battleship and more with your real arrows. Challenge with a QR: each archer scores on their own phone and everyone sees the board.',
        'claves': 'archery,bow,archer,target,games,challenge,arrows,recurve,compound,ArcheryTrack,cricket,poker',
        'final': 'You need a (free) ArcheryTrack account. Sign in with Apple or your email.',
    },
    'ca': {
        'subtitulo': 'Reptes de tir amb arc',
        'promocional': "Cricket, Pòquer, Batalla Naval i més amb les teves fletxes de debò. Repta amb un QR: cada arquer apunta al seu mòbil i tothom veu el marcador.",
        'claves': 'tir amb arc,arc,arquer,diana,jocs,repte,fletxes,recorbat,compost,ArcheryTrack,cricket,pòquer',
        'final': "Necessites un compte d'ArcheryTrack (gratuït). Entra amb Apple o amb el teu email.",
    },
    'fr-FR': {
        'subtitulo': "Défis de tir à l'arc",
        'promocional': "Cricket, Poker, Bataille navale et plus avec tes vraies flèches. Défie avec un QR : chaque archer note sur son téléphone, tout le monde voit le score.",
        'claves': "tir à l'arc,arc,archer,cible,jeux,défi,flèches,classique,poulies,ArcheryTrack,cricket,poker",
        'final': "Il faut un compte ArcheryTrack (gratuit). Connecte-toi avec Apple ou ton e-mail.",
    },
    'it-IT': {
        'subtitulo': "Sfide di tiro con l'arco",
        'promocional': "Cricket, Poker, Battaglia navale e altro con le tue frecce vere. Sfida con un QR: ogni arciere segna sul suo telefono e tutti vedono il punteggio.",
        'claves': "tiro con l'arco,arco,arciere,bersaglio,giochi,sfida,frecce,olimpico,compound,ArcheryTrack,poker",
        'final': "Serve un account ArcheryTrack (gratuito). Accedi con Apple o con la tua email.",
    },
    'de-DE': {
        'subtitulo': 'Bogen-Duelle und Spiele',
        'promocional': 'Cricket, Poker, Schiffe versenken und mehr mit echten Pfeilen. Fordere per QR heraus: Jeder trägt auf seinem Handy ein, alle sehen den Spielstand.',
        'claves': 'Bogenschießen,Bogen,Schütze,Zielscheibe,Spiele,Duell,Pfeile,Recurve,Compound,ArcheryTrack,Poker',
        'final': 'Du brauchst ein (kostenloses) ArcheryTrack-Konto. Melde dich mit Apple oder deiner E-Mail an.',
    },
    'ko-KR': {
        'subtitulo': '양궁 대결 게임',
        'promocional': '진짜 화살로 즐기는 크리켓, 포커, 해전 게임. QR로 도전하세요. 각자 자기 휴대폰에 기록하고 모두가 점수판을 함께 봐요.',
        'claves': '양궁,활,궁수,과녁,게임,대결,화살,리커브,컴파운드,ArcheryTrack,크리켓,포커',
        'final': 'ArcheryTrack 계정(무료)이 필요해요. Apple이나 이메일로 로그인하세요.',
    },
}

LIMITES = {'nombre': 30, 'subtitulo': 30, 'promocional': 170, 'claves': 100, 'descripcion': 4000}


def main() -> int:
    play = PLAY.read_text(encoding='utf-8')
    bloques = dict((m.group(1), m.group(2)) for m in re.finditer(r'<([\w-]+)>\n(.*?)\n</\1>', play, re.S))
    salida = [
        '# Ficha del App Store · Archery Games (generada con scripts/tienda/ficha_app_store.py)',
        '# Límites: nombre 30, subtítulo 30, texto promocional 170, palabras clave 100, descripción 4000.',
        '# Se pega en App Store Connect → la app → versión → idioma (arriba a la derecha).',
        '',
    ]
    errores = []
    for idioma, nombre_idioma in IDIOMAS.items():
        b = bloques[idioma]
        nombre = b.split('[titulo]\n')[1].split('\n')[0].strip()
        completa = b.split('[completa]\n')[1].strip()
        parrafos = completa.split('\n\n')
        assert 'Google' in parrafos[-1], f'{idioma}: el último párrafo ya no habla de Google'
        descripcion = '\n\n'.join(parrafos[:-1] + [APPLE[idioma]['final']])
        campos = {'nombre': nombre, 'subtitulo': APPLE[idioma]['subtitulo'], 'promocional': APPLE[idioma]['promocional'],
                  'claves': APPLE[idioma]['claves'], 'descripcion': descripcion}
        for campo, texto in campos.items():
            if len(texto) > LIMITES[campo]:
                errores.append(f'{idioma} {campo}: {len(texto)} > {LIMITES[campo]}')
        if 'Google' in descripcion:
            errores.append(f'{idioma}: la descripción menciona Google')
        salida += [f'<{idioma}> {nombre_idioma}']
        for campo, texto in campos.items():
            salida += [f'[{campo}] ({len(texto)}/{LIMITES[campo]})', texto]
        salida += [f'</{idioma}>', '']
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text('\n'.join(salida), encoding='utf-8')
    for e in errores:
        print('ERROR', e)
    print('Escrita', SALIDA.relative_to(RAIZ), '· errores:', len(errores))
    return 1 if errores else 0


if __name__ == '__main__':
    sys.exit(main())
