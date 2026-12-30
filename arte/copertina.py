#!/usr/bin/env python3
"""Disegna la copertina d'avvio (Londra + la tutor Poppy) in SVG.
Uso: python3 arte/copertina.py  -> arte/copertina.svg
Copertina precedente, non più usata: le immagini d'avvio ora nascono da arte/copertina.jpg."""
import math, random, pathlib

random.seed(11)
QUI = pathlib.Path(__file__).parent
W, H = 800, 1422
INK = "#2e2a3a"
S = []

def a(x): S.append(x)

def path(d, fill="none", stroke=None, sw=0, extra=""):
    st = f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"' if stroke else ""
    a(f'<path d="{d}" fill="{fill}"{st} {extra}/>')

def circ(x, y, r, fill, stroke=None, sw=0, extra=""):
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    a(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{fill}"{st} {extra}/>')

def ell(x, y, rx, ry, fill, stroke=None, sw=0, extra=""):
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    a(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx}" ry="{ry}" fill="{fill}"{st} {extra}/>')

def rect(x, y, w, h, fill, rx=0, stroke=None, sw=0, extra=""):
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    a(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}"{st} {extra}/>')

# ---------------------------------------------------------------- cielo
def cielo():
    a('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">'
      '<stop offset="0" stop-color="#79bdee"/><stop offset=".55" stop-color="#c9e6fa"/><stop offset="1" stop-color="#ffe6d2"/></linearGradient>'
      '<linearGradient id="prato" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ccf66"/><stop offset="1" stop-color="#5f9e43"/></linearGradient></defs>')
    rect(0, 0, W, H, "url(#sky)")
    for x, y, s in [(96, 340, .95), (690, 330, .85), (420, 455, .5), (250, 300, .45)]:
        a(f'<g transform="translate({x},{y}) scale({s})" fill="#fff" opacity=".93">'
          '<ellipse cx="0" cy="12" rx="80" ry="24"/><circle cx="-30" cy="0" r="30"/><circle cx="14" cy="-14" r="40"/><circle cx="48" cy="6" r="24"/></g>')

def bandierine(y0, y1, n, colori):
    """Il filo di bandierine che scende e risale, da un bordo all'altro."""
    def y(t): return y0 + (y1 - y0) * 4 * t * (1 - t)
    path(f"M-10 {y0}Q400 {y0 + (y1 - y0) * 2} 810 {y0}", "none", INK, 3)
    for i in range(n):
        t = (i + .5) / n
        x = -10 + 820 * t
        yy = y(t)
        path(f"M{x - 20:.1f} {yy - 2:.1f}L{x + 20:.1f} {yy - 2:.1f}L{x:.1f} {yy + 44:.1f}Z", colori[i % len(colori)], INK, 2.5)

# ---------------------------------------------------------------- Londra
def occhio(cx, cy, r):
    col = "#7c8bab"
    path(f"M{cx - r * .55} {cy + r * 1.35}L{cx} {cy}L{cx + r * .55} {cy + r * 1.35}", "none", col, 9)
    circ(cx, cy, r, "none", col, 8)
    circ(cx, cy, r * .86, "none", col, 3)
    for k in range(16):
        an = k * math.pi / 8
        x, y = cx + r * math.cos(an), cy + r * math.sin(an)
        path(f"M{cx} {cy}L{x:.1f} {y:.1f}", "none", col, 2)
        ell(x + 9 * math.cos(an), y + 9 * math.sin(an), 9, 12, "#eef6ff", INK, 2.2)
    circ(cx, cy, r * .09, "#eef6ff", INK, 2.5)

def big_ben(x, base, fusto=330):
    pietra, scura, tetto = "#e2bb78", "#b88f52", "#5d6b7d"
    w = 92
    top = base - fusto + 470          # il resto è misurato come se il fusto fosse alto 470
    rect(x - w / 2, base - fusto, w, fusto, pietra, 2, INK, 3)
    for k in range(-2, 3):
        path(f"M{x + k * 17} {base - fusto + 40}V{base}", "none", scura, 3)
    for yy in (base - fusto + 40, base - fusto + 120, base - fusto + 200, base - fusto + 280):
        rect(x - w / 2 - 4, yy, w + 8, 10, scura, 2, INK, 2)
    rect(x - w / 2 - 10, top - 484, w + 20, 18, scura, 2, INK, 3)
    rect(x - w / 2 - 6, top - 600, w + 12, 118, pietra, 2, INK, 3)
    circ(x, top - 541, 46, "#e8c87f", INK, 3)
    circ(x, top - 541, 38, "#fdf8ea", INK, 2.5)
    for k in range(12):
        an = k * math.pi / 6
        path(f"M{x + 31 * math.sin(an):.1f} {top - 541 - 31 * math.cos(an):.1f}L{x + 36 * math.sin(an):.1f} {top - 541 - 36 * math.cos(an):.1f}", "none", INK, 2.4)
    path(f"M{x} {top - 541}V{top - 572}M{x} {top - 541}l-22 -12", "none", INK, 4.5)
    circ(x, top - 541, 4, "#c8102e")
    rect(x - w / 2 - 12, top - 616, w + 24, 18, scura, 2, INK, 3)
    path(f"M{x - w / 2 - 4} {top - 616}L{x - 26} {top - 672}H{x + 26}L{x + w / 2 + 4} {top - 616}Z", tetto, INK, 3)
    rect(x - 26, top - 718, 52, 48, pietra, 2, INK, 3)
    for k in (-14, 2):
        path(f"M{x + k} {top - 672}v-30a6 6 0 0 1 12 0v30z", "#4a5670")
    path(f"M{x - 32} {top - 718}L{x} {top - 800}L{x + 32} {top - 718}Z", tetto, INK, 3)
    path(f"M{x} {top - 800}v-30", "none", INK, 3)
    circ(x, top - 836, 7, "#ffd34d", INK, 2)

def parlamento(x, base, w):
    pietra, scura = "#e8c78a", "#b88f52"
    rect(x, base - 170, w, 170, pietra, 0, INK, 3)
    for k in range(int(w // 34) + 1):
        xx = x + k * 34
        path(f"M{xx - 6} {base - 170}L{xx} {base - 208}L{xx + 6} {base - 170}Z", pietra, INK, 2.4)
    for k in range(int(w // 24)):
        xx = x + 8 + k * 24
        for yy in (base - 150, base - 88):
            path(f"M{xx} {yy + 42}v-32a6 6 0 0 1 12 0v32z", "#7d6a4a")
    path(f"M{x} {base - 162}h{w}M{x} {base - 100}h{w}", "none", scura, 4)

def ponte(x0, base):
    """Tower Bridge: due torri, passerella alta e catene azzurre."""
    pietra, azzurro = "#d9c29a", "#3f8fd0"
    torri = [x0, x0 + 150]
    path(f"M{torri[0] + 32} {base - 250}H{torri[1] - 32}M{torri[0] + 32} {base - 222}H{torri[1] - 32}", "none", azzurro, 9)
    for k in range(5):
        xx = torri[0] + 40 + k * 16
        path(f"M{xx} {base - 250}l16 28M{xx + 16} {base - 250}l-16 28", "none", azzurro, 2.5)
    path(f"M{torri[0] - 32} {base - 200}Q{torri[0] - 90} {base - 60} {torri[0] - 170} {base - 52}", "none", azzurro, 9)
    path(f"M{torri[1] + 32} {base - 200}Q{torri[1] + 70} {base - 80} {torri[1] + 140} {base - 52}", "none", azzurro, 9)
    for t in torri:
        rect(t - 36, base - 270, 72, 270, pietra, 3, INK, 3)
        for dx in (-36, 36):
            rect(t + dx - 9, base - 300, 18, 60, pietra, 2, INK, 2.5)
            path(f"M{t + dx - 11} {base - 300}L{t + dx} {base - 332}L{t + dx + 11} {base - 300}Z", "#5d6b7d", INK, 2.5)
        path(f"M{t - 30} {base - 270}L{t} {base - 330}L{t + 30} {base - 270}Z", "#5d6b7d", INK, 3)
        path(f"M{t} {base - 330}v-22", "none", INK, 3)
        circ(t, base - 356, 5, "#ffd34d", INK, 2)
        for yy in (base - 232, base - 172, base - 112):
            path(f"M{t - 12} {yy + 34}v-24a12 12 0 0 1 24 0v24z", "#8fbde0", INK, 2)
        rect(t - 42, base - 64, 84, 18, "#b89c6c", 3, INK, 3)
    rect(torri[0] - 180, base - 56, 520, 14, azzurro, 4, INK, 3)

def fiume(y, alto):
    rect(-10, y, 820, alto, "#5fa8d8", 0)
    for riga in range(int(alto // 22)):
        for k in range(9):
            x = k * 98 + (riga % 2) * 44 + random.uniform(-10, 10)
            path(f"M{x:.0f} {y + 14 + riga * 22}q14 -7 28 0", "none", "#d6eefc", 3, 'opacity=".85"')

def bus(x, y, s):
    rosso, scuro = "#d91e36", "#9c1023"
    a(f'<g transform="translate({x},{y}) scale({s})">')
    path("M-130 -150Q-130 -168 -112 -168H112Q130 -168 130 -150V0H-130Z", rosso, INK, 3.5)
    rect(-130, -84, 260, 8, "#ffd34d", 0, INK, 2)
    for i in range(5):
        rect(-118 + i * 48, -150, 40, 50, "#cfeafa", 8, INK, 2.5)
    for i in range(4):
        rect(-118 + i * 48, -68, 40, 44, "#cfeafa", 8, INK, 2.5)
    rect(74, -68, 44, 68, "#8c1b2b", 6, INK, 2.5)
    path("M96 -64V-4", "none", "#cfeafa", 4)
    rect(-124, -18, 190, 10, scuro, 3)
    a('<text x="-28" y="-96" text-anchor="middle" font-family="Baloo" font-size="17" fill="#fff" letter-spacing="3">LONDON</text>')
    for cx in (-84, 40):
        circ(cx, 4, 27, "#2b2b35", INK, 3)
        circ(cx, 4, 11, "#c9ced8", INK, 2)
    a('</g>')

def cabina(x, y, s):
    rosso = "#d91e36"
    a(f'<g transform="translate({x},{y}) scale({s})">')
    path("M-52 0V-190Q-52 -206 -30 -212Q0 -230 30 -212Q52 -206 52 -190V0Z", rosso, INK, 3.5)
    rect(-40, -192, 80, 20, "#fff6e6", 3, INK, 2)
    a('<text x="0" y="-177" text-anchor="middle" font-family="Baloo" font-size="12" fill="#2e2a3a" letter-spacing="1">TELEPHONE</text>')
    for r in range(5):
        for c in range(3):
            rect(-36 + c * 25, -164 + r * 29, 21, 25, "#bfe3f5", 2, INK, 1.8)
    rect(-58, -6, 116, 12, "#8c1b2b", 3, INK, 3)
    a('</g>')

def casa(x, base, w, h, muro, porta, tetto="#56607a"):
    rect(x, base - h, w, h, muro, 0, INK, 3)
    path(f"M{x - 6} {base - h}L{x + 14} {base - h - 44}H{x + w - 14}L{x + w + 6} {base - h}Z", tetto, INK, 3)
    rect(x + w * .7, base - h - 66, 18, 30, "#b4634a", 2, INK, 2.5)
    for k in range(2):
        xx = x + 14 + k * (w - 56)
        rect(xx, base - h + 16, 28, 40, "#cfeafa", 3, INK, 2.5)
        path(f"M{xx + 14} {base - h + 16}v40M{xx} {base - h + 36}h28", "none", "#fff", 2.5)
        path(f"M{xx - 4} {base - h + 58}h36", "none", INK, 4)
    px = x + w / 2 - 17
    path(f"M{px} {base}V{base - 52}a17 17 0 0 1 34 0V{base}Z", porta, INK, 3)
    circ(px + 26, base - 30, 3, "#ffd34d")

def albero(x, y, s):
    a(f'<g transform="translate({x},{y}) scale({s})">')
    path("M-9 90L-6 10L6 10L10 90Z", "#9a6b47", INK, 3)
    for cx, cy, r, c in [(-38, -4, 36, "#4f9a40"), (36, -8, 38, "#4f9a40"), (0, -44, 46, "#66b04a"), (-6, -4, 40, "#74bd54")]:
        circ(cx, cy, r, c, "#3a7430", 3)
    for _ in range(14):
        ell(random.uniform(-55, 55), random.uniform(-70, 18), 6, 4, "#98d274")
    a('</g>')

def narciso(x, y, s):
    a(f'<g transform="translate({x},{y}) scale({s})">')
    path("M0 0Q-4 -30 0 -58", "none", "#4c8a3f", 4)
    path("M0 -6Q-18 -20 -22 -44M2 -10Q16 -22 18 -46", "none", "#5f9e43", 3.5)
    for k in range(6):
        an = k * math.pi / 3
        ell(12 * math.cos(an), -62 + 12 * math.sin(an), 9, 9, "#ffd93b", INK, 1.6)
    circ(0, -62, 8, "#f28c1e", INK, 1.8)
    a('</g>')

def papavero(x, y, r):
    for k in range(5):
        an = k * 2 * math.pi / 5 - math.pi / 2
        circ(x + math.cos(an) * r * .75, y + math.sin(an) * r * .75, r * .7, "#e0253a", INK, 1.6)
    circ(x, y, r * .45, "#2e2a3a")
    for k in range(6):
        an = k * math.pi / 3
        circ(x + math.cos(an) * r * .3, y + math.sin(an) * r * .3, r * .09, "#ffd34d")

# ---------------------------------------------------------------- Poppy
def poppy(cx, top):
    """La tutor: caschetto ramato, occhiali tondi, maglione senape e gonna scozzese.
    (cx, top) = centro e cima dei capelli; alta circa 640."""
    pelle, ombra, capelli, luce = "#f8d2b4", "#e8b08c", "#a8432a", "#cc6a45"
    maglia, costa = "#f0b429", "#c98d0e"
    a(f'<g transform="translate({cx},{top})">')
    # caschetto dietro
    path("M0 4C-92 4 -128 74 -122 150C-120 204 -140 246 -118 262C-86 286 -46 262 -46 262H46C46 262 86 286 118 262C140 246 120 204 122 150C128 74 92 4 0 4Z", capelli, INK, 3.5)
    # gonna scozzese
    gonna = "M-92 466L-140 690H140L92 466Z"
    a(f'<clipPath id="gonna"><path d="{gonna}"/></clipPath>')
    path(gonna, "#2c4a9a")
    a('<g clip-path="url(#gonna)">')
    for x in range(-150, 160, 44):
        rect(x, 460, 12, 240, "#c8102e", extra='opacity=".85"')
        rect(x + 20, 460, 4, 240, "#f4f6fb", extra='opacity=".8"')
    for y in range(486, 700, 44):
        rect(-150, y, 300, 12, "#c8102e", extra='opacity=".85"')
        rect(-150, y + 20, 300, 4, "#f4f6fb", extra='opacity=".8"')
    a('</g>')
    path(gonna, "none", INK, 3.5)
    for dx in (-52, 0, 52):
        path(f"M{dx * .8} 478L{dx * 1.3} 688", "none", "#1c2f66", 3, 'opacity=".7"')
    # braccia
    braccio = "M70 300C120 318 138 384 136 456C134 500 124 526 104 540L76 516C92 484 96 420 84 376Z"
    for s in (-1, 1):
        a(f'<g transform="scale({s},1)">')
        path(braccio, maglia, INK, 3.5)
        path("M80 502l30 26M86 494l30 24", "none", costa, 4)
        ell(92, 540, 17, 15, pelle, INK, 3)
        a('</g>')
    # busto
    busto = "M-34 268C-72 278 -98 298 -102 334C-92 392 -84 436 -96 490C-40 510 40 510 96 490C84 436 92 392 102 334C98 298 72 278 34 268Z"
    path(busto, maglia, INK, 3.5)
    for dx in range(-78, 84, 18):
        path(f"M{dx} 474v18", "none", costa, 5)
    path("M-90 470Q0 494 90 470", "none", costa, 4)
    # collo e colletto
    path("M-28 228V276Q0 300 28 276V228Z", pelle, INK, 3.5)
    path("M-28 250Q0 268 28 250V260Q0 280 -28 260Z", ombra)
    path("M-30 268L-52 306Q-22 316 0 292Q22 316 52 306L30 268Q0 296 -30 268Z", "#fdfbf5", INK, 3)
    path("M-44 300Q0 340 44 300", "none", costa, 6)
    # spilla: un papavero
    papavero(52, 344, 17)
    path("M48 362q-4 12 -14 14M58 362q2 10 12 12", "none", "#3a7430", 4)
    # viso
    path("M-80 128C-82 78 -44 52 0 52C44 52 82 78 80 128C80 200 44 250 0 252C-44 250 -80 200 -80 128Z", pelle, INK, 3.5)
    for s in (-1, 1):
        a(f'<g transform="scale({s},1)">')
        ell(84, 160, 10, 17, pelle, INK, 3)
        circ(85, 180, 5.5, "#ffd34d", INK, 1.5)
        ell(50, 188, 17, 10, "#f28b82", extra='opacity=".5"')
        path("M14 122Q34 110 56 120", "none", "#7d3220", 5)
        ell(36, 150, 15, 17, "#fff", INK, 2.4)
        circ(34, 152, 11, "#4c8a5b"); circ(34, 152, 6, INK); circ(39, 146, 3.8, "#fff"); circ(30, 157, 1.8, "#fff")
        path("M19 140Q36 128 53 140", "none", INK, 4.5)
        a('</g>')
    # lentiggini
    for x, y in [(-58, 180), (-48, 186), (-40, 178), (40, 178), (48, 186), (58, 180), (-8, 178), (8, 178)]:
        circ(x, y, 2, "#c77d55")
    # occhiali tondi
    for s in (-1, 1):
        circ(36 * s, 152, 29, "#ffffff", None, 0, 'opacity=".16"')
        circ(36 * s, 152, 29, "none", "#33262c", 5)
        path(f"M{65 * s} 148L{82 * s} 144", "none", "#33262c", 5)
        path(f"M{20 * s} 134q{8 * s} -8 {18 * s} -6", "none", "#fff", 4, 'opacity=".9"')
    path("M-8 148Q0 140 8 148", "none", "#33262c", 5)
    # naso e bocca
    path("M1 164Q10 184 -3 190", "none", ombra, 4)
    path("M-30 204Q0 240 30 204Q0 218 -30 204Z", "#fff", "#b4493a", 4)
    # frangia laterale e ciocche davanti
    path("M-86 140C-100 66 -52 30 4 32C66 34 104 80 86 150C74 112 46 104 24 76C2 108 -40 124 -86 140Z", capelli, INK, 3.5)
    path("M-60 62Q-24 40 22 48", "none", luce, 7)
    for s in (-1, 1):
        a(f'<g transform="scale({s},1)">')
        path("M80 110C104 146 100 214 118 248C100 270 76 270 62 252C84 226 80 170 74 134Z", capelli, INK, 3)
        path("M92 148Q92 206 104 240", "none", luce, 4)
        a('</g>')
    a('</g>')

# ---------------------------------------------------------------- primo piano
def tavolo(y):
    path(f"M66 {y}H734L776 {y + 70}H24Z", "#fdfbf6", INK, 4)
    for x in range(40, 780, 46):
        path(f"M{x + (400 - x) * .1:.0f} {y + 4}L{x:.0f} {y + 66}", "none", "#2c49b5", 14, 'opacity=".22"')
    path(f"M47 {y + 26}H753M36 {y + 48}H764", "none", "#2c49b5", 10, 'opacity=".2"')
    rect(24, y + 70, 752, 34, "#fdfbf6", 0, INK, 4)
    for x in range(24, 770, 47):
        path(f"M{x} {y + 104}q23.5 28 47 0", "#fdfbf6", INK, 4)
    for x in (70, 690):
        rect(x, y + 118, 40, 172, "#a96c3f", 4, INK, 4)

def oggetti(y):
    # il libro
    path(f"M168 {y + 24}l158 -10l14 34l-166 12z", "#1f3a8a", INK, 3.5)
    path(f"M174 {y + 60}l166 -12v16l-166 12z", "#fff6e6", INK, 3)
    a(f'<text x="254" y="{y + 45}" text-anchor="middle" font-family="Baloo" font-size="28" fill="#ffd66b" transform="rotate(-4 254 {y + 40})">English</text>')
    # la teiera
    a(f'<g transform="translate(474,{y + 8})">')
    path("M-52 26c-30-6-34-40-12-44c10-1 16 6 16 6", "none", INK, 12)
    path("M-52 26c-30-6-34-40-12-44c10-1 16 6 16 6", "none", "#fff", 6)
    path("M38 -10c22-2 22-20 30-30l18 4c-4 30-22 50-44 52z", "#fff", INK, 3.5)
    path("M-56 2C-56 -34 -30 -46 0 -46S56 -34 56 2C56 38 30 56 0 56S-56 38 -56 2Z", "#fff", INK, 3.5)
    path("M-55 -4Q0 16 55 -4", "none", "#1f3a8a", 9)
    path("M-54 14Q0 34 54 14", "none", "#c8102e", 4)
    path("M-30 -44Q0 -62 30 -44Z", "#1f3a8a", INK, 3)
    circ(0, -60, 8, "#c8102e", INK, 2.5)
    a('</g>')
    for dx, c in [(590, "#c8102e"), (366, "#1f3a8a")]:
        ell(dx, y + 54, 46, 12, "#fff", INK, 3)
        path(f"M{dx - 28} {y + 14}h56c0 30 -12 40 -28 40s-28 -10 -28 -40z", "#fff", INK, 3.5)
        path(f"M{dx + 27} {y + 21}q24 -2 18 17q-5 11 -22 9", "none", INK, 5)
        ell(dx, y + 15, 26, 7, "#a9682e", INK, 2.5)
        path(f"M{dx - 24} {y + 30}h48", "none", c, 5)
        for k in (-10, 12):
            path(f"M{dx + k} {y - 2}c-10 -14 12 -20 0 -36", "none", "#fff", 5, 'opacity=".85"')
    # gli scones
    ell(668, y + 48, 62, 16, "#e8ecf7", INK, 3)
    for dx, dy in [(-30, 0), (26, 2), (-2, -24)]:
        a(f'<g transform="translate({668 + dx},{y + 40 + dy})">')
        path("M-26 0c0-22 52-22 52 0z", "#e3a957", INK, 3)
        rect(-24, -3, 48, 7, "#c8102e", 3)
        path("M-26 4c4 14 48 14 52 0z", "#d99a45", INK, 3)
        path("M-22 1h44", "none", "#fff", 5)
        a('</g>')
    # la bandierina
    path(f"M120 {y + 46}V{y - 92}", "none", INK, 5)
    bx, by, bw, bh = 122, y - 90, 78, 48
    rect(bx, by, bw, bh, "#1f3a8a", 0, INK, 2.5)
    path(f"M{bx} {by}L{bx + bw} {by + bh}M{bx + bw} {by}L{bx} {by + bh}", "none", "#fff", 10)
    path(f"M{bx} {by}L{bx + bw} {by + bh}M{bx + bw} {by}L{bx} {by + bh}", "none", "#c8102e", 4)
    path(f"M{bx + bw / 2} {by}v{bh}M{bx} {by + bh / 2}h{bw}", "none", "#fff", 16)
    path(f"M{bx + bw / 2} {by}v{bh}M{bx} {by + bh / 2}h{bw}", "none", "#c8102e", 9)
    ell(120, y + 50, 22, 8, "#ffd66b", INK, 3)

def corgi(x, y, s):
    pelo, bianco = "#dd8a32", "#fdf8ef"
    a(f'<g transform="translate({x},{y}) scale({s})">')
    path("M52 30c30 6 40-14 30-24", "none", INK, 26)
    path("M52 30c30 6 40-14 30-24", "none", pelo, 19)
    path("M-52 68C-66 24 -40 -22 0 -22C40 -22 66 24 52 68Z", pelo, INK, 3.5)
    path("M-28 68C-36 30 -20 0 0 0C20 0 36 30 28 68Z", bianco)
    for dx in (-26, 26):
        ell(dx, 70, 18, 11, bianco, INK, 3.5)
        path(f"M{dx - 5} 66v10M{dx + 5} 66v10", "none", INK, 2)
    for k in (-1, 1):
        a(f'<g transform="scale({k},1)">')
        path("M14 -86L50 -130Q64 -100 52 -58Z", pelo, INK, 3.5)
        path("M26 -86L48 -112Q54 -94 46 -72Z", "#f2a3ab")
        a('</g>')
    path("M-52 -52C-52 -94 -26 -104 0 -104C26 -104 52 -94 52 -52C52 -24 30 -6 0 -6C-30 -6 -52 -24 -52 -52Z", pelo, INK, 3.5)
    path("M0 -100C8 -80 12 -62 30 -48C40 -30 24 -10 0 -10C-24 -10 -40 -30 -30 -48C-12 -62 -8 -80 0 -100Z", bianco)
    for dx in (-22, 22):
        ell(dx, -60, 7, 9, INK); circ(dx + 2.4, -64, 2.6, "#fff")
    path("M-9 -40h18q-2 11 -9 11t-9 -11z", INK)
    path("M0 -29v8M-14 -24q7 8 14 3q7 5 14 -3", "none", INK, 2.6)
    path("M-8 -17q8 20 16 0z", "#ee7b85", INK, 2)
    path("M-38 -10Q0 10 38 -10", "none", "#1f3a8a", 9)
    circ(0, 6, 8, "#ffd34d", INK, 2)
    a('</g>')

# ---------------------------------------------------------------- titolo
def titolo():
    colori = ["#1f3a8a", "#d91e36", "#e8920c", "#1f9a5d", "#7a4fc4"]
    def parola(testo, y, dim, cols, spazio):
        i = 0
        spans = []
        for ch in testo:
            if ch == " ":
                spans.append('<tspan> </tspan>')
                continue
            spans.append(f'<tspan fill="{cols[i % len(cols)]}">{ch}</tspan>')
            i += 1
        a(f'<text x="400" y="{y}" text-anchor="middle" font-family="Baloo" font-size="{dim}" letter-spacing="{spazio}" '
          f'stroke="#fff" stroke-width="13" paint-order="stroke" stroke-linejoin="round">{"".join(spans)}</text>')
    parola("ENGLISH", 180, 132, colori, 4)
    parola("with Poppy", 272, 86, ["#1b2a6b"], 1)

def copertina():
    S.clear()
    random.seed(11)
    cielo()
    bandierine(14, 60, 17, ["#d91e36", "#fdfbf6", "#1f3a8a", "#f2b632", "#1f9a5d"])
    titolo()
    occhio(622, 640, 128)
    parlamento(182, 900, 190)
    big_ben(96, 900)
    ponte(520, 900)
    fiume(880, 110)
    # il bus passa sul ponte
    bus(650, 846, .62)
    for x, w, h, muro, porta in [(-18, 118, 120, "#f4d9b8", "#1f3a8a"), (102, 112, 132, "#e8b6a4", "#1f9a5d")]:
        casa(x, 1012, w, h, muro, porta)
    casa(688, 1012, 124, 126, "#cfe0d0", "#d91e36")
    path(f"M0 986C160 962 330 1000 470 984C600 968 710 978 800 964V{H}H0Z", "url(#prato)")
    path(f"M0 1110C200 1086 600 1086 800 1110V{H}H0Z", "#dcc7a4")
    for riga in range(9):
        for k in range(15):
            ell(k * 58 + (riga % 2) * 29 - 10, 1136 + riga * 36, 25, 12, "#cfb68c", extra='opacity=".75"')
    albero(40, 912, 1.0)
    albero(768, 900, .9)
    cabina(236, 1080, .92)
    for x, s in [(300, .75), (322, .9), (522, .85), (546, .7), (706, .95), (734, .75)]:
        narciso(x, 1108 + random.uniform(-6, 6), s)
    poppy(400, 610)
    tavolo(1150)
    oggetti(1150)
    corgi(166, 1336, .98)
    for x, y, r in [(302, 1388, 14), (346, 1362, 10), (500, 1394, 12), (556, 1366, 9), (628, 1390, 14), (690, 1358, 10), (64, 1402, 11), (752, 1396, 12)]:
        path(f"M{x} {y + 40}V{y}", "none", "#4c8a3f", 4)
        papavero(x, y, r)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">'
            + "".join(S) + "</svg>")

(QUI / "copertina.svg").write_text(copertina(), encoding="utf-8")
