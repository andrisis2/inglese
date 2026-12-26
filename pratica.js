/* Pratica: flashcard, scrittura, frasi, numeri e ore, palestra di grammatica,
   giochi, «I miei esercizi» e «Traduci tu». */
'use strict';

/* ---------- da dove prendere il materiale ---------- */
const finoA = () => Math.max(currentDay(), 3);
const paroleNote = () => Object.values(D.words).filter(w => w.g <= finoA());
const frasiNote = () => Object.values(D.sents).filter(f => f.g <= finoA());
const giorniNoti = () => Object.values(D.days).filter(d => d.g <= finoA());

// Domande extra per le cose salvate dall'utente e le frasi del frasario
Object.assign(RENDER, {
  mo(c, done, it) { const p = wordById(it.id) || D.fr[it.id]; return p ? reorder(c, done, p) : false; },
  md(c, done, it) { const p = wordById(it.id) || D.fr[it.id]; return p ? dictation(c, done, p) : false; },
  mt(c, done, it) { const p = wordById(it.id) || D.fr[it.id]; return p ? translate(c, done, { it: p.it, en: [p.en] }) : false; },
  ml(c, done, it) {
    const p = D.fr[it.id];
    if (!p) return false;
    const altri = sample(Object.values(D.fr).filter(x => x.it !== p.it), 3).map(x => x.it);
    kick(c, 'ear', 'Che cosa vuol dire?');
    const card = $('<div class="qcard"></div>');
    card.appendChild(playButtons(p.en));
    c.appendChild(card);
    choices(c, shuffle([p.it, ...altri]), p.it, ok => {
      const t = $('<div class="sub" style="font-size:18px;color:var(--ink);margin-top:8px"></div>');
      t.appendChild(tapText(p.en));
      card.appendChild(t);
      done({ ok });
    });
    auto(p.en);
  },
  ts(c, done, it) { const f = D.sents[it.id]; return f ? translate(c, done, { it: f.it, en: [f.en], nota: f.nota }) : false; },
});

/* ---------- menù con righe colorate ---------- */
function menu(c, voci) {
  const box = $('<div class="azioni"></div>');
  voci.filter(Boolean).forEach(([motivo, icona, colore, titolo, sotto, fn]) => {
    const b = $(`<button type="button" class="azione ${colore}">${DIS.motivo(motivo)}<span class="ico">${ic(icona)}</span><span class="txt"><b></b><small></small></span>${ic('next')}</button>`);
    b.querySelector('b').textContent = titolo;
    b.querySelector('small').textContent = sotto;
    b.onclick = fn;
    box.appendChild(b);
  });
  c.appendChild(box);
  return box;
}
function intro(c, testo) { c.appendChild($(`<p class="muted" style="margin:0 4px 12px">${testo}</p>`)); }
function chipsScelta(c, voci, attuale, fn) {
  const box = $('<div class="chips-f"></div>');
  voci.forEach(([v, t]) => {
    const b = $(`<button type="button" class="${v === attuale ? 'on' : ''}">${esc(t)}</button>`);
    b.onclick = () => { fn(v); [...box.children].forEach(x => x.classList.toggle('on', x === b)); };
    box.appendChild(b);
  });
  c.appendChild(box);
  return box;
}
function sessione(title, items, fine, again) {
  go(() => Session({
    title, items, retry: true,
    onFinish: r => { touchStreak(); swap(() => simpleDone(fine, `${r.ok} giuste su ${r.tot} al primo colpo.`, again)); },
  }));
}

/* =====================================================================
   Flashcard
   ===================================================================== */
const MAZZI = [['scadenza', 'In scadenza'], ['settimana', 'Questa settimana'], ['fin', 'Fin qui'], ['salvate', 'Salvate'], ['errori', 'Errori']];
function mazzo(k) {
  const g = currentDay();
  if (k === 'scadenza') return dueList().map(x => wordById(x.id)).filter(Boolean);
  if (k === 'settimana') return Object.values(D.words).filter(w => w.g > finoA() - 7 && w.g <= finoA());
  if (k === 'salvate') return savedWords().map(x => wordById(x.id) || x);
  if (k === 'errori') return load(K.errors, []).map(wordById).filter(Boolean);
  return Object.values(D.words).filter(w => w.g <= Math.max(3, g));
}
function Flashcard() {
  const c = screen('Flashcard');
  const conf = Object.assign({ mazzo: 'settimana', davanti: 'en' }, load('eng_flash_v1', {}));
  const salva = () => save('eng_flash_v1', conf);
  intro(c, 'Guarda la carta, pensa la risposta, poi girala. «La so» la fa tornare più avanti, «Non la so» la rivedi presto.');
  chipsScelta(c, MAZZI, conf.mazzo, v => { conf.mazzo = v; salva(); conta(); });
  chipsScelta(c, [['en', 'Davanti l’inglese'], ['it', 'Davanti l’italiano']], conf.davanti, v => { conf.davanti = v; salva(); });
  const info = $('<p class="muted small center"></p>');
  c.appendChild(info);
  const via = continueButton(c, `${ic('play')} Comincia`, () => go(() => Carte(sample(mazzo(conf.mazzo), 20), conf)));
  function conta() {
    const n = mazzo(conf.mazzo).length;
    info.textContent = n ? `${plur(n, 'carta', 'carte')} in questo mazzo` : 'Il mazzo è vuoto: scegline un altro.';
    via.disabled = !n;
  }
  conta();
}
function Carte(carte, conf) {
  const c = screen('Flashcard');
  if (!carte.length) { swap(Flashcard); return; }
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let i = 0, so = 0;
  const show = () => {
    if (i >= carte.length) {
      return swap(() => simpleDone('Mazzo finito!', `Ne sapevi ${so} su ${carte.length}.`, () => swap(() => Carte(shuffle(carte), conf))));
    }
    stopSpeech();
    bar(i, carte.length);
    const p = carte[i];
    const inglese = `<div class="grande" lang="en">${esc(p.en)}</div>${p.ipa ? `<div class="ipa">/${esc(p.ipa)}/</div>` : ''}`;
    const italiano = `<div class="grande">${esc(p.it)}</div>${p.t && TYPE_IT[p.t] ? `<div class="muted small">${TYPE_IT[p.t]}</div>` : ''}`;
    const davanti = conf.davanti === 'en' ? inglese : italiano;
    const dietro = (conf.davanti === 'en' ? italiano : inglese) + (p.ex ? `<div class="esempio" lang="en">${esc(p.ex)}</div>` : '');
    wrap.innerHTML = '';
    const flip = $(`<button type="button" class="flip fade-in" aria-label="Gira la carta"><span class="flip-in"><span class="lato">${DIS.rosa('flip-rosa')}${davanti}<span class="gira">${ic('repeat')} tocca per girare</span></span><span class="lato dietro">${dietro}</span></span></button>`);
    const tasti = $('<div class="row" style="justify-content:center;margin:12px 0"></div>');
    tasti.append(iconButton('vol', 'Ascolta', () => say(p.en)), iconButton('slow', 'Lentamente', () => say(p.en, { rate: SLOW }), 'plain'));
    const voto = $('<div class="row"><button class="btn bad grow" type="button">Non la so</button><button class="btn good grow" type="button">La so</button></div>');
    const [no, si] = voto.children;
    const avanti = ok => { if (wordById(p.id)) grade(p.id, ok); else record(ok); if (ok) so++; i++; show(); };
    no.onclick = () => avanti(false);
    si.onclick = () => avanti(true);
    flip.onclick = () => { flip.classList.toggle('girata'); if (flip.classList.contains('girata') === (conf.davanti === 'it')) say(p.en); };
    wrap.append(flip, tasti, voto);
    if (conf.davanti === 'en') auto(p.en);
  };
  show();
}

/* =====================================================================
   Scrittura e frasi
   ===================================================================== */
function paroleDaScrivere(n) {
  return sample(paroleNote().filter(writable), n).map(p => ({ k: 'ww', id: p.id }));
}
function eserciziDi(tipi, n, giorni = giorniNoti()) {
  const tutti = giorni.flatMap(d => d.esercizi || []).filter(e => tipi.includes(e.t));
  return sample(tutti, n).map(e => ({ k: 'ex', id: e.id }));
}
function frasiDi(k, n) { return sample(frasiNote(), n).map(f => ({ k, id: f.id })); }
function Scrittura() {
  const c = screen('Scrittura');
  intro(c, 'Scrivere le parole è il modo più sicuro per ricordarle. Si usa quello che hai studiato fin qui.');
  menu(c, [
    ['piuma', 'pen', 'g2', 'Scrivi le parole', 'Dall’italiano all’inglese', () => sessione('Scrivi le parole', paroleDaScrivere(12), 'Parole scritte!', () => swap(Scrittura))],
    ['fumetti', 'ear', 'g1', 'Dettato di frasi', 'Ascolta e scrivi la frase intera', () => sessione('Dettato', frasiDi('fd', 8), 'Dettato finito!', () => swap(Scrittura))],
    ['cartoline', 'check', 'g4', 'Completa la frase', 'La parola che manca', () => sessione('Completa', eserciziDi(['w'], 12), 'Ben fatto!', () => swap(Scrittura))],
    ['detective', 'warn', 'g9', 'Trova l’errore', 'Correggi la frase sbagliata', () => sessione('Trova l’errore', eserciziDi(['e'], 10), 'Occhio da detective!', () => swap(Scrittura))],
  ]);
}
function Frasi() {
  const c = screen('Frasi');
  intro(c, 'Le frasi vere delle lezioni, per abituare orecchio e bocca.');
  menu(c, [
    ['fumetti', 'list', 'g5', 'Componi', 'Metti le parole in ordine', () => sessione('Componi', frasiDi('fo', 10), 'Frasi composte!', () => swap(Frasi))],
    ['bigben', 'ear', 'g3', 'Capisci', 'Ascolta e scegli il significato', () => sessione('Capisci', frasiDi('fl', 10), 'Ottimo orecchio!', () => swap(Frasi))],
    ['piuma', 'pen', 'g1', 'Dettato', 'Ascolta e scrivi', () => sessione('Dettato', frasiDi('fd', 8), 'Dettato finito!', () => swap(Frasi))],
    ['cabina', 'mic', 'g2', 'Ripeti ad alta voce', 'Il microfono controlla se si capisce', () => go(Ripeti)],
    ['cartelli', 'swap', 'g9', 'Traduci tu', 'Dall’italiano all’inglese', () => go(TraduciTu)],
  ]);
}
function Ripeti() {
  const c = screen('Ripeti');
  intro(c, 'Ascolta, poi <b>ripeti ad alta voce</b> imitando il ritmo. Tocca il microfono per controllare.');
  const list = $('<div class="lines show-it"></div>');
  sample(frasiNote(), 8).forEach(f => {
    const node = $('<div class="ln"><div class="body"><div class="e"></div><div class="t"></div><div class="out"></div></div></div>');
    node.querySelector('.e').appendChild(tapText(f.en));
    node.querySelector('.t').textContent = f.it;
    const tools = $('<div style="display:flex;flex-direction:column;gap:6px"></div>');
    tools.append(iconButton('vol', 'Ascolta', () => say(f.en), 'sm'), iconButton('slow', 'Lentamente', () => say(f.en, { rate: SLOW }), 'sm plain'));
    node.appendChild(tools);
    const out = node.querySelector('.out');
    const mic = sayItButton(f.en, out, 'Ripeti');
    if (mic) { mic.classList.add('sm'); mic.style.marginTop = '6px'; node.querySelector('.body').insertBefore(mic, out); }
    list.appendChild(node);
  });
  c.appendChild(list);
  continueButton(c, `${ic('repeat')} Altre frasi`, () => swap(Ripeti));
}

/* =====================================================================
   Numeri e ore
   ===================================================================== */
function inLettere(n) {
  if (n < 100) return numWords(n).replace(' ', '-');
  if (n < 1000) return `${numWords(Math.floor(n / 100))} hundred` + (n % 100 ? ` and ${inLettere(n % 100)}` : '');
  const m = Math.floor(n / 1000), r = n % 1000;
  return `${inLettere(m)} thousand` + (r ? (r < 100 ? ` and ${inLettere(r)}` : ` ${inLettere(r)}`) : '');
}
const sterline = (l, p) => (l ? `${inLettere(l)} ${l === 1 ? 'pound' : 'pounds'}${p ? ' ' + inLettere(p) : ''}` : `${inLettere(p)} pence`);
const MESI = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dataInglese = (g, m) => `the ${ordWords(g).replace(' ', '-')} of ${MESI[m]}`;
const caso = n => Math.floor(Math.random() * n);
function orologioSvg(h, m) {
  const ang = v => v * Math.PI / 180;
  const p = (a, r) => `${(100 + r * Math.sin(ang(a))).toFixed(1)} ${(100 - r * Math.cos(ang(a))).toFixed(1)}`;
  let segni = '';
  for (let i = 0; i < 60; i++) segni += `<path d="M${p(i * 6, i % 5 ? 84 : 78)}L${p(i * 6, 88)}" stroke="#2b2b35" stroke-width="${i % 5 ? 1 : 2.6}"/>`;
  let num = '';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
    const [x, y] = p(i * 30, 64).split(' ');
    num += `<text x="${x}" y="${+y + 5}" text-anchor="middle" font-family="Caslon,Georgia,serif" font-weight="700" font-size="15" fill="#2b2b35" stroke="#fdf8ec" stroke-width="5" paint-order="stroke">${t}</text>`;
  });
  const ore = (h % 12) * 30 + m / 2, min = m * 6;
  return `<svg viewBox="0 0 200 200" class="orologio"><circle cx="100" cy="100" r="98" fill="#c9a86a"/><circle cx="100" cy="100" r="91" fill="#fdf8ec"/>${segni}
    <path d="M100 100L${p(min, 76)}" stroke="#1b2a6b" stroke-width="4.5" stroke-linecap="round"/><path d="M100 100L${p(ore, 42)}" stroke="#1b2a6b" stroke-width="7" stroke-linecap="round"/>
    ${num}<circle cx="100" cy="100" r="6" fill="#c8102e"/></svg>`;
}
// Le varie prove: ognuna restituisce { disegna(box, fatto) }
const PROVE = {
  numeri: { titolo: 'Numeri', fa() { const n = caso(2) ? caso(100) : 100 + caso(caso(2) ? 900 : 9000); return ascoltaEScrivi(inLettere(n), 'Che numero senti? Scrivi le cifre', [String(n)], `${n} · ${inLettere(n)}`); } },
  prezzi: { titolo: 'Prezzi', fa() {
    const l = caso(30), p = [0, 50, 20, 99, 75, 5, 45][caso(7)] || (l ? 0 : 60);
    const giuste = [`${l}.${String(p).padStart(2, '0')}`, `${l},${String(p).padStart(2, '0')}`].concat(p ? [] : [String(l)]).concat(l ? [] : [`${p}p`, `0.${String(p).padStart(2, '0')}`]);
    return ascoltaEScrivi(sterline(l, p), 'Quanto costa? Scrivi la cifra in sterline', giuste, `£${l}.${String(p).padStart(2, '0')} · ${sterline(l, p)}`);
  } },
  ore: { titolo: 'L’ora', fa() {
    const h = 1 + caso(12), m = caso(12) * 5;
    const giusta = oraInInglese(h, m);
    const altre = new Set();
    while (altre.size < 3) {
      const a = oraInInglese(1 + caso(12), caso(3) ? m : caso(12) * 5);
      if (a !== giusta) altre.add(a);
    }
    return (box, fatto) => {
      kick(box, 'clock', 'What time is it?');
      box.appendChild($(`<div class="qcard">${orologioSvg(h, m)}</div>`));
      choices(box, shuffle([giusta, ...altre]), giusta, ok => { say(giusta); fatto(ok); });
    };
  } },
  date: { titolo: 'Date', fa() {
    const g = 1 + caso(28), m = caso(12);
    const giusta = dataInglese(g, m);
    const altre = new Set();
    while (altre.size < 3) {
      const a = dataInglese(1 + caso(28), caso(2) ? m : caso(12));
      if (a !== giusta) altre.add(a);
    }
    return (box, fatto) => {
      kick(box, 'ear', 'Quale data senti?');
      const card = $('<div class="qcard"></div>');
      card.appendChild(playButtons(giusta));
      box.appendChild(card);
      const scritta = d => { const [n, mese] = d.replace('the ', '').split(' of '); return `${numeroOrdinale(n)} ${mese}`; };
      choices(box, shuffle([giusta, ...altre]), giusta, ok => { card.appendChild($(`<div class="sub">${esc(giusta)}</div>`)); fatto(ok); }, (b, o) => { b.textContent = scritta(o); });
      auto(giusta);
    };
  } },
  lettere: { titolo: 'In lettere', fa() {
    const n = caso(3) ? caso(100) : 100 + caso(900);
    return (box, fatto) => typed(box, r => fatto(r.ok), { kick: 'Scrivi il numero in lettere', prompt: String(n), answers: [inLettere(n), inLettere(n).replace(' and', '')] });
  } },
};
function numeroOrdinale(parola) {
  for (let i = 1; i <= 31; i++) if (ordWords(i).replace(' ', '-') === parola) return i;
  return parola;
}
function ascoltaEScrivi(frase, domanda, giuste, soluzione) {
  return (box, fatto) => {
    kick(box, 'ear', domanda);
    const card = $('<div class="qcard"></div>');
    card.appendChild(playButtons(frase));
    box.appendChild(card);
    const inp = textInput(box, false);
    inp.inputMode = 'decimal';
    const check = $('<button class="btn primary block" type="button" data-enter>Verifica</button>');
    box.appendChild(check);
    check.onclick = () => {
      const v = inp.value.trim().replace(/[£\s]/g, '');
      if (!v) return;
      const ok = giuste.includes(v);
      check.remove();
      inp.readOnly = true;
      inp.classList.add(ok ? 'ok' : 'ko');
      box.appendChild(feedback(ok ? 'ok' : 'ko', ok ? 'Giusto!' : 'Era', `<div class="sol">${esc(soluzione)}</div>`));
      fatto(ok);
    };
    onEnter(inp, check);
    setTimeout(() => inp.focus({ preventScroll: true }), 80);
    auto(frase);
  };
}
function Numeri() {
  const c = screen('Numeri e ore');
  intro(c, 'Prezzi, orari, date: le cose che al bar e in stazione arrivano veloci.');
  menu(c, [
    ['orologio', 'clock', 'g6', 'L’ora', 'Leggi l’orologio in inglese', () => go(() => Prova('ore'))],
    ['cassetta', 'ear', 'g1', 'Numeri', 'Ascolta e scrivi le cifre', () => go(() => Prova('numeri'))],
    ['corona', 'ear', 'g2', 'Prezzi', 'Sterline e penny', () => go(() => Prova('prezzi'))],
    ['cartelli', 'ear', 'g4', 'Date', 'Il giorno e il mese', () => go(() => Prova('date'))],
    ['piuma', 'pen', 'g5', 'Scrivi in lettere', 'Forty-seven, a hundred and two…', () => go(() => Prova('lettere'))],
  ]);
}
function Prova(tipo) {
  const P = PROVE[tipo];
  const c = screen(P.titolo);
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let n = 0, ok = 0;
  const TOT = 10;
  const next = () => {
    if (n >= TOT) { touchStreak(); return swap(() => simpleDone(`${P.titolo}: finito!`, `${ok} giuste su ${TOT}.`, () => swap(() => Prova(tipo)))); }
    stopSpeech();
    bar(n, TOT);
    wrap.innerHTML = '';
    let fatto = false;
    P.fa()(wrap, good => {
      if (fatto) return;
      fatto = true;
      if (good) ok++;
      record(good);
      n++;
      const b = continueButton(wrap, `Continua ${ic('next')}`, next);
      setTimeout(() => b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
    });
  };
  next();
}

/* =====================================================================
   Palestra di grammatica
   ===================================================================== */
function Palestra() {
  const c = screen('Palestra');
  intro(c, 'La grammatica si impara ripetendo. Scegli un modulo e fai una serie di esercizi presi dalle lezioni.');
  const sel = $(`<select class="field" style="margin-bottom:12px" aria-label="Modulo"><option value="0">Tutto quello che ho studiato</option>${D.idx.moduli.map(m => `<option value="${m.n}">${m.n}. ${esc(m.titolo)} (${m.livello})</option>`).join('')}</select>`);
  c.appendChild(sel);
  const giorni = () => {
    const m = +sel.value;
    return m ? Object.values(D.days).filter(d => moduleOfDay(d.g) === m) : giorniNoti();
  };
  const serie = (titolo, tipi, n) => () => sessione(titolo, eserciziDi(tipi, n, giorni()), 'Serie finita!', () => swap(Palestra));
  menu(c, [
    ['remi', 'target', 'g4', 'Misto', '20 esercizi di tutti i tipi', serie('Palestra', ['s', 'w', 'e', 'c'], 20)],
    ['bussola', 'check', 'g1', 'Scelta rapida', 'Tocca la forma giusta', serie('Scelta rapida', ['s'], 15)],
    ['piuma', 'pen', 'g5', 'Scrivi la forma', 'Verbo, parola o frase mancante', serie('Scrivi la forma', ['w'], 12)],
    ['detective', 'warn', 'g9', 'Caccia all’errore', 'Trova e correggi', serie('Caccia all’errore', ['e'], 10)],
    ['fumetti', 'list', 'g6', 'Ordine delle parole', 'Ricostruisci la frase', serie('Ordine delle parole', ['c'], 10)],
  ]);
}

/* =====================================================================
   Giochi
   ===================================================================== */
const primati = () => load(K.records, {});
function primato(k, v, meglio = 'alto') {
  const r = primati();
  const nuovo = r[k] === undefined || (meglio === 'alto' ? v > r[k] : v < r[k]);
  if (nuovo) { r[k] = v; save(K.records, r); }
  return nuovo;
}
function Giochi() {
  const c = screen('Giochi');
  const r = primati();
  intro(c, 'Per ripassare divertendosi: valgono le parole studiate fin qui.');
  menu(c, [
    ['orologio', 'bolt', 'g9', 'Sfida dei 60 secondi', r.sfida ? `Primato: ${r.sfida} punti` : 'Quante parole riconosci in un minuto?', () => go(Sfida)],
    ['cartoline', 'cards', 'g5', 'Memory', r.memory ? `Primato: ${r.memory} mosse` : 'Accoppia inglese e italiano', () => go(Memory)],
    ['detective', 'search', 'g1', 'Anagramma', r.anagramma ? `Primato: ${r.anagramma} su 8` : 'Ricomponi la parola dalle lettere', () => go(Anagramma)],
  ]);
}
function Sfida() {
  const c = screen('60 secondi');
  const pool = paroleNote();
  const head = $('<div class="sfida-testa"><span class="pill gold tempo">60 s</span><span class="pill level punti">0 punti</span><span class="pill serie"></span></div>');
  const wrap = $('<div></div>');
  c.append(head, wrap);
  let punti = 0, serie = 0, resto = 60, fine = false;
  const timer = setInterval(() => {
    resto--;
    head.querySelector('.tempo').textContent = `${resto} s`;
    if (resto <= 0) chiudi();
  }, 1000);
  onLeave(() => clearInterval(timer));
  function chiudi() {
    if (fine) return;
    fine = true;
    clearInterval(timer);
    touchStreak();
    const nuovo = primato('sfida', punti);
    swap(() => simpleDone(nuovo && punti ? 'Nuovo primato!' : 'Tempo!', `${punti} punti.`, () => swap(Sfida)));
  }
  function domanda() {
    if (fine) return;
    wrap.innerHTML = '';
    const p = pick(pool);
    const inIt = Math.random() < 0.5;
    qcard(wrap, inIt ? p.en : p.it, inIt ? 'Che cosa vuol dire?' : 'Come si dice in inglese?');
    const giusta = inIt ? p.it : p.en;
    choices(wrap, shuffle([giusta, ...distractors(p, inIt ? 'it' : 'en')]), giusta, ok => {
      if (ok) { serie++; punti += 10 + Math.min(serie - 1, 5) * 2; } else serie = 0;
      record(ok);
      head.querySelector('.punti').textContent = `${punti} punti`;
      head.querySelector('.serie').innerHTML = serie > 1 ? `${ic('flame')} ${serie} di fila` : '';
      setTimeout(domanda, ok ? 450 : 1100);
    });
  }
  domanda();
}
function Memory() {
  const c = screen('Memory');
  const corte = paroleNote().filter(w => w.en.length <= 12 && w.it.length <= 22);
  const coppie = sample(uniq(corte.map(w => w.id)).map(wordById), 6);
  const carte = shuffle(coppie.flatMap(p => [{ id: p.id, t: p.en, l: 'en' }, { id: p.id, t: p.it, l: 'it' }]));
  const info = $('<p class="muted small center">Mosse: 0</p>');
  const griglia = $('<div class="memory"></div>');
  c.append(info, griglia);
  let aperte = [], mosse = 0, trovate = 0, attesa = false;
  carte.forEach(x => {
    const b = $(`<button type="button" class="mem"><span class="retro">${DIS.rosa('mem-rosa')}</span><span class="fronte" lang="${x.l}"></span></button>`);
    b.querySelector('.fronte').textContent = x.t;
    b.onclick = () => {
      if (attesa || b.classList.contains('su')) return;
      b.classList.add('su');
      if (x.l === 'en') say(x.t);
      aperte.push({ x, b });
      if (aperte.length < 2) return;
      mosse++;
      info.textContent = `Mosse: ${mosse}`;
      const [a1, a2] = aperte;
      if (a1.x.id === a2.x.id && a1.x.l !== a2.x.l) {
        a1.b.classList.add('presa');
        a2.b.classList.add('presa');
        aperte = [];
        if (++trovate === coppie.length) {
          touchStreak();
          addXP(20);
          const nuovo = primato('memory', mosse, 'basso');
          setTimeout(() => swap(() => simpleDone(nuovo ? 'Nuovo primato!' : 'Trovate tutte!', `${mosse} mosse per 6 coppie.`, () => swap(Memory))), 900);
        }
        return;
      }
      attesa = true;
      setTimeout(() => { a1.b.classList.remove('su'); a2.b.classList.remove('su'); aperte = []; attesa = false; }, 1000);
    };
    griglia.appendChild(b);
  });
}
function Anagramma() {
  const c = screen('Anagramma');
  const items = sample(paroleNote().filter(w => /^[a-z]{4,10}$/.test(w.en)), 8);
  if (!items.length) { c.appendChild($('<div class="card">Studia ancora qualche giorno: servono parole di almeno quattro lettere.</div>')); return; }
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let n = 0, ok = 0;
  const next = () => {
    if (n >= items.length) {
      touchStreak();
      primato('anagramma', ok);
      return swap(() => simpleDone('Anagrammi finiti!', `${ok} parole su ${items.length}.`, () => swap(Anagramma)));
    }
    bar(n, items.length);
    wrap.innerHTML = '';
    const p = items[n];
    let lettere = shuffle(p.en.split(''));
    for (let i = 0; i < 6 && lettere.join('') === p.en; i++) lettere = shuffle(lettere);
    qcard(wrap, p.it, wordSub(p));
    const linea = $('<div class="line lettere"></div>');
    const banco = $('<div class="bank"></div>');
    const scelte = [];
    let finito = false;
    const paint = () => {
      linea.innerHTML = scelte.length ? '' : '<span class="ph">Tocca le lettere</span>';
      scelte.forEach((s, i) => {
        const b = $(`<button type="button" class="chip">${esc(s.l)}</button>`);
        b.onclick = () => { if (finito) return; scelte.splice(i, 1); s.b.classList.remove('used'); paint(); };
        linea.appendChild(b);
      });
      if (scelte.length === p.en.length && !finito) verifica();
    };
    lettere.forEach(l => {
      const b = $(`<button type="button" class="chip">${esc(l)}</button>`);
      b.onclick = () => { if (finito || b.classList.contains('used')) return; b.classList.add('used'); scelte.push({ l, b }); paint(); };
      banco.appendChild(b);
    });
    const salta = $('<button type="button" class="btn block">Non la so</button>');
    function verifica(rinuncia) {
      finito = true;
      const good = !rinuncia && scelte.map(s => s.l).join('') === p.en;
      if (good) ok++;
      grade(p.id, good);
      say(p.en);
      salta.remove();
      wrap.appendChild(feedback(good ? 'ok' : 'ko', good ? 'Giusto!' : 'Era', `<div class="sol">${esc(p.en)}${p.ipa ? ` <span class="ipa">/${esc(p.ipa)}/</span>` : ''}</div>`));
      n++;
      continueButton(wrap, `Continua ${ic('next')}`, next);
    }
    salta.onclick = () => verifica(true);
    wrap.append(linea, banco, salta);
    paint();
  };
  next();
}

/* =====================================================================
   I miei esercizi
   ===================================================================== */
const mieVoci = () => savedWords().filter(x => x.id.startsWith('s:'));
function aggiungiVoce(en, it) {
  const id = 's:' + en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const l = savedWords().filter(x => x.id !== id);
  l.push({ id, en, it, ipa: '', t: '' });
  save(K.saved, l);
  const all = srs();
  all[id] = Object.assign(all[id] || { box: 0, seen: 0, ok: 0 }, { due: Date.now() });
  save(K.srs, all);
  return id;
}
function togliVoce(id) {
  save(K.saved, savedWords().filter(x => x.id !== id));
  const all = srs();
  delete all[id];
  save(K.srs, all);
  removeError(id);
}
function tipiPer(p) { return p.en.split(' ').length > 3 ? ['mo', 'mt', 'md', 'mo'] : ['wi', 'we', 'ww', 'wl']; }
function MieiEsercizi() {
  const c = screen('I miei esercizi');
  intro(c, 'Segna qui le parole e le frasi che incontri fuori dall’app: in una serie, in una canzone, al lavoro. Entrano anche nel ripasso.');
  const form = $(`<form class="card"><input class="field" name="en" lang="en" placeholder="In inglese (es. I’m looking forward to it)" autocomplete="off" autocapitalize="off">
    <input class="field" name="it" placeholder="In italiano (es. non vedo l’ora)" autocomplete="off" style="margin-top:8px">
    <button class="btn primary block" type="submit">${ic('plus')} Aggiungi</button></form>`);
  form.onsubmit = e => {
    e.preventDefault();
    const en = form.en.value.trim(), it = form.it.value.trim();
    if (!en || !it) return toast('Scrivi sia l’inglese sia l’italiano.');
    aggiungiVoce(en, it);
    toast('Aggiunta');
    form.reset();
    paint();
  };
  c.appendChild(form);
  const tanti = $(`<details class="card"><summary>${ic('list')} Incolla un elenco</summary><p class="muted small" style="margin:8px 0">Una voce per riga, così: <b>english = italiano</b></p>
    <textarea class="field" rows="5" autocapitalize="off"></textarea><button type="button" class="btn soft block">Aggiungi tutte</button></details>`);
  tanti.querySelector('button').onclick = () => {
    const area = tanti.querySelector('textarea');
    let n = 0;
    area.value.split('\n').forEach(r => {
      const m = r.split(/\s*(?:=|;|\t| - )\s*/);
      if (m.length >= 2 && m[0].trim() && m[1].trim()) { aggiungiVoce(m[0].trim(), m.slice(1).join(' ').trim()); n++; }
    });
    toast(n ? `Aggiunte ${n}` : 'Nessuna riga valida (usa «inglese = italiano»).');
    if (n) { area.value = ''; paint(); }
  };
  c.appendChild(tanti);
  const sotto = $('<div></div>');
  c.appendChild(sotto);
  function paint() {
    sotto.innerHTML = '';
    const voci = mieVoci().slice().reverse();
    if (!voci.length) { sotto.appendChild($('<p class="muted center">Ancora niente: aggiungi la prima.</p>')); return; }
    continueButton(sotto, `${ic('play')} Allenati (${Math.min(voci.length, 15)})`, () => {
      const items = sample(voci, 15).map(p => ({ k: pick(tipiPer(p)), id: p.id }));
      sessione('I miei esercizi', items, 'Allenamento finito!', () => swap(MieiEsercizi));
    });
    sotto.appendChild($(`<div class="sec-h">${plur(voci.length, 'voce', 'voci')}</div>`));
    const list = $('<div class="list"></div>');
    voci.forEach(p => {
      const row = $('<div class="item"><div class="body"><b lang="en"></b><small></small></div></div>');
      row.querySelector('b').textContent = p.en;
      row.querySelector('small').textContent = p.it;
      row.append(iconButton('vol', 'Ascolta', () => say(p.en), 'sm'), iconButton('x', 'Elimina', () => { if (confirm(`Eliminare «${p.en}»?`)) { togliVoce(p.id); paint(); } }, 'sm plain'));
      list.appendChild(row);
    });
    sotto.appendChild(list);
  }
  paint();
}

/* =====================================================================
   Traduci tu: dall'italiano, con quello che sai
   ===================================================================== */
function TraduciTu() {
  const c = screen('Traduci tu');
  intro(c, 'Frasi in italiano da dire in inglese, costruite con le parole e la grammatica studiate fin qui. Prova a dirle anche a voce.');
  const prese = Object.values(D.trans).filter(t => t.g <= finoA());
  const lv = levelOfDay(finoA());
  menu(c, [
    ['cartelli', 'swap', 'g9', 'Misto', '10 frasi prese da tutto ciò che hai studiato', () => {
      const items = shuffle([...sample(prese, 5).map(t => ({ k: 'tr', id: t.id })), ...frasiDi('ts', 10 - Math.min(5, prese.length))]);
      sessione('Traduci tu', items, 'Traduzioni finite!', () => swap(TraduciTu));
    }],
    ['orologio', 'clock', 'g1', 'Ultima settimana', `Quello che hai appena visto (livello ${lv})`, () => {
      const recenti = x => x.g > finoA() - 7 && x.g <= finoA();
      const items = shuffle([...Object.values(D.trans).filter(recenti), ...Object.values(D.sents).filter(recenti)]).slice(0, 8)
        .map(x => ({ k: D.trans[x.id] ? 'tr' : 'ts', id: x.id }));
      sessione('Ultima settimana', items, 'Ben fatto!', () => swap(TraduciTu));
    }],
    ['fumetti', 'chat', 'g5', 'Frasi per viaggiare', 'Dal frasario: bar, treno, albergo…', () => {
      sessione('Frasi per viaggiare', sample(Object.keys(D.fr), 10).map(id => ({ k: 'mt', id })), 'Pronto a partire!', () => swap(TraduciTu));
    }],
  ]);
}
