/* English — le illustrazioni dell'app, disegnate in SVG: nessuna immagine esterna.
   La scena di Londra in cima alla home (cielo secondo l'ora, meteo, stagione),
   la campagna inglese sullo sfondo, i motivi delle tessere e le piccole scene. */
'use strict';

const DIS = (() => {
  // numeri «casuali» ripetibili: il disegno è lo stesso a ogni apertura
  const sorte = seme => { let s = (seme >>> 0) % 2147483647 || 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
  const f = n => Math.round(n * 10) / 10;
  const mix = (a, b, t) => {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const m = k => Math.round(((x >> k) & 255) * (1 - t) + ((y >> k) & 255) * t);
    return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1);
  };
  const R = (x, y, w, h, fill, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${extra}/>`;
  const C = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
  const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const S = (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

  /* ---------- l'ora, il meteo, la stagione ---------- */
  function momento(d = new Date()) {
    const h = d.getHours();
    return h >= 5 && h < 10 ? 'mattina' : h >= 10 && h < 17 ? 'giorno' : h >= 17 && h < 21 ? 'sera' : 'notte';
  }
  function stagione(d = new Date()) {
    const m = d.getMonth();
    return m === 11 || m < 2 ? 'inverno' : m < 5 ? 'primavera' : m < 8 ? 'estate' : 'autunno';
  }
  // Il cielo della scena cambia ogni giorno: stesso giorno, stesso tempo.
  function meteo(d = new Date()) {
    const g = sorte(d.getFullYear() * 1000 + d.getMonth() * 37 + d.getDate() * 101)();
    const s = stagione(d);
    const lista = s === 'inverno' ? [['snow', .3], ['rain', .25], ['cloudy', .2], ['sunny', .25]]
      : s === 'autunno' ? [['rain', .35], ['windy', .2], ['cloudy', .2], ['sunny', .25]]
        : s === 'primavera' ? [['sunny', .45], ['rain', .25], ['windy', .15], ['cloudy', .15]]
          : [['sunny', .65], ['cloudy', .15], ['rain', .2]];
    let t = 0;
    for (const [m, p] of lista) { t += p; if (g < t) return m; }
    return 'sunny';
  }
  const METEO_FRASE = {
    sunny: ['☀️', 'It’s sunny', 'C’è il sole'],
    rain: ['☔', 'It’s raining', 'Sta piovendo'],
    snow: ['❄️', 'It’s snowing', 'Sta nevicando'],
    cloudy: ['☁️', 'It’s cloudy', 'È nuvoloso'],
    windy: ['🍃', 'It’s windy', 'C’è vento'],
    night: ['🌙', 'It’s a clear night', 'È una notte serena'],
  };

  /* ---------- la scena di Londra ---------- */
  function union(x, y, w, h) {
    const k = `u${Math.round(x)}${Math.round(y)}`;
    return `<g transform="translate(${f(x)} ${f(y)})"><clipPath id="${k}"><rect width="${w}" height="${h}"/></clipPath>
      <g clip-path="url(#${k})">${R(0, 0, w, h, '#1f3a8a')}
      ${S(`M0 0L${w} ${h}M${w} 0L0 ${h}`, '#fff', h * .22)}${S(`M0 0L${w} ${h}M${w} 0L0 ${h}`, '#d0222f', h * .09)}
      ${S(`M${w / 2} 0V${h}M0 ${h / 2}H${w}`, '#fff', h * .34)}${S(`M${w / 2} 0V${h}M0 ${h / 2}H${w}`, '#d0222f', h * .2)}</g></g>`;
  }

  function scena({ quando = momento(), stag = stagione(), tempo = meteo(), ora = new Date() } = {}) {
    const notte = quando === 'notte', sera = quando === 'sera', luce = notte || sera;
    const brutto = tempo === 'rain' || tempo === 'snow' || tempo === 'cloudy';
    let cielo = { mattina: ['#8ecdf6', '#fde4c6'], giorno: ['#7cc0f0', '#dff1fd'], sera: ['#4f4587', '#f8a77c'], notte: ['#0a102b', '#2a3568'] }[quando];
    if (brutto) cielo = cielo.map((c, i) => mix(c, notte ? '#1b2036' : i ? '#d5dbe3' : '#8793a6', .6));
    // tutti i colori del paesaggio passano da qui: di notte blu, di sera caldi
    const t = c => notte ? mix(c, '#121a40', .56) : sera ? mix(c, '#a0486c', .22) : brutto ? mix(c, '#8b97aa', .22) : c;
    const vetro = luce ? '#ffd772' : t('#6f5636');
    const pietra = t('#dcb26c'), pietra2 = t('#b98a46'), ombra = t('#9d7038'), tetto = t('#41506a'), oro = luce ? '#f7c64b' : t('#e3a62a');
    const rosso = t('#cf1f2e'), rossoS = t('#9c1420'), crema = luce ? '#ffe59a' : t('#f6eedc');
    const tbPietra = t('#d9cdb6'), tbOmbra = t('#b6a689'), azzurro = t('#3f86c6'), bianco = t('#f4f7fb');
    const lontano = notte ? '#2b3766' : sera ? '#8c6a9a' : brutto ? '#a9b6c8' : '#a3c3e1';
    const chioma = stag === 'autunno' ? ['#d9802b', '#e9a23b', '#b9591f'] : stag === 'inverno' ? null : stag === 'primavera' ? ['#7cbb52', '#9ccf68', '#f3b3c6'] : ['#4f9a47', '#69b255', '#3f8440'];
    const neve = stag === 'inverno';
    const r = sorte(7);
    let o = '';

    // cielo, stelle, sole o luna
    o += `<defs><linearGradient id="lon-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cielo[0]}"/><stop offset=".8" stop-color="${cielo[1]}"/></linearGradient>
      <linearGradient id="lon-fiume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t('#77b4dd')}"/><stop offset="1" stop-color="${t('#3f79ac')}"/></linearGradient></defs>`;
    o += R(0, 0, 900, 172, 'url(#lon-cielo)');
    if (notte && !brutto) for (let i = 0; i < 70; i++) o += C(r() * 900, r() * 80, r() * .9 + .35, '#fff', `class="stella" style="animation-delay:${f(r() * 4)}s" opacity="${f(.35 + r() * .6)}"`);
    if (!brutto) {
      if (notte) o += C(468, 30, 11, '#f6f0cf') + C(473, 27, 10, cielo[0]);
      else if (sera) o += C(462, 92, 17, '#ffb266') + C(462, 92, 26, '#ffb266', 'opacity=".25"');
      else {
        const y = quando === 'mattina' ? 48 : 30;
        o += C(470, y, 20, '#ffe38a', 'opacity=".45" class="alone"') + C(470, y, 12.5, '#ffd23f');
      }
    }
    // nuvole
    const nuvola = (x, y, s, dur, op = .95) => `<g class="nuvola" style="animation-duration:${dur}s"><g transform="translate(${x} ${y}) scale(${s})" fill="${notte ? '#46507c' : sera ? '#f2c3b4' : brutto ? '#eef1f5' : '#fff'}" opacity="${notte ? .7 : op}">
      <ellipse cx="0" cy="6" rx="30" ry="9"/><circle cx="-11" cy="0" r="11"/><circle cx="6" cy="-5" r="14"/><circle cx="20" cy="3" r="9"/></g></g>`;
    o += nuvola(285, 34, .8, 46) + nuvola(540, 24, .9, 60) + nuvola(640, 58, .6, 52) + nuvola(130, 46, 1, 70) + nuvola(780, 30, 1.1, 64);
    if (brutto) o += nuvola(395, 14, 1.2, 80) + nuvola(235, 6, 1.4, 90) + nuvola(520, 56, 1, 58, .8) + nuvola(700, 8, 1.3, 75);
    if (!notte && !brutto) o += S('M405 40q4-5 8 0q4-5 8 0M430 52q3-4 6 0q3-4 6 0', t('#3c4a6b'), 1.2, 'opacity=".55"');

    // profilo lontano: la City, lo Shard, la cupola di St Paul
    let lon = `M0 138V112h24v-14h18v20h20V96h16v42h18v-30h26v-12h14v42h30v-24h20v24h30V118h14V96l8-10l8 10v42h22v-30h24v30h40v-22h16v-12h22v34h36v-20h12v-22h16v42h30V118h20v20h30v-28h16v-14h22v42h24v-34h12v34h20v-22h34v22h26V104h18v34h28v-26h30v26h40v-34h22v34h38v-20h26v20h24v-30h20v30h30V152H0z`;
    o += P(lon, lontano, 'opacity=".85"');
    o += P('M222 138L229 52L236 138Z', mix(lontano, '#ffffff', .18)) + S('M229 52V138', mix(lontano, '#5070a0', .3), .8, 'opacity=".5"');
    o += R(694, 108, 40, 30, lontano) + R(702, 96, 24, 14, lontano) + P('M701 97C701 80 707 72 714 71C721 72 727 80 727 97Z', lontano) + R(711, 62, 6, 10, lontano) + S('M714 63V54M710 57h8', lontano, 1.6);
    o += P('M762 138C756 112 764 88 772 82C780 88 788 112 782 138Z', mix(lontano, '#ffffff', .12));
    if (luce) for (let i = 0; i < 90; i++) o += R(r() * 890, 104 + r() * 32, 1.6, 2, '#ffd772', `opacity="${f(.35 + r() * .5)}"`);

    // le Houses of Parliament
    o += R(345, 109, 98, 29, pietra) + R(344, 106, 100, 4, pietra2);
    for (let x = 348; x < 424; x += 6) o += P(`M${x - 1.3} 106L${x} 97L${x + 1.3} 106Z`, pietra2);
    for (let x = 349; x < 424; x += 6) o += P(`M${x - 1.3} 121v-6q1.3-3 2.6 0v6z`, vetro) + P(`M${x - 1.3} 134v-7q1.3-3 2.6 0v7z`, vetro);
    o += R(383, 90, 14, 18, pietra2) + P('M383 90L390 66L397 90Z', tetto) + R(389.4, 60, 1.2, 8, oro) + P('M386 97v-4q1.5-3 3 0v4zM391 97v-4q1.5-3 3 0v4z', vetro);
    // la torre Victoria con la bandiera
    o += R(425, 70, 20, 68, pietra) + R(423.5, 64, 4, 74, pietra2) + R(442.5, 64, 4, 74, pietra2) + R(423.5, 68, 23, 4, pietra2);
    o += P('M423 64l2.5-7l2.5 7zM442 64l2.5-7l2.5 7z', tetto);
    for (const y of [78, 96, 114]) o += P(`M429 ${y + 12}v-9q2.5-4 5 0v9zM436 ${y + 12}v-9q2.5-4 5 0v9z`, vetro);
    o += R(434.6, 40, 1.4, 30, t('#6d6d6d')) + `<g class="bandiera">${union(436, 41, 17, 10.5)}</g>`;

    // la Elizabeth Tower (il Big Ben è la campana) con l'ora vera
    const h = ora.getHours() % 12, m = ora.getMinutes();
    let bb = R(-13, -6, 26, 6, pietra2) + R(-11, -74, 22, 68, pietra);
    for (const x of [-7, -3.4, .2, 3.8, 7.4]) bb += R(x - .5, -72, .9, 64, pietra2, 'opacity=".75"');
    for (const y of [-62, -44, -26]) bb += R(-5.6, y, 2.4, 8, vetro) + R(-1, y, 2.4, 8, vetro) + R(3.6, y, 2.4, 8, vetro);
    bb += R(-13.6, -78, 27.2, 4.4, pietra2) + R(-13, -101, 26, 23, pietra) + R(-13.6, -104, 2.4, 26, ombra) + R(11.2, -104, 2.4, 26, ombra);
    bb += P('M-14 -104l1.8-7l1.8 7zM10.4 -104l1.8-7l1.8 7z', tetto);
    bb += C(0, -89.5, 10, oro) + C(0, -89.5, 8.3, luce ? '#fff1bd' : '#fffaf0');
    for (let k = 0; k < 12; k++) bb += R(-.35, -97.2, .7, 1.4, '#2b2b33', `transform="rotate(${k * 30} 0 -89.5)"`);
    bb += `<g class="lancette">${S('M0 -89.5v-4.6', '#23232b', 1.5, `transform="rotate(${h * 30 + m / 2} 0 -89.5)"`)}${S('M0 -89.5v-6.8', '#23232b', 1, `transform="rotate(${m * 6} 0 -89.5)"`)}</g>` + C(0, -89.5, 1, '#23232b');
    bb += R(-14, -105, 28, 3.6, pietra2) + R(-11.5, -113, 23, 8, pietra);
    for (let x = -9; x < 9; x += 4) bb += R(x, -111.5, 2.2, 6, ombra);
    bb += P('M-13 -113L-6.5 -125H6.5L13 -113Z', tetto) + S('M-13 -113L-6.5 -125M13 -113L6.5 -125', oro, .9) + R(-5.4, -132, 10.8, 7, pietra) + R(-3.6, -130.6, 2, 4.6, vetro) + R(1.6, -130.6, 2, 4.6, vetro);
    bb += P('M-6.6 -132L0 -149L6.6 -132Z', tetto) + S('M0 -149V-156M-1.8 -153.4h3.6', oro, 1.1) + C(0, -149, 1.4, oro);
    if (neve) bb += S('M-12 -113L-6.4 -124.4H6.4L12 -113', '#fff', 1.8) + S('M-6 -133L0 -148L6 -133', '#fff', 1.2);
    o += `<g transform="translate(330 138) scale(.86)" data-tocco="bigben" role="button" aria-label="Che ora è?">${R(-18, -160, 36, 160, 'transparent')}${bb}</g>`;

    // il London Eye
    const cx = 492, cy = 92;
    let ruota = C(cx, cy, 41, 'none', `stroke="${bianco}" stroke-width="2.2"`) + C(cx, cy, 36.5, 'none', `stroke="${bianco}" stroke-width=".8"`);
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; ruota += S(`M${cx} ${cy}L${f(cx + 41 * Math.cos(a))} ${f(cy + 41 * Math.sin(a))}`, bianco, .55); }
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; ruota += `<ellipse cx="${f(cx + 43.5 * Math.cos(a))}" cy="${f(cy + 43.5 * Math.sin(a))}" rx="3.4" ry="2.5" fill="${luce ? '#9fd0ff' : t('#6ea6d8')}" stroke="${bianco}" stroke-width=".7"/>`; }
    o += `<g data-tocco="eye" role="button" aria-label="London Eye">${S(`M${cx} ${cy}L478 139M${cx} ${cy}L506 139`, bianco, 2.6)}<g class="ruota" style="transform-origin:${cx}px ${cy}px">${ruota}</g>${C(cx, cy, 3.6, bianco)}${C(cx, cy, 45, 'transparent')}</g>`;

    // il fiume e la barca
    o += R(0, 132, 900, 18, 'url(#lon-fiume)');
    for (let i = 0; i < 46; i++) { const x = r() * 900, y = 135 + r() * 12; o += S(`M${f(x)} ${f(y)}q3-1.6 6 0`, '#fff', .8, `class="onda" opacity="${f(.25 + r() * .35)}" style="animation-delay:${f(r() * 3)}s"`); }
    o += `<g class="barca"><path d="M448 141h34l-5 7h-25z" fill="${t('#33456b')}"/>${R(454, 135.5, 21, 5.5, bianco)}${R(457, 137, 3, 2.4, vetro)}${R(463, 137, 3, 2.4, vetro)}${R(469, 137, 3, 2.4, vetro)}${R(462, 131, 3, 5, rosso)}</g>`;

    // il Tower Bridge
    let tb = '';
    const torre = x => {
      let g = P(`M${x - 6} 128h32l4 10h-40z`, t('#a8a092')) + R(x, 66, 20, 62, tbPietra) + R(x, 66, 3, 62, tbOmbra) + R(x + 17, 66, 3, 62, tbOmbra);
      g += R(x - 1, 63, 22, 4, tbOmbra) + R(x - 1, 86, 22, 2.4, tbOmbra);
      for (const y of [71, 91]) g += P(`M${x + 6} ${y + 11}v-8q2-4 4 0v8zM${x + 12} ${y + 11}v-8q2-4 4 0v8z`, vetro);
      g += P(`M${x + 4} 112V105q6-9 12 0v7z`, t('#5b5244'));
      g += R(x - 2, 58, 4.4, 70, tbOmbra) + R(x + 17.6, 58, 4.4, 70, tbOmbra) + P(`M${x - 3} 58l3.2-10l3.2 10zM${x + 16.6} 58l3.2-10l3.2 10z`, tetto);
      g += P(`M${x + 4} 64L${x + 10} 41L${x + 16} 64Z`, tetto) + S(`M${x + 10} 41v-6`, oro, 1) + C(x + 10, 35, 1.2, oro);
      if (neve) g += S(`M${x + 5} 62L${x + 10} 43L${x + 15} 62`, '#fff', 1.6);
      return g;
    };
    // catene e passerelle
    tb += S('M541 70Q534 104 508 113M636 70Q643 104 668 113', azzurro, 3.4) + S('M541 70Q534 104 508 113M636 70Q643 104 668 113', bianco, 1);
    for (const x of [514, 520, 526, 532]) tb += S(`M${x} ${f(112 - (x - 508) * .7)}V113`, azzurro, .9);
    for (const x of [644, 650, 656, 662]) tb += S(`M${x} ${f(112 - (668 - x) * .7)}V113`, azzurro, .9);
    tb += R(560, 71, 56, 3.6, azzurro) + R(560, 80, 56, 3, azzurro);
    for (let x = 562; x < 612; x += 7) tb += S(`M${x} 74.6l7 5.4M${x + 7} 74.6l-7 5.4`, bianco, .8);
    tb += torre(541) + torre(615);
    tb += R(505, 112, 36, 5.6, azzurro) + R(635, 112, 36, 5.6, azzurro) + S('M505 112.6H541M635 112.6H671', bianco, 1);
    tb += `<g class="ponte"><g class="basc-sx" style="transform-origin:561px 115px">${R(561, 112, 27.2, 5.6, azzurro)}${S('M562 112.6h25', bianco, 1)}</g><g class="basc-dx" style="transform-origin:615px 115px">${R(587.8, 112, 27.2, 5.6, azzurro)}${S('M589 112.6h25', bianco, 1)}</g></g>`;
    tb += `<g class="veliero" opacity="0"><path d="M574 141h28l-4 6h-20z" fill="${t('#5a3b24')}"/>${S('M588 141V96', t('#5a3b24'), 1.4)}${P('M589 99q14 6 0 22z', bianco)}${P('M587 104q-11 6 0 18z', bianco)}${R(588, 92, 6, 4, rosso)}</g>`;
    o += `<g data-tocco="bridge" role="button" aria-label="Tower Bridge">${tb}${R(530, 40, 116, 90, 'transparent')}</g>`;

    // lungofiume, strada
    o += R(0, 147, 900, 4, t('#8d8073')) + R(0, 150, 900, 22, t('#565b6d')) + R(0, 150, 900, 1.4, t('#d5dae2'));
    for (let x = 6; x < 900; x += 22) o += R(x, 160.4, 11, 1.4, t('#e8e8e8'), 'opacity=".85"');
    if (neve) o += R(0, 147, 900, 2, '#fff', 'opacity=".8"');

    // alberi, cabina, cassetta della posta, lampioni
    const albero = (x, y, s) => {
      let g = R(x - 1.6 * s, y - 14 * s, 3.2 * s, 14 * s, t('#6b4a30'));
      if (!chioma) {
        g += S(`M${x} ${y - 12 * s}l${-7 * s} ${-9 * s}M${x} ${y - 14 * s}l${6 * s} ${-10 * s}M${x} ${y - 16 * s}v${-9 * s}`, t('#6b4a30'), 1.3 * s);
        if (neve) g += C(x - 6 * s, y - 21 * s, 2.4 * s, '#fff') + C(x + 6 * s, y - 24 * s, 2.4 * s, '#fff');
        return g;
      }
      return g + C(x - 6 * s, y - 18 * s, 7.5 * s, t(chioma[0])) + C(x + 6 * s, y - 19 * s, 7.5 * s, t(chioma[2])) + C(x, y - 26 * s, 9 * s, t(chioma[1]));
    };
    o += albero(294, 148, 1.05) + albero(195, 148, 1) + albero(680, 147, .9) + albero(820, 148, 1.1) + albero(92, 148, .95) + albero(462, 149, .55);
    let box = R(257, 122, 18, 30, rosso, 'rx="1"') + P('M257 122q9-9 18 0z', rosso) + C(266, 118.6, 1.1, oro) + R(259, 123, 14, 3.4, crema) + R(259.6, 128.6, 12.8, 21, crema);
    for (const x of [263.6, 268.4]) box += R(x, 128.6, 1, 21, rosso);
    for (const y of [132.6, 136.8, 141, 145.2]) box += R(259.6, y, 12.8, 1, rosso);
    box += R(256, 150, 20, 3, rossoS);
    if (neve) box += S('M258 121q8-7 16 0', '#fff', 2);
    o += `<g data-tocco="phone" role="button" aria-label="Cabina telefonica">${box}${R(252, 112, 28, 42, 'transparent')}</g>`;
    o += `<g data-tocco="post" role="button" aria-label="Cassetta della posta">${R(304, 136, 11, 16, rosso, 'rx="1.6"')}<ellipse cx="309.5" cy="136.4" rx="6.8" ry="2.4" fill="${rossoS}"/><ellipse cx="309.5" cy="134.6" rx="4.6" ry="2" fill="${rosso}"/>${R(306.4, 140.6, 6.2, 1.4, '#3a0a10')}${R(304, 149.6, 11, 3, '#22222a')}${R(299, 126, 21, 28, 'transparent')}</g>`;
    for (const x of [458, 523, 640, 235]) {
      o += R(x - .9, 122, 1.8, 29, t('#23262f')) + P(`M${x - 3.4} 122l1-6h4.8l1 6z`, luce ? '#ffe49a' : t('#cfe3ee')) + P(`M${x - 3.6} 116l3.6-3l3.6 3z`, t('#23262f'));
      if (luce) o += C(x, 119, 9, '#ffd76a', 'opacity=".25"');
    }

    // il taxi nero e il bus a due piani che passano
    o += `<g class="taxi"><g transform="translate(0 160)">${P('M0 0v-5l4-1l4-6h13l5 6l3 1v5z', notte ? '#0b0b10' : '#1f2029')}${P('M9.4 -6.4l2.8-4.2h4.2v4.2zM17.8 -10.6h2.8l3.6 4.2h-6.4z', luce ? '#ffe39b' : '#bcd7ea')}${R(11, -14.6, 6, 2.6, '#f4c542')}${C(6, 0, 2.6, '#101014')}${C(22, 0, 2.6, '#101014')}</g></g>`;
    let bus = R(0, -27, 48, 25, rosso, 'rx="5"') + R(0, -14.6, 48, 2.6, crema);
    for (const x of [3.6, 11.4, 19.2, 27, 34.8]) bus += R(x, -23.8, 6.2, 6.8, luce ? '#ffe39b' : t('#cfe8f8'), 'rx="1"');
    for (const x of [3.6, 11.4, 19.2, 27]) bus += R(x, -10.4, 6.2, 5.6, luce ? '#ffe39b' : t('#cfe8f8'), 'rx="1"');
    bus += R(35.4, -10.4, 5.4, 8.4, t('#53131a')) + R(42.2, -23.8, 4.4, 12, luce ? '#ffe39b' : t('#cfe8f8'), 'rx="1.6"') + R(15, -26.4, 16, 2.4, '#ffd34d', 'rx="1"');
    bus += C(10, -2, 4.4, '#15161c') + C(10, -2, 1.7, '#9aa0ab') + C(37, -2, 4.4, '#15161c') + C(37, -2, 1.7, '#9aa0ab') + R(46.6, -8, 2.4, 3, '#ffe9a0');
    o += `<g class="bus-corre"><g transform="translate(0 169.4)" data-tocco="bus" role="button" aria-label="Autobus">${bus}${R(-4, -32, 56, 34, 'transparent')}</g></g>`;

    // il tempo che fa
    if (tempo === 'rain') {
      // un motivo alto 60 ripetuto: così la pioggia scorre senza scatti
      const gocce = Array.from({ length: 70 }, () => [r() * 1000, r() * 60]);
      let d = '';
      for (let k = -1; k < 4; k++) for (const [x, y] of gocce) d += `M${f(x - k * 21)} ${f(y + k * 60)}l-3 8.5`;
      o += `<g class="pioggia">${S(d, notte ? '#8fa6d8' : '#eaf4ff', .9, 'opacity=".72"')}</g>`;
    } else if (tempo === 'snow') {
      const fiocchi = Array.from({ length: 26 }, () => [r() * 900, r() * 40, r() * 1.4 + .8, f(.6 + r() * .4)]);
      let g = '';
      for (let k = -1; k < 5; k++) for (const [x, y, rr, op] of fiocchi) g += C(x + (k % 2 ? 9 : 0), y + k * 40, rr, '#fff', `opacity="${op}"`);
      o += `<g class="neve">${g}</g>`;
    } else if (stag === 'autunno' || (tempo === 'windy' && chioma)) {
      const col = stag === 'autunno' ? ['#e07b24', '#c94f1c', '#eaa53a'] : ['#8cc457', '#f3b3c6', '#bfe08a'];
      for (let i = 0; i < 9; i++) o += `<g class="foglia" style="animation-delay:${f(-r() * 9)}s;animation-duration:${f(7 + r() * 5)}s"><path transform="translate(${f(270 + r() * 380)} -6)" d="M0 0q4-3 7 0q-3 4-7 0z" fill="${col[i % 3]}"/></g>`;
    }
    return `<svg class="londra" viewBox="0 0 900 172" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${o}</svg>`;
  }

  /* ---------- la campagna sullo sfondo ---------- */
  function campagna({ stag = stagione(), buio = false } = {}) {
    const r = sorte(11);
    const t = c => buio ? mix(c, '#0f1530', .72) : c;
    const P4 = {
      inverno: { lontano: '#c5d6e6', colli: ['#d8e4ee', '#c9dae8', '#e9f0f6'], campi: ['#eef3f8', '#dde8f1', '#f7fafc', '#d3e0ec'], siepe: '#8ea3a0', prato: '#e8eef5', erba: '#a9bcc8' },
      primavera: { lontano: '#b3d4cf', colli: ['#a6cf8c', '#8ec16f', '#b5da8d'], campi: ['#b8de86', '#9dcf6e', '#f3e27a', '#c9e59b'], siepe: '#5f8f45', prato: '#8fc766', erba: '#6aa548' },
      estate: { lontano: '#aecbd6', colli: ['#9cc57c', '#82b463', '#b9cf78'], campi: ['#e8d47a', '#a7cb6c', '#d8c66a', '#8fbb5d'], siepe: '#56783a', prato: '#86b758', erba: '#67963f' },
      autunno: { lontano: '#cbbfb6', colli: ['#c6b06a', '#b99a55', '#d5b96f'], campi: ['#d9a84e', '#b88a43', '#e3c06a', '#a69a4e'], siepe: '#7d6a35', prato: '#bfa45c', erba: '#93793a' },
    }[stag];
    let o = '';
    // colline lontane
    o += P('M0 210C90 150 160 196 250 172S420 128 520 170S700 130 780 162S860 150 900 140V420H0Z', t(P4.lontano));
    // la chiesa sul colle
    o += `<g transform="translate(566 156)">${R(0, 0, 34, 20, t('#c9bba2'))}${P('M-2 0L17 -12L36 0Z', t('#7b6a5c'))}${R(30, -16, 12, 36, t('#bfae93'))}${P('M30 -16L36 -42L42 -16Z', t('#6c5d52'))}${S('M36 -42V-48M33 -45h6', t('#6c5d52'), 1.4)}${R(8, 8, 4, 7, t('#5b4a38'))}${R(20, 8, 4, 7, t('#5b4a38'))}</g>`;
    // colline di mezzo coi campi e le siepi
    o += P('M0 236C110 196 200 232 300 214S470 176 560 208S760 186 900 214V420H0Z', t(P4.colli[0]));
    const campi = [['M40 232C110 214 170 224 230 224L190 300L20 310Z', 0], ['M230 224C290 214 340 206 372 204L420 282L190 300Z', 1], ['M372 204C430 190 500 190 560 208L540 286L420 282Z', 2], ['M560 208C640 210 710 196 780 196L760 290L540 286Z', 3], ['M780 196C830 196 870 204 900 214V300L760 290Z', 0]];
    for (const [d, i] of campi) o += P(d, t(P4.campi[i]), 'opacity=".75"');
    const siepi = ['M40 232L20 310', 'M230 224L190 300', 'M372 204L420 282', 'M560 208L540 286', 'M780 196L760 290', 'M20 310C200 292 380 280 540 286S800 300 900 298'];
    for (const d of siepi) o += S(d, t(P4.siepe), 5, 'stroke-dasharray="1 7"');
    // il cottage col tetto di paglia
    o += `<g transform="translate(318 240)">${R(0, 0, 62, 34, t('#efe2c6'))}${P('M-6 2C4 -20 16 -26 31 -26S58 -20 68 2Z', t('#b78b4a'))}${S('M-4 0C12 -6 50 -6 66 0', t('#8f6a35'), 2)}${R(46, -26, 7, 14, t('#b5654a'))}${R(26, 14, 11, 20, t('#7a4a34'), 'rx="5"')}${R(7, 8, 12, 11, buio ? '#ffd56b' : '#8fb6d0')}${R(44, 8, 12, 11, buio ? '#ffd56b' : '#8fb6d0')}${S('M13 8v11M7 13.5h12M50 8v11M44 13.5h12', t('#f7f1e1'), 1.1)}<g class="fumo">${C(50, -34, 4, t('#e9eef4'), 'opacity=".85"')}${C(54, -44, 5.5, t('#e9eef4'), 'opacity=".65"')}${C(61, -55, 7, t('#e9eef4'), 'opacity=".45"')}</g></g>`;
    // colline davanti
    o += P('M0 318C120 280 230 330 360 308S600 280 720 308S840 300 900 292V420H0Z', t(P4.colli[1]));
    // sentiero
    o += S('M470 420C460 384 520 372 500 340S420 318 450 300', t('#e6d3ab'), 14, 'opacity=".85"');
    // querce
    const quercia = (x, y, s) => {
      let g = R(x - 3 * s, y - 24 * s, 6 * s, 26 * s, t('#7a5636'));
      if (stag === 'inverno') return g + S(`M${x} ${y - 20 * s}l${-18 * s} ${-18 * s}M${x} ${y - 22 * s}l${17 * s} ${-20 * s}M${x} ${y - 24 * s}v${-24 * s}M${x - 9 * s} ${y - 29 * s}l${-2 * s} ${-12 * s}M${x + 8 * s} ${y - 31 * s}l${10 * s} ${-4 * s}`, t('#7a5636'), 2.6 * s) + C(x - 16 * s, y - 37 * s, 4 * s, t('#f8fbff')) + C(x + 14 * s, y - 41 * s, 4 * s, t('#f8fbff')) + C(x, y - 49 * s, 4 * s, t('#f8fbff'));
      const col = stag === 'autunno' ? ['#c7702a', '#e09a37', '#a9531f'] : stag === 'primavera' ? ['#77b24e', '#9bcb66', '#5f9c3d'] : ['#5c8f3c', '#73a64a', '#4d7c33'];
      return g + C(x - 16 * s, y - 34 * s, 17 * s, t(col[0])) + C(x + 16 * s, y - 34 * s, 17 * s, t(col[2])) + C(x, y - 44 * s, 22 * s, t(col[1])) + C(x - 8 * s, y - 28 * s, 13 * s, t(col[1])) + C(x + 10 * s, y - 50 * s, 12 * s, t(col[0]));
    };
    o += quercia(70, 318, 1.15) + quercia(282, 318, .95) + quercia(690, 302, .85) + quercia(850, 312, 1.3) + quercia(548, 292, .55) + quercia(416, 268, .45);
    // pecore
    const pecora = (x, y, s, dx = 1) => `<g transform="translate(${x} ${y}) scale(${s * dx} ${s})">${S('M-8 4v8M-3 5v8M5 5v8M10 4v8', t('#3b3a40'), 2.2)}${C(-7, 0, 6.5, t('#fbfaf6'))}${C(0, -3, 8, t('#fbfaf6'))}${C(7, -1, 7, t('#fbfaf6'))}${C(1, 2, 8, t('#fbfaf6'))}<ellipse cx="14" cy="-4" rx="4.6" ry="5.4" fill="${t('#3b3a40')}"/><ellipse cx="11" cy="-8" rx="3" ry="1.6" fill="${t('#3b3a40')}"/>${C(15.6, -5, .9, '#fff')}</g>`;
    o += pecora(330, 330, 1.1) + pecora(362, 346, .9, -1) + pecora(596, 326, .95) + pecora(770, 336, 1.15, -1) + pecora(480, 250, .6);
    // staccionata
    for (let x = 480; x < 640; x += 16) o += R(x, 350 + (x % 32 ? 0 : 1), 3.4, 17, t('#a98561'));
    o += S('M480 355H626M480 362H626', t('#a98561'), 2.4);
    // prato davanti, con fiori secondo la stagione
    o += P('M0 372C150 350 260 390 420 376S660 350 900 368V420H0Z', t(P4.prato));
    const fiori = stag === 'primavera' ? ['#ffd83d', '#ffffff', '#f6a2c0'] : stag === 'estate' ? ['#e2382f', '#ffffff', '#f7c531'] : stag === 'autunno' ? ['#d9702a', '#c2451f', '#e8b23a'] : null;
    for (let i = 0; i < 120; i++) {
      const x = r() * 900, y = 374 + r() * 44;
      if (i < 70) o += S(`M${f(x)} ${f(y)}l-2 -7M${f(x)} ${f(y)}l2 -8M${f(x)} ${f(y)}v-9`, t(P4.erba), 1.2);
      else if (fiori) o += C(x, y - 6, 2.6, t(fiori[i % 3])) + C(x, y - 6, .9, t('#f7e26b'));
      else o += C(x, y, 1.8, t('#ffffff'));
    }
    return `<svg viewBox="0 0 900 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${o}</svg>`;
  }

  /* ---------- i motivi decorativi delle tessere (48×48, colore ereditato) ---------- */
  const E = 'fill-rule="evenodd"';
  const MOTIVI = {
    teiera: `<path d="M12 22c0-7 6-10 13-10s13 3 13 10c0 2 0 3-1 4c3-1 5-3 6-6l4 1c-1 7-5 11-10 12c-2 5-6 8-12 8s-10-3-12-7c-5-1-9-5-8-11s7-5 7-1zm-3 3c-2 1-1 5 2 6c-1-2-1-4-1-6z" ${E}/><path d="M22 12c0-3 6-3 6 0zM25 4q3 2 0 4q-3 2 0 4" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="14" y="41" width="22" height="3" rx="1.5"/>`,
    cartelli: `<path d="M22 6h4v40h-4z"/><path d="M8 9h26l6 5l-6 5H8zM40 22H14l-6 5l6 5h26z"/>`,
    cabina: `<path d="M12 10q12-9 24 0v36H12z M15 14v5h18v-5z M16 23h16v19H16z M20 23v19M24 23v19M28 23v19" ${E}/><path d="M16 29h16M16 35h16" stroke="currentColor" stroke-width="1"/>`,
    bigben: `<path d="M18 46V22h-2v-9h2l6-11l6 11h2v9h-2v24z M24 14a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 0 0 0-7.2zM21 27h2v15h-2zM25 27h2v15h-2z" ${E}/>`,
    bus: `<path d="M6 8h36a4 4 0 0 1 4 4v26H2V12a4 4 0 0 1 4-4zM6 13v8h8v-8zM16 13v8h8v-8zM26 13v8h8v-8zM36 13v8h6v-8zM6 25v7h8v-7zM16 25v7h8v-7zM26 25v7h8v-7z" ${E}/><circle cx="11" cy="40" r="5"/><circle cx="37" cy="40" r="5"/>`,
    detective: `<circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="5"/><path d="M29 31l12 13l5-5l-13-12z"/><path d="M12 20q2-7 9-7" stroke="currentColor" stroke-width="2.4" fill="none"/>`,
    corona: `<path d="M5 38l-2-24l11 9l10-17l10 17l11-9l-2 24z"/><rect x="5" y="40" width="38" height="6" rx="2"/><circle cx="3" cy="12" r="3"/><circle cx="45" cy="12" r="3"/><circle cx="24" cy="4" r="3.4"/>`,
    ombrello: `<path d="M24 6C12 6 3 15 3 26c3-4 8-4 10 0c3-4 8-4 11 0c3-4 8-4 11 0c2-4 7-4 10 0c0-11-9-20-21-20z"/><path d="M23 26v14c0 6 8 6 8 1" stroke="currentColor" stroke-width="3" fill="none"/><path d="M24 2v4" stroke="currentColor" stroke-width="2.4"/>`,
    ponte: `<path d="M9 44V14l4-9l4 9v30zM31 44V14l4-9l4 9v30z"/><path d="M13 18h22M13 24h22" stroke="currentColor" stroke-width="2.4"/><path d="M0 36h48v4H0z"/><path d="M13 16Q8 34 0 35M35 16q5 18 13 19" stroke="currentColor" stroke-width="2" fill="none"/>`,
    tazze: `<path d="M3 22h24v6c0 8-5 13-12 13S3 36 3 28zm26 2h3c5 0 5 9-3 9M29 16h16v5c0 5-3 9-8 9s-8-4-8-9z"/><path d="M2 43h28v3H2zM28 33h18v2.6H28z"/><path d="M10 6q3 3 0 6q-3 3 0 6M18 6q3 3 0 6q-3 3 0 6M37 4q2 2 0 4q-2 2 0 4" stroke="currentColor" stroke-width="2" fill="none"/>`,
    valigia: `<path d="M17 8h14v6H17zM4 14h40v30H4z M9 14v30M39 14v30" ${E}/><circle cx="24" cy="29" r="7" fill="none" stroke="currentColor" stroke-width="3"/><path d="M17 8q0-4 4-4h6q4 0 4 4" stroke="currentColor" stroke-width="2.4" fill="none"/>`,
    stonehenge: `<path d="M4 18h18v6H4zM6 24h5v20H6zM15 24h5v20h-5zM26 14h18v6H26zM28 20h5v24h-5zM37 20h5v24h-5zM0 44h48v3H0z"/>`,
    pioggia: `<path d="M12 22a10 10 0 0 1 19-4a8 8 0 0 1 5 15H12a6 6 0 0 1 0-11z"/><path d="M14 37l-3 7M23 37l-3 7M32 37l-3 7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
    orologio: `<circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="4"/><path d="M24 11v13l9 6" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M24 2v5M24 41v5M2 24h5M41 24h5" stroke="currentColor" stroke-width="3"/>`,
    remi: `<path d="M8 6c5 0 9 6 9 10l-3 2c-4-1-8-6-8-10zM15 16l24 26-3 3-24-26zM40 6c-5 0-9 6-9 10l3 2c4-1 8-6 8-10zM33 16L9 42l3 3l24-26z"/>`,
    freccette: `<circle cx="24" cy="26" r="20" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="26" r="11" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="26" r="4"/><path d="M24 26L42 6M36 6h7v7" stroke="currentColor" stroke-width="3" fill="none"/>`,
    piuma: `<path d="M42 4C28 6 14 18 12 34l-6 12l4 1l6-10c16-1 26-14 26-33z M16 34C24 24 30 18 38 9" ${E} stroke="currentColor" stroke-width=".8"/><path d="M28 44h16v3H28z M32 36h8l2 8H30z"/>`,
    fumetti: `<path d="M3 5h28v18H16l-8 7v-7H3zM20 28h16l8 7v-7h2V14H35v11H20z"/>`,
    cassetta: `<path d="M12 14h24v30H12z M15 20h18v3H15z" ${E}/><path d="M9 14c0-7 30-7 30 0zM9 42h30v5H9zM18 28h12v8H18z"/>`,
    corgi: `<path d="M8 6l8 9c3-1 13-1 16 0l8-9c2 8 1 14-1 17c2 4 2 9-1 13c-3 6-8 8-14 8s-11-2-14-8c-3-4-3-9-1-13c-2-3-3-9-1-17z M17 24a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 0 0 0-5.2zM31 24a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 0 0 0-5.2zM24 32c-3 0-5 1-5 3s3 4 5 4s5-2 5-4s-2-3-5-3z" ${E}/>`,
    cartoline: `<path d="M6 10l28-6l3 14H12v19l-2 1z"/><path d="M14 18h30v24H14z M33 22h7v8h-7z M18 29h11v2.4H18zM18 35h16v2.4H18z" ${E}/>`,
    bussola: `<circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="4"/><path d="M33 15l-5 13l-13 5l5-13z"/>`,
    leone: `<path d="M24 4l5 6l8-1l-2 8l8 4l-8 4l3 8l-8 0l-1 9l-5-6l-5 6l-1-9l-8 0l3-8l-8-4l8-4l-2-8l8 1z M24 16a9 9 0 1 0 0 18a9 9 0 0 0 0-18z" ${E}/><circle cx="21" cy="23" r="2"/><circle cx="27" cy="23" r="2"/><path d="M21 29q3 2 6 0" stroke="currentColor" stroke-width="2" fill="none"/>`,
    abc: `<path d="M4 26h18v18H4zM26 26h18v18H26zM15 4h18v18H15z"/>`,
  };
  const motivo = n => MOTIVI[n] ? `<svg class="motivo" viewBox="0 0 48 48" aria-hidden="true" fill="currentColor">${MOTIVI[n]}</svg>` : '';

  // La rosa Tudor: cinque petali, cinque più chiari al centro e il bottone con gli stami
  function rosa(cls = 'rosa') {
    const luce = 'var(--rosa-luce,#fff)';
    let o = '';
    for (let k = 0; k < 5; k++) o += `<path transform="rotate(${k * 72 + 36})" d="M0-30C-3-40-6-44 0-53C6-44 3-40 0-30Z"/>`;
    for (let k = 0; k < 5; k++) o += `<path transform="rotate(${k * 72})" d="M0-6C-18-10-33-27-24-40C-17-49-5-47 0-40C5-47 17-49 24-40C33-27 18-10 0-6Z" stroke="${luce}" stroke-width="3"/>`;
    for (let k = 0; k < 5; k++) o += `<path transform="rotate(${k * 72 + 36})" d="M0-5C-10-7-18-16-13-23C-9-28-3-27 0-22C3-27 9-28 13-23C18-16 10-7 0-5Z" fill="${luce}" stroke="currentColor" stroke-width="3"/>`;
    o += '<circle r="9"/>';
    for (let k = 0; k < 8; k++) o += `<circle cx="${f(5 * Math.cos(k * Math.PI / 4))}" cy="${f(5 * Math.sin(k * Math.PI / 4))}" r="1.5" fill="${luce}"/>`;
    return `<svg class="${cls}" viewBox="-54 -54 108 108" aria-hidden="true" fill="currentColor">${o}</svg>`;
  }

  // Le bandierine da festa (bunting) in cima ai risultati
  function festone(n = 11) {
    let o = '<path d="M0 3Q180 20 360 3" fill="none" stroke="var(--filo)" stroke-width="1.6"/>';
    const col = ['#cf1f2e', '#f4f6fb', '#1f3a8a', '#f2b632', '#1f8a4c'];
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = 360 * t, y = 3 + 34 * t * (1 - t);
      o += `<path d="M${f(x - 11)} ${f(y - .6)}L${f(x + 11)} ${f(y + .6)}L${f(x)} ${f(y + 24)}Z" fill="${col[i % col.length]}" stroke="rgba(0,0,0,.12)" stroke-width=".8" style="animation-delay:${f(i * .12)}s"/>`;
    }
    return `<svg class="festone" viewBox="0 0 360 40" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${o}</svg>`;
  }

  // La fila in fondo alla home: guardia del re, corgi, teiera, cabina, cassetta
  const FIGURE = {
    guardia: '<svg viewBox="0 0 40 70"><path d="M12 6q8-10 16 0l2 20H10z" fill="#16161c"/><circle cx="20" cy="29" r="7" fill="#f2c7a5"/><path d="M17 28h1.6M21.4 28H23" stroke="#222" stroke-width="1.6"/><path d="M17.5 32q2.5 1.6 5 0" stroke="#8a4b3a" stroke-width="1" fill="none"/><path d="M10 36h20l2 18H8z" fill="#cf1f2e"/><path d="M20 36v18M14 40h4M22 40h4M14 46h4M22 46h4" stroke="#ffd76a" stroke-width="1.6"/><path d="M8 52h24v3H8z" fill="#fff"/><path d="M12 55h6v12h-6zM22 55h6v12h-6z" fill="#16161c"/><path d="M10 67h9v3h-9zM21 67h9v3h-9z" fill="#111"/></svg>',
    corgi: '<svg viewBox="0 0 66 52"><path d="M10 24q2-6 14-6h20q10 0 10 12v8q0 4-4 4H14q-4 0-4-4z" fill="#d9892e"/><path d="M14 30q6 10 24 8l2 4H14z" fill="#fff"/><path d="M13 40v10h6V40M40 40v10h6V40" fill="#d9892e"/><path d="M13 47h6v3h-6zM40 47h6v3h-6z" fill="#fff"/><g class="coda"><path d="M10 26q-8-2-8-8q6 0 10 5z" fill="#d9892e"/></g><g class="testa"><path d="M42 4l6 10h8l6-10q4 8 2 16q2 8-4 13q-4 3-8 3t-8-3q-6-5-4-13q-2-8 2-16z" fill="#d9892e"/><path d="M48 20l4-7l4 7q4 3 3 9q-3 5-7 5t-7-5q-1-6 3-9z" fill="#fff"/><circle cx="46" cy="21" r="2" fill="#222"/><circle cx="58" cy="21" r="2" fill="#222"/><path d="M49.5 26h5l-2.5 3z" fill="#222"/><path d="M50 31q2 3 4 0" fill="#e86a72"/></g></svg>',
    teiera: '<svg viewBox="0 0 56 46"><path d="M12 18q0-8 16-8t16 8q0 2-1 3q6-2 7-8l5 1q-1 10-11 13q-3 12-16 12T12 27q-9-1-10-8t10-6z" fill="#f7f4ee"/><path d="M13 22q-6-1-7-5q4-1 7 1z" fill="#f4f2ee"/><path d="M22 10q0-5 6-5t6 5z" fill="#1f3a8a"/><circle cx="28" cy="4" r="2.4" fill="#1f3a8a"/><path d="M14 22q14 6 28 0" stroke="#1f3a8a" stroke-width="3" fill="none"/><circle cx="28" cy="31" r="4" fill="#cf1f2e"/><circle cx="21" cy="30" r="2" fill="#1f8a4c"/><circle cx="35" cy="30" r="2" fill="#1f8a4c"/><path d="M12 42h32v3H12z" fill="#1f3a8a"/></svg>',
    cabina: '<svg viewBox="0 0 34 66"><path d="M4 12q13-12 26 0v50H4z" fill="#cf1f2e"/><rect x="2" y="60" width="30" height="5" fill="#8e1420"/><circle cx="17" cy="8" r="1.8" fill="#ffd76a"/><rect x="7" y="13" width="20" height="5" fill="#f6eedc"/><rect x="8" y="21" width="18" height="36" fill="#f6eedc"/><path d="M14 21v36M20 21v36M8 28h18M8 35h18M8 42h18M8 49h18" stroke="#cf1f2e" stroke-width="1.4"/></svg>',
    cassetta: '<svg viewBox="0 0 30 60"><rect x="6" y="14" width="18" height="40" rx="3" fill="#cf1f2e"/><ellipse cx="15" cy="15" rx="12" ry="4" fill="#8e1420"/><ellipse cx="15" cy="11" rx="8" ry="4" fill="#cf1f2e"/><rect x="9" y="22" width="12" height="3" fill="#3a0a10"/><rect x="10" y="30" width="10" height="7" fill="#f6eedc"/><path d="M5 54h20v5H5z" fill="#1c1c22"/></svg>',
  };
  const figure = () => ['guardia', 'teiera', 'corgi', 'cabina', 'cassetta'].map(k => `<span class="fig fig-${k}">${FIGURE[k]}</span>`).join('');

  // Poppy, la tutor (personaggio originale)
  function poppy(cls = '') {
    const viso = '#f6cfae', capelli = '#a8432a';
    let lentiggini = '';
    [[45, 58], [48, 61], [43, 62], [74, 58], [77, 61], [72, 62]].forEach(([x, y]) => { lentiggini += `<circle cx="${x}" cy="${y}" r=".8" fill="#c77d55"/>`; });
    return `<svg class="poppy${cls ? ' ' + cls : ''}" viewBox="2 2 116 116" role="img" aria-label="Poppy">
      <circle cx="60" cy="60" r="58" fill="#cfe7f8"/><circle cx="60" cy="60" r="56" fill="none" stroke="#fff" stroke-width="3"/>
      <path d="M29 60C23 30 40 12 62 13c23 0 37 19 33 47c-1 12 3 20-6 27c-9 6-19-1-19-1H50s-10 8-20 2c-9-6-3-16-1-28z" fill="${capelli}"/>
      <path d="M52 72h17v18H52z" fill="#eebd97"/>
      <path d="M20 103c8-15 22-20 32-20h17c10 0 24 5 32 20C90 113 76 118 60 118S30 113 20 103z" fill="#1f3a8a"/>
      <path d="M49 84q11 15 23 0l-5-3q-6 8-13 0z" fill="#cf1f2e"/><path d="M60 92l-6 13l6-3l6 3z" fill="#cf1f2e"/>
      <ellipse cx="61" cy="52" rx="24" ry="27" fill="${viso}"/>
      <path d="M36 49C32 28 49 20 64 22c18 1 26 14 23 30c-7-7-15-9-21-19c-6 10-17 15-30 16z" fill="${capelli}"/>
      <path d="M37 46c-2 13 1 24 6 31c-12-1-15-17-10-33zM87 48c1 12-1 21-7 28c12 0 15-16 9-31z" fill="${capelli}"/>
      <path d="M45 43q6-4 11-1M66 42q6-3 11 1" stroke="#7d3220" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="51" cy="52" r="2.7" fill="#2b2b3a"/><circle cx="71" cy="52" r="2.7" fill="#2b2b3a"/>
      <circle cx="51.8" cy="51.2" r=".9" fill="#fff"/><circle cx="71.8" cy="51.2" r=".9" fill="#fff"/>
      <g fill="none" stroke="#33262c" stroke-width="1.8"><circle cx="50.5" cy="52" r="8.2"/><circle cx="71.5" cy="52" r="8.2"/><path d="M58.6 50.5q2.4-2 4.8 0M42.4 50l-5-1M79.6 50l6-1.4"/></g>
      <ellipse cx="45" cy="63" rx="5" ry="3.2" fill="#f28b82" opacity=".45"/><ellipse cx="77" cy="63" rx="5" ry="3.2" fill="#f28b82" opacity=".45"/>${lentiggini}
      <path d="M61 55q-3 6 1 7" stroke="#c98a63" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path d="M52 68q9 10 19 0q-9 3-19 0z" fill="#fff" stroke="#b4493a" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="37.5" cy="63" r="2.6" fill="#f2b632"/><circle cx="85.5" cy="63" r="2.6" fill="#f2b632"/>
    </svg>`;
  }

  // La scena del tè, in cima a «Letture e cultura»
  function te() {
    let righe = '';
    for (let x = 0; x <= 360; x += 24) righe += `<rect x="${x}" y="0" width="10" height="124" fill="#e9d3b0" opacity=".45"/>`;
    let quadri = '';
    for (let x = 8; x < 352; x += 16) quadri += `<rect x="${x}" y="150" width="8" height="8" fill="#2c49b5" opacity=".55"/><rect x="${x + 8}" y="158" width="8" height="8" fill="#2c49b5" opacity=".35"/>`;
    const vapore = (x, y, d) => `<path class="vapore" style="animation-delay:${d}s" d="M${x} ${y}c-6-7 6-10 0-18s6-10 1-16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
    const tazza = (x, y) => `<ellipse cx="${x}" cy="${y + 20}" rx="23" ry="5" fill="#eef1f8"/><path d="M${x - 15} ${y}h30c0 14-6 19-15 19s-15-5-15-19z" fill="#fff" stroke="#c8cbe0" stroke-width="1"/><path d="M${x + 14} ${y + 3}c10-1 9 11-2 10" fill="none" stroke="#fff" stroke-width="3.4"/><ellipse cx="${x}" cy="${y + .5}" rx="14" ry="3.2" fill="#a9682e"/><path d="M${x - 13} ${y + 8}h26" stroke="#c8102e" stroke-width="2"/>`;
    return `<svg class="te" viewBox="0 0 360 172" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="360" height="172" fill="#f3e2c4"/>${righe}
      <rect x="206" y="10" width="126" height="96" rx="4" fill="#fff"/><rect x="212" y="16" width="114" height="84" fill="#a9d6f5"/>
      <circle cx="236" cy="34" r="9" fill="#ffd45e"/><path d="M280 36c2-9 17-10 20-2c8-3 16 2 15 8h-42c-1-4 2-7 7-6z" fill="#fff"/>
      <g fill="#566491"><path d="M212 100V78h14v-8h6v8h10v22zM250 100V52h4l5-14l5 14h4v48zM272 100V76h22v-9h5v9h12v24z"/><path d="M308 100V70l8-12l8 12v30z"/></g><circle cx="259" cy="60" r="3.6" fill="#f6eedc"/>
      <rect x="226" y="88" width="30" height="12" rx="3" fill="#cf1f2e"/><path d="M230 91h5v4h-5zM238 91h5v4h-5zM246 91h5v4h-5z" fill="#fff"/><circle cx="233" cy="100" r="3" fill="#222"/><circle cx="250" cy="100" r="3" fill="#222"/>
      <path d="M269 16h1.6v84H269zM212 57h114v1.6H212z" fill="#fff"/>
      <path d="M196 8h22c-2 40-6 66-14 98h-8zM342 8h-22c2 40 6 66 14 98h8z" fill="#c8102e"/><rect x="194" y="5" width="150" height="7" rx="3" fill="#8e1420"/>
      <g transform="translate(36 86)"><path d="M0 6l8 10c4-1 16-1 20 0l8-10c2 10 1 18-1 21c3 6 2 13-2 18c-4 6-9 7-15 7s-11-1-15-7c-4-5-5-12-2-18c-2-3-3-11-1-21z" fill="#d9892e"/><path d="M14 24l4-8l4 8q5 5 4 12c-2 5-5 7-8 7s-6-2-8-7q-1-7 4-12z" fill="#fff"/><circle cx="11" cy="27" r="2.6" fill="#222"/><circle cx="25" cy="27" r="2.6" fill="#222"/><path d="M15 33h6l-3 4z" fill="#222"/><path d="M16 39q2 3 4 0" fill="#e86a72"/></g>
      <rect x="0" y="122" width="360" height="50" fill="#fdfbf6"/><rect x="0" y="120" width="360" height="5" fill="#d8c3a0"/>${quadri}
      <path d="M92 92q0-13 26-13t26 13c0 5-1 7-2 9c10-2 12-10 13-13l8 2c-2 14-10 19-21 21q-7 17-24 17t-22-15c-13-2-16-13-11-18s10-1 7-2z" fill="#fff" stroke="#c8cbe0"/>
      <path d="M92 101c-9-2-10-12-3-11c3 0 5 2 5 3" fill="none" stroke="#c8cbe0" stroke-width="2"/><path d="M104 80q0-8 14-8t14 8z" fill="#1f3a8a"/><circle cx="118" cy="69" r="4" fill="#1f3a8a"/>
      <path d="M95 103q23 9 46 0" stroke="#1f3a8a" stroke-width="3" fill="none"/><circle cx="118" cy="114" r="5" fill="#cf1f2e"/><circle cx="106" cy="113" r="3" fill="#2f9e56"/><circle cx="130" cy="113" r="3" fill="#2f9e56"/>
      ${tazza(184, 108)}${tazza(316, 112)}${vapore(180, 100, 0)}${vapore(190, 102, .9)}${vapore(316, 104, 1.6)}${vapore(164, 74, .5)}
      <ellipse cx="250" cy="132" rx="42" ry="9" fill="#e8ecf7" stroke="#2c49b5" stroke-width="1.5"/>
      <path d="M222 128c0-9 7-14 15-14s14 5 14 14zM248 130c0-9 7-14 15-14s14 5 14 14z" fill="#e3a957"/><path d="M225 122h24M251 124h24" stroke="#fff" stroke-width="3"/><path d="M226 119h22M252 121h22" stroke="#c8102e" stroke-width="2"/>
      <rect x="286" y="88" width="1.6" height="28" fill="#4c8a3f"/><path d="M286 88l-8-6l3 9zm2 0l8-6l-3 9zM287 88l0-10l-4 6z" fill="#ffd21f"/><circle cx="287" cy="89" r="3" fill="#f59e0b"/>
      <path d="M279 112h16l-2 18h-12z" fill="#8fb8e8"/>
    </svg>`;
  }

  return { scena, campagna, motivo, rosa, festone, figure, FIGURE, poppy, te, momento, stagione, meteo, METEO_FRASE, sorte, mix, union };
})();
