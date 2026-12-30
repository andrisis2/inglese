/* La home: la scena di Londra, il giorno di oggi, il Grand Tour, «oggi per te»,
   le schede Pratica e Teoria. Lo sfondo di campagna vale per tutte le pagine. */
'use strict';

/* ---------- punti e gradi ---------- */
const GRADI = [['Newcomer', 0], ['Tourist', 500], ['Commuter', 1500], ['Flatmate', 4000], ['Neighbour', 8000], ['Regular', 15000],
  ['Local', 25000], ['Londoner', 40000], ['Scholar', 65000], ['Wordsmith', 100000], ['Legend', 150000]];
const GRADI_IT = ['Appena arrivato', 'Turista', 'Pendolare', 'Coinquilino', 'Vicino di casa', 'Cliente fisso', 'Uno del posto', 'Londinese', 'Studioso', 'Maestro di parole', 'Leggenda'];
function livelloPunti(xp = load(K.xp, 0)) {
  let n = 0;
  while (n + 1 < GRADI.length && xp >= GRADI[n + 1][1]) n++;
  const da = GRADI[n][1], a = GRADI[n + 1]?.[1] || da;
  return { n: n + 1, nome: GRADI[n][0], it: GRADI_IT[n], xp, mancano: Math.max(0, a - xp), quota: a > da ? (xp - da) / (a - da) : 1 };
}

/* ---------- sfondo ---------- */
function buio() {
  const t = document.documentElement.getAttribute('data-theme');
  return t === 'dark' || (!t && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
}
function disegnaSfondo() {
  const el = document.getElementById('campagna');
  if (!el) return;
  el.innerHTML = DIS.campagna({ buio: buio() });
}
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { disegnaSfondo(); if (!stack.length && D.idx) render(); });

/* ---------- l'ora in inglese ---------- */
const inParole = n => numWords(n).replace(' ', '-');
function oraInInglese(h, m) {
  const h12 = x => inParole((x % 12) || 12);
  if (m === 0) return h === 0 ? 'It’s midnight' : h === 12 ? 'It’s midday' : `It’s ${h12(h)} o’clock`;
  if (m === 15) return `It’s quarter past ${h12(h)}`;
  if (m === 30) return `It’s half past ${h12(h)}`;
  if (m === 45) return `It’s quarter to ${h12(h + 1)}`;
  const min = x => `${inParole(x)}${x % 5 ? (x === 1 ? ' minute' : ' minutes') : ''}`;
  return m < 30 ? `It’s ${min(m)} past ${h12(h)}` : `It’s ${min(60 - m)} to ${h12(h + 1)}`;
}

/* ---------- il colore della barra di sistema ---------- */
function tinta(colore) { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colore); }

/* ---------- la scena in cima ---------- */
let battuteBus = 0;
function scenaHome() {
  const box = document.getElementById('scena');
  const ora = new Date();
  const quando = buio() ? 'notte' : DIS.momento(ora);
  const tempo = DIS.meteo(ora);
  const chiave = tempo === 'sunny' && quando === 'notte' ? 'night' : tempo;
  const [emoji, en, it] = DIS.METEO_FRASE[chiave];
  box.innerHTML = `<div class="quadro">${DIS.scena({ quando, tempo, ora })}
    <button type="button" class="scena-meteo" lang="en">${emoji} <b>${esc(en)}</b><span lang="it">${esc(it.toLowerCase())}</span></button>
    <div class="scena-tasti"><button type="button" class="tasto fuoco" aria-label="Giorni di fila"${streakNow() ? '' : ' hidden'}>${ic('flame')} ${streakNow()}</button><button type="button" class="tasto" aria-label="Impostazioni">${ic('gear')}</button></div></div>`;
  const svg = box.querySelector('svg');
  const cielo = svg.querySelector('#lon-cielo stop').getAttribute('stop-color');
  box.querySelector('.quadro').style.background = cielo;
  tinta(cielo);
  const [fire, gear] = box.querySelectorAll('.tasto');
  fire.onclick = () => go(Progress);
  gear.onclick = () => go(Settings);
  box.querySelector('.scena-meteo').onclick = () => say(en);
  svg.addEventListener('click', e => {
    const el = e.target.closest('[data-tocco]');
    if (!el) return;
    const che = el.dataset.tocco;
    const frase = (inglese, italiano) => { say(inglese); toast(`${inglese} · ${italiano}`); };
    if (che === 'bigben') { const n = new Date(); frase(oraInInglese(n.getHours(), n.getMinutes()), `sono le ${n.getHours()}:${String(n.getMinutes()).padStart(2, '0')}`); }
    else if (che === 'bus') {
      const prossima = GIRO.TAPPE[Math.min(12, moduleOfDay(currentDay()))].nome;
      const L = [['Mind the gap!', 'attenti allo spazio (lo senti in metro)'], [`Next stop: ${prossima}!`, `prossima fermata: ${prossima}`], ['Hold on tight!', 'tieniti forte'], ['A return ticket, please.', 'un biglietto di andata e ritorno, per favore']];
      frase(...L[battuteBus++ % L.length]);
    } else if (che === 'eye') { el.classList.toggle('veloce'); frase('What a view!', 'che vista!'); }
    else if (che === 'bridge') {
      const su = !el.classList.contains('ponte-su');
      el.classList.toggle('ponte-su', su);
      frase(su ? 'The bridge is opening.' : 'The bridge is closing.', su ? 'il ponte si apre' : 'il ponte si chiude');
    } else if (che === 'phone') frase('Hello? Who’s speaking?', 'pronto? chi parla?');
    else if (che === 'post') frase('You’ve got a letter!', 'c’è posta per te!');
  });
}

/* ---------- blocchi ---------- */
function salutoHome() {
  const [en, it] = greeting();
  const l = livelloPunti();
  const data = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const el = $(`<div class="ciao"><button type="button" class="ciao-h" lang="en">${en}${ic('vol')}</button><p>${it.replace('!', '')} · ${data}</p>
    <button type="button" class="grado"><span class="n">${l.n}</span><b lang="en">${l.nome}</b><span>· ${l.xp} punti</span><span class="pbar"><i style="width:${Math.round(l.quota * 100)}%"></i></span></button></div>`);
  el.querySelector('.ciao-h').onclick = () => say(en);
  el.querySelector('.grado').onclick = () => go(Progress);
  return el;
}

function tappaOggi() { return Math.min(12, moduleOfDay(currentDay()) - 1); }

function heroCard() {
  const state = course();
  const cur = currentDay();
  const doneToday = Object.entries(state.g).filter(([, x]) => x.f === today()).map(([g]) => +g);
  const last = doneToday.length ? Math.max(...doneToday) : 0;
  const g = cur, d = dayInfo(g);
  const steps = stepsOf(d), done = doneSteps(g);
  const t = tappaOggi();
  const hero = $(`<section class="hero"><div class="eyebrow"></div>
    <div class="hero-top"><h2></h2><button type="button" class="cartolina" aria-label="La tappa del viaggio">${GIRO.vignetta(t)}<span>${esc(GIRO.TAPPE[t].nome)}</span></button></div>
    <p></p>${d ? `<div class="dots">${coreSteps(d).map(s => `<i class="${done.has(s) ? 'on' : ''}"></i>`).join('')}</div>` : ''}<div class="row wrap"></div></section>`);
  const row = hero.querySelector('.row');
  const btn = (label, fn, ghost) => { const b = $(`<button class="btn${ghost ? ' ghost' : ''}" type="button">${label}</button>`); b.onclick = fn; row.appendChild(b); };
  hero.querySelector('.cartolina').onclick = () => go(() => Tappa(t));
  if (last && !done.size) {
    hero.querySelector('.dots')?.remove();
    hero.querySelector('.eyebrow').innerHTML = `${ic('check')} Giorno ${last} fatto oggi`;
    hero.querySelector('h2').textContent = `Domani: ${dayTitle(g)}`;
    hero.querySelector('p').textContent = 'Se vuoi, fai un ripasso o porta avanti il corso.';
    btn(`${ic('repeat')} Ripassa`, () => go(Review));
    btn('Vai avanti', () => go(() => DayScreen(g)), true);
    return hero;
  }
  hero.querySelector('.eyebrow').textContent = `Oggi · giorno ${g} di 365 · ${levelOfDay(g)}`;
  hero.querySelector('h2').textContent = dayTitle(g);
  if (!d) {
    hero.querySelector('p').textContent = 'Hai raggiunto l’ultima lezione scritta: le prossime arrivano con gli aggiornamenti. Intanto ripassa.';
    btn(`${ic('repeat')} Ripassa`, () => go(Review));
    btn('Il corso', () => go(CourseScreen), true);
    return hero;
  }
  hero.querySelector('p').textContent = steps.length ? d.obiettivo : '';
  const nx = nextStep(g);
  btn(`${ic('play')} ${done.size ? 'Continua' : 'Comincia'}`, () => go(() => DayScreen(g)));
  if (nx && done.size) btn(STEP[nx][1], () => go(() => runStep(g, nx)), true);
  return hero;
}

// I giorni fatti di un modulo
function giorniModulo(m) {
  const days = Array.from({ length: 28 }, (_, i) => 28 * (m - 1) + i + 1);
  if (m === 13) days.push(365);
  return days;
}
function statoGiro() {
  const state = course();
  const ora = tappaOggi();
  const g = giorniModulo(ora + 1);
  const fatti = g.filter(x => isDone(x, state)).length;
  const fatte = D.idx.moduli.map((m, i) => i).filter(i => giorniModulo(i + 1).every(x => isDone(x, state)));
  return { ora, fatte, fatti, totale: g.length, avanzamento: fatti / g.length };
}

function giroCard() {
  const s = statoGiro();
  const T = GIRO.TAPPE[s.ora], N = GIRO.TAPPE[s.ora + 1];
  const card = $(`<button type="button" class="giro-card">
    <span class="giro-cart">${GIRO.mappa(s)}</span>
    <span class="giro-txt"><span class="eyebrow">Il Grand Tour</span><b>Tappa ${s.ora + 1} di 13: ${esc(T.nome)}</b>
    <small>${N ? `Poi si parte per ${esc(N.nome)}` : 'L’ultima: il traguardo è a Londra'}</small>
    <span class="pbar"><i style="width:${Math.round(s.avanzamento * 100)}%"></i></span><small>${s.fatti} di ${s.totale} giorni in questa tappa</small>
    <span class="giro-livelli">${['A1', 'A2', 'B1', 'B2'].map(l => `<i class="${l === levelOfDay(currentDay()) ? 'on' : ''}">${l}</i>`).join('')}</span></span></button>`);
  card.onclick = () => go(CourseScreen);
  return card;
}

function riga(motivo, icona, colore, titolo, sotto, fn) {
  const b = $(`<button type="button" class="azione ${colore}">${DIS.motivo(motivo)}<span class="ico">${ic(icona)}</span><span class="txt"><b></b><small></small></span>${ic('next')}</button>`);
  b.querySelector('b').textContent = titolo;
  b.querySelector('small').textContent = sotto;
  b.onclick = () => go(fn);
  return b;
}

/* ---------- oggi per te ---------- */
function delGiorno(lista, sale = 0) {
  if (!lista?.length) return null;
  const d = new Date();
  const k = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate() + sale;
  return lista[Math.floor(DIS.sorte(k)() * lista.length) % lista.length];
}
function oggiPerTe() {
  const g = currentDay();
  const parole = Object.values(D.words).filter(w => w.g <= g + 6 && w.ex);
  const box = $('<div class="oggi"></div>');
  const carta = (tipo, titolo, en, it, extra, parla) => {
    const c = $(`<div class="oggi-c ${tipo}"><span class="eyebrow">${esc(titolo)}</span><b lang="en"></b><small></small></div>`);
    c.querySelector('b').appendChild(tapText(en));
    c.querySelector('small').textContent = it;
    const riga = $('<div class="row"></div>');
    riga.appendChild(iconButton('vol', 'Ascolta', () => say(parla || en), 'sm'));
    if (extra) riga.appendChild(extra);
    c.appendChild(riga);
    box.appendChild(c);
  };
  const w = delGiorno(parole.length ? parole : Object.values(D.words), 1);
  if (w) carta('parola', 'Parola del giorno', w.en, w.it, iconButton('plus', 'Aggiungi al ripasso', b => { saveWord(w.en, w.it, w.ipa); b.disabled = true; }, 'sm plain'));
  const C = D.extra.cultura || {};
  const i = delGiorno(C.modi, 2);
  if (i) carta('modo', 'Modo di dire', i.en, `${i.it}${i.nota ? ` · ${i.nota}` : ''}`);
  const p = delGiorno(C.proverbi, 3);
  if (p) carta('proverbio', 'Proverbio', p.en, p.it);
  const s = delGiorno(C.curiosita, 4);
  if (s) carta('curiosita', 'Curiosità britannica', s.en, s.it);
  return box;
}

/* ---------- le schede ---------- */
let schedaHome = null;
function schede() {
  if (!schedaHome) { try { schedaHome = localStorage.getItem('eng_tab_v1') || 'pratica'; } catch { schedaHome = 'pratica'; } }
  const due = dueList().length;
  const errori = load(K.errors, []).filter(exists).length;
  const SEZ = {
    pratica: [
      ['cartoline', 'cards', 'g5', 'Flashcard', 'Gira la carta e ricorda', Flashcard],
      ['piuma', 'pen', 'g2', 'Scrittura', 'Scrivi le parole in inglese', Scrittura],
      ['fumetti', 'chat', 'g1', 'Frasi', 'Componi, detta, capisci', Frasi],
      ['bus', 'swap', 'g9', 'Verbi irregolari', 'go · went · gone', Verbs],
      ['orologio', 'clock', 'g6', 'Numeri e ore', 'Prezzi, date, orologio', Numeri],
      ['remi', 'dumbbell', 'g4', 'Palestra', 'La grammatica a ripetizione', Palestra],
      ['freccette', 'dice', 'g7', 'Giochi', 'Sfida a tempo e memory', Giochi],
      ['ombrello', 'warn', 'g3', 'I miei errori', errori ? plur(errori, 'da rivedere', 'da rivedere') : 'Nessuno per ora', Errors],
    ],
    teoria: [
      ['cabina', 'book', 'g1', 'Vocabolario', 'Le parole con la pronuncia', Vocabulary],
      ['corona', 'list', 'g8', 'Grammatica', 'Tutte le spiegazioni', Lessons],
      ['bigben', 'ear', 'g3', 'Pronuncia', 'I suoni difficili per noi', Pronunciation],
      ['tazze', 'chat', 'g4', 'Dialoghi', 'Ascolta e recita una parte', Dialoghi],
      ['valigia', 'globe', 'g6', 'Frasario', 'Le frasi che servono', Frasario],
      ['stonehenge', 'book', 'g5', 'Letture e cultura', 'Racconti e vita britannica', Cultura],
      ['pioggia', 'quote', 'g9', 'Modi di dire', 'Idiomi e proverbi', ModiDiDire],
      ['detective', 'search', 'g2', 'Falsi amici', '«library» non è libreria', FalseFriends],
    ],
  };
  const box = $('<div class="schede"><div class="schede-tab" role="tablist"><button type="button" data-t="pratica"></button><button type="button" data-t="teoria"></button></div><div class="tiles"></div></div>');
  const [pr, te] = box.querySelectorAll('.schede-tab button');
  pr.innerHTML = `${ic('target')} Pratica`;
  te.innerHTML = `${ic('book')} Teoria`;
  const tiles = box.querySelector('.tiles');
  const paint = () => {
    pr.classList.toggle('on', schedaHome === 'pratica');
    te.classList.toggle('on', schedaHome === 'teoria');
    tiles.innerHTML = '';
    SEZ[schedaHome].forEach(([motivo, icona, colore, titolo, sotto, fn]) => {
      const b = $(`<button type="button" class="tile ${colore}"><span class="ico">${ic(icona)}</span><b></b><small></small>${DIS.motivo(motivo)}</button>`);
      b.querySelector('b').textContent = titolo;
      b.querySelector('small').textContent = sotto;
      b.onclick = () => go(fn);
      tiles.appendChild(b);
    });
  };
  [pr, te].forEach(b => { b.onclick = () => { schedaHome = b.dataset.t; try { localStorage.setItem('eng_tab_v1', schedaHome); } catch {} paint(); }; });
  paint();
  return box;
}

/* ---------- le figure in fondo ---------- */
function figureCard() {
  const el = $(`<button type="button" class="figure" aria-label="Cheerio!"><span class="fig-riga">${DIS.figure()}</span><span class="fig-mensola"></span></button>`);
  const SALUTI = [['Cheerio!', 'ciao ciao!'], ['See you tomorrow!', 'a domani!'], ['Fancy a cup of tea?', 'ti va un tè?'], ['Well done, you!', 'bravo!'], ['Lovely!', 'che bello!'], ['Good boy!', 'bravo (al cane)!']];
  let k = 0;
  el.onclick = () => {
    const [en, it] = SALUTI[k++ % SALUTI.length];
    say(en);
    toast(`${en} · ${it}`);
    el.classList.remove('saluta');
    void el.offsetWidth;
    el.classList.add('saluta');
  };
  return el;
}

/* ---------- la home ---------- */
function Home() {
  const c = screen(null);
  c.classList.add('casa');
  scenaHome();
  c.appendChild(salutoHome());
  c.appendChild(heroCard());
  c.appendChild(giroCard());
  const due = dueList().length;
  const azioni = $('<div class="azioni"></div>');
  azioni.append(
    riga('teiera', 'repeat', 'g2', 'Ripasso di oggi', due ? plur(due, 'cosa in scadenza', 'cose in scadenza') : 'Sei in pari: ripasso libero', Review),
    riga('cassetta', 'bookmark', 'g1', 'I miei esercizi', 'Le parole e le frasi che salvi tu', MieiEsercizi),
    riga('bussola', 'swap', 'g9', 'Traduci tu', 'Dall’italiano, con ciò che sai', TraduciTu),
    riga('bulldog', 'spark', 'g5', 'Oliver, il tutor', 'Parla in inglese con l’intelligenza artificiale', TutorOliver),
    riga('ponte', 'chart', 'g4', 'Progressi e traguardi', `${streakNow()} giorni di fila · grado ${livelloPunti().n}`, Progress),
  );
  c.appendChild(azioni);
  c.appendChild($('<div class="sec-h">Oggi per te</div>'));
  c.appendChild(oggiPerTe());
  c.appendChild(schede());
  c.appendChild(figureCard());
}
