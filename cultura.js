/* Teoria e ascolto: la biblioteca dei dialoghi, il frasario, le letture,
   le curiosità britanniche, i modi di dire e i proverbi. */
'use strict';

const cultura = () => D.extra.cultura || { frasario: [], modi: [], proverbi: [], curiosita: [], trucchi: [], letture: [] };
const LETTE = 'eng_read_v1';

/* =====================================================================
   Dialoghi: tutti quelli del corso, da ascoltare e recitare
   ===================================================================== */
function Dialoghi() {
  const c = screen('Dialoghi');
  intro(c, 'Tutti i dialoghi del corso: ascoltali, leggili con la traduzione e recita una parte.');
  const cur = currentDay(), curM = moduleOfDay(cur);
  D.idx.moduli.forEach(m => {
    const days = Object.values(D.days).filter(d => d.dialogo && moduleOfDay(d.g) === m.n).sort((a, b) => a.g - b.g);
    if (!days.length) return;
    const mod = $(`<div class="mod"><button type="button"><span class="mini">${GIRO.vignetta(m.n - 1)}<b>${m.n}</b></span><span class="grow" style="text-align:left"><b></b><br><small class="muted"></small></span><span class="pill level">${m.livello}</span></button></div>`);
    mod.querySelector('.grow b').textContent = m.titolo;
    mod.querySelector('small').textContent = plur(days.length, 'dialogo', 'dialoghi');
    let body = null;
    const open = () => {
      body = $('<div class="body"></div>');
      days.forEach(d => {
        const row = $(`<button type="button" class="day-row${d.g > cur ? ' todo' : ''}"><span class="n">${d.g}</span><span class="t"></span>${ic('ear')}</button>`);
        row.querySelector('.t').textContent = d.dialogo.it || d.dialogo.titolo;
        row.onclick = () => go(() => UnDialogo(d.g));
        body.appendChild(row);
      });
      mod.appendChild(body);
    };
    mod.querySelector('button').onclick = () => { if (body) { body.remove(); body = null; } else open(); };
    if (m.n === curM) open();
    c.appendChild(mod);
  });
}
function UnDialogo(g) {
  const d = dayInfo(g), dl = d.dialogo;
  const speakers = uniq(dl.righe.map(r => r.s));
  const c = screen(`Dialogo · giorno ${g}`);
  c.appendChild($(`<div class="card flat"><h3 lang="en">${esc(dl.titolo)}</h3><div class="muted small">${esc(dl.it)} · tocca una parola per la traduzione</div></div>`));
  textBlock(c, dl.righe, { speakers });
  if (d.domande?.length) questionsBlock(c, d.domande);
  const card = $('<div class="card" style="margin-top:12px"><b>Recita una parte</b><p class="muted small" style="margin:4px 0 10px">Tu dici le tue battute, l’altra la dice il telefono.</p><div class="row wrap"></div></div>');
  speakers.slice(0, 2).forEach(s => {
    const b = $('<button class="btn soft grow" type="button"></button>');
    b.textContent = `Sono ${s}`;
    b.onclick = () => go(() => RolePlay(g, s));
    card.querySelector('.row').appendChild(b);
  });
  c.appendChild(card);
}

/* =====================================================================
   Frasario
   ===================================================================== */
function Frasario() {
  const c = screen('Frasario');
  intro(c, 'Le frasi pronte per la vita di tutti i giorni. Ascoltale, ripetile, aggiungile al ripasso.');
  const search = $(`<div class="search">${ic('search')}<input type="search" placeholder="Cerca (es. conto, biglietto, scusa)…" autocomplete="off"></div>`);
  const box = $('<div></div>');
  c.append(search, box);
  const input = search.querySelector('input');
  const paint = () => {
    const q = input.value.trim().toLowerCase();
    box.innerHTML = '';
    if (q) {
      const found = Object.values(D.fr).filter(p => p.en.toLowerCase().includes(q) || p.it.toLowerCase().includes(q)).slice(0, 60);
      const list = $('<div class="list"></div>');
      found.forEach(p => list.appendChild(rigaFrase(p)));
      box.appendChild(found.length ? list : $('<p class="muted center">Nessuna frase trovata.</p>'));
      return;
    }
    const griglia = $('<div class="tiles"></div>');
    cultura().frasario.forEach((cat, i) => {
      const b = $(`<button type="button" class="tile ${cat.colore}"><span class="ico solo">${DIS.motivo(cat.motivo)}</span><b></b><small>${plur(cat.frasi.length, 'frase', 'frasi')}</small>${DIS.rosa('angolo')}</button>`);
      b.querySelector('b').textContent = cat.titolo;
      b.onclick = () => go(() => Categoria(i));
      griglia.appendChild(b);
    });
    box.appendChild(griglia);
  };
  input.addEventListener('input', paint);
  paint();
}
function rigaFrase(p) {
  const row = $('<div class="item"><div class="body"><b></b><small></small></div></div>');
  row.querySelector('b').appendChild(tapText(p.en));
  row.querySelector('small').textContent = p.it;
  row.append(iconButton('vol', 'Ascolta', () => say(p.en), 'sm'), iconButton('slow', 'Lentamente', () => say(p.en, { rate: SLOW }), 'sm plain'),
    iconButton('plus', 'Aggiungi al ripasso', b => { const all = srs(); all[p.id] = Object.assign(all[p.id] || { box: 0, seen: 0, ok: 0 }, { due: Date.now() }); save(K.srs, all); b.disabled = true; toast('Aggiunta al ripasso'); }, 'sm plain'));
  return row;
}
function Categoria(i) {
  const cat = cultura().frasario[i];
  const c = screen(cat.titolo);
  const testa = $(`<div class="cat-testa"><span class="ico solo ${cat.colore}">${DIS.motivo(cat.motivo)}</span><div><h2></h2><p class="muted small">${plur(cat.frasi.length, 'frase', 'frasi')} · tocca una parola per la traduzione</p></div></div>`);
  testa.querySelector('h2').textContent = cat.titolo;
  c.appendChild(testa);
  continueButton(c, `${ic('target')} Allena queste frasi`, () => sessione(cat.titolo, sample(cat.frasi, 10).map(f => ({ k: pick(['ml', 'mo', 'ml', 'mt']), id: f.id })), 'Frasi allenate!', () => swap(() => Categoria(i))));
  const list = $('<div class="list" style="margin-top:12px"></div>');
  cat.frasi.forEach(f => list.appendChild(rigaFrase(f)));
  c.appendChild(list);
}

/* =====================================================================
   Letture e cultura
   ===================================================================== */
function Cultura() {
  const c = screen('Letture e cultura');
  c.appendChild($(`<div class="card scena-te">${DIS.te()}</div>`));
  const lette = load(LETTE, {});
  const L = cultura().letture;
  ['A1', 'A2', 'B1', 'B2'].forEach(liv => {
    const list = L.filter(x => x.liv === liv);
    if (!list.length) return;
    c.appendChild($(`<div class="sec-h">Letture · ${liv}</div>`));
    const box = $('<div class="azioni"></div>');
    list.forEach(x => {
      const n = L.indexOf(x);
      const b = $(`<button type="button" class="azione ${['g1', 'g4', 'g5', 'g2'][['A1', 'A2', 'B1', 'B2'].indexOf(liv)]}">${DIS.motivo(MOTIVI_LETTURE[n % MOTIVI_LETTURE.length])}<span class="ico">${ic(lette[x.id] ? 'check' : 'book')}</span><span class="txt"><b lang="en"></b><small></small></span>${ic('next')}</button>`);
      b.querySelector('b').textContent = x.titolo;
      b.querySelector('small').textContent = x.it;
      b.onclick = () => go(() => Lettura(n));
      box.appendChild(b);
    });
    c.appendChild(box);
  });
  c.appendChild($('<div class="sec-h">Cultura</div>'));
  menu(c, [
    ['cabina', 'globe', 'g2', 'Curiosità britanniche', `${cultura().curiosita.length} cose da sapere, in inglese facile`, () => go(Curiosita)],
    ['abc', 'spark', 'g6', 'Parole gemelle', '-tion, -ty, -ous: migliaia di parole gratis', () => go(Trucchi)],
  ]);
}
const MOTIVI_LETTURE = ['bulldog', 'bulldog', 'cassetta', 'cartelli', 'ponte', 'ombrello', 'bus', 'teiera', 'valigia', 'piuma', 'detective', 'tazze', 'cassetta', 'cartelli', 'cabina', 'bigben'];
function Lettura(n) {
  const x = cultura().letture[n];
  const c = screen(`Lettura · ${x.liv}`);
  c.appendChild($(`<div class="card flat center"><span class="pill level">${x.liv}</span><h2 lang="en" style="margin:8px 0 4px">${esc(x.titolo)}</h2><div class="muted small">${esc(x.it)} · leggi e ascolta, tocca le parole che non ricordi</div></div>`));
  textBlock(c, x.righe);
  if (x.domande.length) {
    c.appendChild($('<div class="sec-h">Hai capito?</div>'));
    x.domande.forEach(q => {
      const box = $('<div class="card"><b></b><div style="height:8px"></div></div>');
      box.querySelector('b').textContent = q.q;
      choices(box, shuffle([q.ok, ...q.opts]), q.ok, ok => record(ok));
      c.appendChild(box);
    });
  }
  continueButton(c, `${ic('check')} Letta`, () => {
    const l = load(LETTE, {});
    if (!l[x.id]) { l[x.id] = today(); save(LETTE, l); addXP(30); }
    touchStreak();
    history.back();
  });
}
function Curiosita() {
  const c = screen('Curiosità britanniche');
  intro(c, 'Vita, abitudini e storia del Regno Unito in frasi semplici. Tocca una parola per tradurla.');
  cultura().curiosita.forEach((x, i) => {
    const card = $(`<div class="card curio ${['g2', 'g1', 'g4', 'g5', 'g6'][i % 5]}"><p lang="en"></p><p class="muted small"></p><div class="row"></div></div>`);
    card.querySelector('p').appendChild(tapText(x.en));
    card.querySelectorAll('p')[1].textContent = x.it;
    card.querySelector('.row').append(iconButton('vol', 'Ascolta', () => say(x.en), 'sm'), iconButton('slow', 'Lentamente', () => say(x.en, { rate: SLOW }), 'sm plain'));
    c.appendChild(card);
  });
}
function Trucchi() {
  const c = screen('Parole gemelle');
  intro(c, 'Migliaia di parole inglesi sono quasi italiane: basta riconoscere la finale. Ma attenzione ai <b>falsi amici</b>!');
  cultura().trucchi.forEach(t => {
    const card = $(`<div class="card gemelle ${t.colore}"><h3></h3><p class="muted small"></p><div class="coppie"></div></div>`);
    card.querySelector('h3').textContent = t.titolo;
    card.querySelector('p').textContent = t.nota;
    t.coppie.forEach(p => {
      const b = $(`<button type="button" class="chip"><b lang="en"></b><small></small></button>`);
      b.querySelector('b').textContent = p.en;
      b.querySelector('small').textContent = p.it;
      b.onclick = () => say(p.en);
      card.querySelector('.coppie').appendChild(b);
    });
    c.appendChild(card);
  });
  continueButton(c, `${ic('warn')} Ai falsi amici`, () => go(FalseFriends));
}

/* =====================================================================
   Modi di dire e proverbi
   ===================================================================== */
let tabModi = 'modi';
function ModiDiDire() {
  const c = screen('Modi di dire');
  intro(c, 'Il sale dell’inglese: idiomi e proverbi, con l’esempio e l’equivalente italiano.');
  const list = $('<div></div>');
  chipsScelta(c, [['modi', 'Modi di dire'], ['proverbi', 'Proverbi']], tabModi, v => { tabModi = v; paint(); });
  continueButton(c, `${ic('target')} Quiz: che cosa vuol dire?`, () => go(QuizModi));
  c.appendChild($('<div style="height:10px"></div>'));
  c.appendChild(list);
  function paint() {
    list.innerHTML = '';
    cultura()[tabModi].forEach(x => {
      const card = $('<div class="card modo"><div class="row"><b class="grow" lang="en"></b></div><p class="it"></p></div>');
      card.querySelector('b').appendChild(tapText(x.en));
      card.querySelector('.row').appendChild(iconButton('vol', 'Ascolta', () => say(x.en), 'sm'));
      card.querySelector('.it').textContent = x.it;
      if (x.es) {
        const es = $('<p class="es"><span lang="en"></span> <span class="muted"></span></p>');
        es.querySelector('[lang]').appendChild(tapText(x.es));
        es.querySelector('.muted').textContent = '— ' + x.esit;
        card.appendChild(es);
      }
      list.appendChild(card);
    });
  }
  paint();
}
function QuizModi() {
  const tutti = cultura()[tabModi];
  const items = sample(tutti, 10);
  const c = screen('Quiz');
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let n = 0, ok = 0;
  const next = () => {
    if (n >= items.length) { touchStreak(); return swap(() => simpleDone('Quiz finito!', `${ok} giuste su ${items.length}.`, () => swap(QuizModi))); }
    bar(n, items.length);
    wrap.innerHTML = '';
    const x = items[n];
    kick(wrap, 'quote', 'Che cosa vuol dire?');
    qcard(wrap, x.en, x.es || '');
    const altri = sample(tutti.filter(y => y.it !== x.it), 3).map(y => y.it);
    choices(wrap, shuffle([x.it, ...altri]), x.it, good => {
      if (good) ok++;
      record(good);
      n++;
      if (x.esit) wrap.appendChild(feedback(good ? 'ok' : 'ko', good ? 'Giusto!' : 'Significa', `<div class="expl">${esc(x.esit)}</div>`));
      say(x.es || x.en);
      continueButton(wrap, `Continua ${ic('next')}`, next);
    });
  };
  next();
}
