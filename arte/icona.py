#!/usr/bin/env python3
"""L'icona dell'app: il Big Ben al tramonto sul Tamigi (disegno originale).
Uso: python3 arte/icona.py && node arte/icona.js  -> arte/icona.svg e le PNG in icons/"""
import math, random, pathlib

random.seed(7)
QUI = pathlib.Path(__file__).parent
S = []
a = S.append

def rett(x, y, w, h, fill, extra=''):
    a(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}" {extra}/>')

def poli(punti, fill, extra=''):
    a(f'<path d="M{"L".join(f"{x:g} {y:g}" for x, y in punti)}Z" fill="{fill}" {extra}/>')

def arco(x, y, w, h, fill):
    """finestra a sesto acuto: x,y = angolo in alto a sinistra"""
    a(f'<path d="M{x:g} {y + h:g}V{y + w * .7:g}Q{x:g} {y + w * .2:g} {x + w / 2:g} {y:g}Q{x + w:g} {y + w * .2:g} {x + w:g} {y + w * .7:g}V{y + h:g}Z" fill="{fill}"/>')

a('<defs>'
  '<linearGradient id="cielo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="512"><stop offset="0" stop-color="#141c4f"/><stop offset=".38" stop-color="#4a3577"/>'
  '<stop offset=".62" stop-color="#c4527a"/><stop offset=".8" stop-color="#f7885a"/><stop offset="1" stop-color="#ffd27d"/></linearGradient>'
  '<radialGradient id="alone"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc56b" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient>'
  '<linearGradient id="pietra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a0"/><stop offset="1" stop-color="#d9964a"/></linearGradient>'
  '<linearGradient id="ombra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c58a48"/><stop offset="1" stop-color="#8d5634"/></linearGradient>'
  '<radialGradient id="quadrante"><stop offset=".55" stop-color="#fffdf2"/><stop offset="1" stop-color="#ffe9ad"/></radialGradient>'
  '<linearGradient id="fiume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3466f"/><stop offset="1" stop-color="#1b1f52"/></linearGradient>'
  '</defs>')

# cielo, stelle, sole dietro la torre
rett(-60, -60, 632, 632, 'url(#cielo)')
for _ in range(34):
    x, y = random.uniform(10, 502), random.uniform(10, 170)
    a(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{random.choice((1.2, 1.6, 2.2))}" fill="#fff" opacity="{random.uniform(.4, .9):.2f}"/>')
a('<circle cx="256" cy="232" r="230" fill="url(#alone)"/>')
# nuvole
for x, y, w, o in ((24, 250, 150, .5), (340, 196, 150, .42), (372, 300, 120, .55), (-20, 318, 130, .4)):
    a(f'<g fill="#ffd9c2" opacity="{o}"><rect x="{x}" y="{y}" width="{w}" height="14" rx="7"/><rect x="{x + 26}" y="{y - 10}" width="{w * .5:g}" height="16" rx="8"/></g>')

NOTTE, SCURO, ORO, LUCE = '#24204c', '#2c2a55', '#ffd45c', '#ffe58a'

# il Parlamento ai lati
for lato in (-1, 1):
    X = lambda d: 256 + lato * d
    poli([(X(60), 440), (X(60), 372), (X(330), 372), (X(330), 440)], NOTTE)
    for d in range(70, 320, 22):
        poli([(X(d), 374), (X(d + 5), 348 - (16 if d % 66 == 26 else 0)), (X(d + 10), 374)], NOTTE)
    for d in range(76, 318, 17):
        for y in (386, 410):
            rett(min(X(d), X(d + 6)), y, 6, 13, LUCE, f'opacity="{random.choice((.95, .75, .35))}"')

# la torre: fusto (un po' ridotta, per lasciare aria in cima)
a('<g transform="translate(256 448) scale(.94) translate(-256 -448)">')
rett(204, 250, 80, 196, 'url(#pietra)')
rett(284, 250, 26, 196, 'url(#ombra)')
for x in (204, 222, 241, 260, 278):
    rett(x, 250, 6, 196, '#b9773d', 'opacity=".75"')
for y in (300, 358, 416):
    rett(200, y, 114, 7, '#a9693a')
for y in (312, 370):
    for x in (212, 231, 250, 269):
        arco(x, y, 8, 38, '#6b3f34')

# il piano dell'orologio
rett(184, 140, 122, 118, 'url(#pietra)')
rett(306, 140, 26, 118, 'url(#ombra)')
rett(178, 252, 160, 12, '#a9693a')
rett(178, 134, 160, 12, '#a9693a')
for x in (184, 298):
    rett(x, 140, 8, 112, '#c88a47')
a(f'<circle cx="245" cy="197" r="54" fill="#7a4a2e"/><circle cx="245" cy="197" r="50" fill="{ORO}"/><circle cx="245" cy="197" r="43" fill="url(#quadrante)"/>')
for k in range(12):
    t = math.radians(k * 30)
    r1 = 31 if k % 3 == 0 else 35
    a(f'<path d="M{245 + r1 * math.sin(t):.1f} {197 - r1 * math.cos(t):.1f}L{245 + 40 * math.sin(t):.1f} {197 - 40 * math.cos(t):.1f}" stroke="{SCURO}" stroke-width="{5 if k % 3 == 0 else 3}"/>')
# le dieci e dieci
a(f'<path d="M245 197L224 183M245 197L273 180" stroke="{SCURO}" stroke-width="7" stroke-linecap="round"/><circle cx="245" cy="197" r="6" fill="{SCURO}"/>')

# cella campanaria
rett(190, 100, 110, 36, 'url(#pietra)')
rett(300, 100, 24, 36, 'url(#ombra)')
for x in range(197, 290, 19):
    arco(x, 105, 12, 29, '#5a3040')
    arco(x + 3, 112, 6, 20, LUCE)
rett(184, 94, 146, 8, ORO)

# guglie agli angoli
for x, y in ((186, 140), (330, 140), (190, 96), (324, 96)):
    poli([(x - 6, y), (x, y - 34), (x + 6, y)], ORO)

# tetto, lanterna e cuspide
poli([(190, 94), (222, 56), (282, 56), (300, 94)], SCURO)
poli([(282, 56), (324, 94), (300, 94)], NOTTE)
for x in (222, 245, 268):
    poli([(x - 7, 80), (x, 67), (x + 7, 80)], ORO)
rett(226, 40, 52, 18, 'url(#pietra)')
for x in (232, 244, 256, 268):
    rett(x, 43, 5, 12, '#5a3040')
poli([(222, 42), (252, 8), (282, 42)], SCURO)
rett(220, 39, 64, 5, ORO)
rett(250.5, -2, 3, 14, ORO)
a(f'<circle cx="252" cy="10" r="5" fill="{ORO}"/>')

# base
rett(192, 434, 130, 14, '#8d5634')

a('</g>')

# il ponte con l'autobus rosso
rett(-60, 440, 632, 16, '#3d5a4c')
for x in range(-52, 570, 24):
    rett(x, 431, 3, 10, '#3d5a4c')
rett(-60, 429, 632, 4, '#5d8068')
a('<g transform="translate(330 398)"><rect width="84" height="42" rx="8" fill="#d81f2a"/><rect y="19" width="84" height="3" fill="#ffd45c"/>'
  + ''.join(f'<rect x="{x}" y="5" width="13" height="11" rx="2" fill="#ffeeb0"/>' for x in (6, 23, 40, 57))
  + ''.join(f'<rect x="{x}" y="25" width="13" height="10" rx="2" fill="#ffeeb0"/>' for x in (6, 23, 40))
  + '<circle cx="17" cy="42" r="7" fill="#17142f"/><circle cx="66" cy="42" r="7" fill="#17142f"/></g>')

# il Tamigi con i riflessi
rett(-60, 456, 632, 116, 'url(#fiume)')
for _ in range(40):
    y = random.uniform(461, 506)
    x = random.gauss(256, 46) if random.random() < .6 else random.uniform(0, 500)
    a(f'<rect x="{x:.0f}" y="{y:.0f}" width="{random.uniform(10, 34):.0f}" height="3" rx="1.5" fill="#ffd98a" opacity="{random.uniform(.3, .85):.2f}"/>')

(QUI / 'icona.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' + ''.join(S) + '</svg>\n')
