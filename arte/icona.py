#!/usr/bin/env python3
"""L'icona dell'app: il bulldog Biscuit in una tazza da tè con la Union Jack (disegno originale).
Uso: python3 arte/icona.py && node arte/icona.js  -> arte/icona.svg e le PNG in icons/"""
import math, pathlib

QUI = pathlib.Path(__file__).parent
INK = '#3a2233'
L = f'stroke="{INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"'
S = []
a = S.append

# cielo con i raggi
a('<defs><radialGradient id="cielo" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#d9f3ff"/><stop offset="1" stop-color="#4fb0ee"/></radialGradient>'
  '<clipPath id="tazza"><path d="M104 300H408C408 392 350 448 256 448S104 392 104 300Z"/></clipPath></defs>')
a('<rect width="512" height="512" fill="url(#cielo)"/>')
for k in range(12):
    t1, t2 = math.radians(k * 30), math.radians(k * 30 + 14)
    a(f'<path d="M256 230L{256 + 460 * math.cos(t1):.0f} {230 + 460 * math.sin(t1):.0f}L{256 + 460 * math.cos(t2):.0f} {230 + 460 * math.sin(t2):.0f}Z" fill="#fff" opacity=".22"/>')
a('<g id="soggetto">')

# piattino
a(f'<ellipse cx="256" cy="446" rx="190" ry="34" fill="#fff" {L}/>')
a('<ellipse cx="256" cy="444" rx="152" ry="20" fill="none" stroke="#cf1f2e" stroke-width="7"/>')
# manico
a(f'<path d="M394 318c62-10 76 34 46 62c-20 19-48 27-70 22" fill="none" stroke="{INK}" stroke-width="40" stroke-linecap="round"/>')
a('<path d="M394 318c62-10 76 34 46 62c-20 19-48 27-70 22" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round"/>')

# orecchie
for d, dentro in (('M160 130C112 92 74 116 76 176c1 34 14 54 32 50c24-6 40-40 62-58Z', 'M150 142c-30-18-52-4-52 30c0 20 6 32 14 32c13-3 24-30 46-46Z'),
                  ('M352 130C400 92 438 116 436 176c-1 34-14 54-32 50c-24-6-40-40-62-58Z', 'M362 142c30-18 52-4 52 30c0 20-6 32-14 32c-13-3-24-30-46-46Z')):
    a(f'<path d="{d}" fill="#b9733c" {L}/><path d="{dentro}" fill="#f29c9a"/>')
# testa
a(f'<path d="M256 96C172 96 124 148 122 214c-24 30-30 66-14 96h296c16-30 10-66-14-96C388 148 340 96 256 96Z" fill="#dd9a55" {L}/>')
# macchia bianca: fronte e muso
a('<path d="M236 100q20-4 40 0c2 44 6 76 22 100c50 8 82 44 74 82q-4 14-14 22H154q-10-8-14-22c-8-38 24-74 74-82c16-24 20-56 22-100Z" fill="#fff8ee"/>')
# occhi grandi
a('<g transform="translate(0 -16)">')
for x in (189, 323):
    a(f'<ellipse cx="{x}" cy="198" rx="24" ry="27" fill="{INK}"/><circle cx="{x + 8}" cy="188" r="9.5" fill="#fff"/><circle cx="{x - 8}" cy="209" r="4.5" fill="#fff"/>')
a(f'<path d="M166 157q22-17 46-5M346 157q-22-17-46-5" fill="none" stroke="#8a4f28" stroke-width="7" stroke-linecap="round"/>')
a('</g>')
# guance, naso, bocca e lingua
a('<g transform="translate(0 -24)">')
a('<ellipse cx="146" cy="250" rx="22" ry="13" fill="#f4807f" opacity=".6"/><ellipse cx="366" cy="250" rx="22" ry="13" fill="#f4807f" opacity=".6"/>')
a(f'<path d="M238 268h36q2 40-18 40t-18-40Z" fill="#f0727f" {L}/><path d="M256 272v20" stroke="#c94a5c" stroke-width="5" stroke-linecap="round"/>')
a(f'<path d="M196 270q28 22 60-16q32 38 60 16" fill="none" {L}/>')
a(f'<path d="M222 222q34-18 68 0q4 20-34 36q-38-16-34-36Z" fill="{INK}"/><ellipse cx="243" cy="224" rx="10" ry="5" fill="#fff" opacity=".7"/>')
a('</g>')

# coroncina storta
a(f'<g transform="rotate(14 318 92)"><path d="M274 116l-8-62l30 24l22-42l22 42l30-24l-8 62Z" fill="#ffd33d" {L}/>'
  f'<circle cx="266" cy="52" r="9" fill="#ffd33d" {L}/><circle cx="318" cy="34" r="9" fill="#ffd33d" {L}/><circle cx="370" cy="52" r="9" fill="#ffd33d" {L}/>'
  '<circle cx="318" cy="96" r="10" fill="#cf1f2e"/><circle cx="290" cy="98" r="6" fill="#2c49b5"/><circle cx="346" cy="98" r="6" fill="#2c49b5"/></g>')

# tazza con la Union Jack
a('<g clip-path="url(#tazza)"><rect x="100" y="296" width="312" height="156" fill="#1f3a8a"/>'
  '<path d="M104 300L408 448M408 300L104 448" stroke="#fff" stroke-width="42"/><path d="M104 300L408 448M408 300L104 448" stroke="#cf1f2e" stroke-width="15"/>'
  '<path d="M256 296V452M100 366H412" stroke="#fff" stroke-width="62"/><path d="M256 296V452M100 366H412" stroke="#cf1f2e" stroke-width="34"/></g>')
a(f'<path d="M104 300H408C408 392 350 448 256 448S104 392 104 300Z" fill="none" {L}/>')
a(f'<rect x="94" y="288" width="324" height="24" rx="12" fill="#fff" {L}/>')
# zampette sul bordo
for x in (150, 362):
    a(f'<path d="M{x - 36} 298c0-44 72-44 72 0c0 22-18 24-36 24s-36-2-36-24Z" fill="#fff8ee" {L}/>')
    a(f'<path d="M{x - 12} 304v16M{x + 12} 304v16" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
a('</g>')

(QUI / 'icona.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' + ''.join(S) + '</svg>\n')
