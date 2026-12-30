/* English — da zero al B2
   App senza librerie: i contenuti arrivano da data/*.json (generati da
   scripts/build.py), i progressi restano sul dispositivo (chiavi «eng_…»).
   Il dominio andrisis2.github.io è condiviso con altre app: si toccano solo
   le proprie chiavi, cache e service worker. */
'use strict';

/* =====================================================================
   Utilità
   ===================================================================== */
const $ = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const sample = (a, n) => shuffle(a).slice(0, n);
const pick = a => a[Math.floor(Math.random() * a.length)];
const uniq = a => [...new Set(a)];
const plur = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => isoDay(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return isoDay(d); };
const appEl = document.getElementById('app');

/* =====================================================================
   Archivio sul dispositivo
   ===================================================================== */
const K = {
  course: 'eng_course_v1', srs: 'eng_srs_v1', settings: 'eng_settings_v1', activity: 'eng_activity_v1',
  streak: 'eng_streak_v1', errors: 'eng_errors_v1', writing: 'eng_writing_v1', saved: 'eng_saved_v1',
  sess: 'eng_sess_v1', xp: 'eng_xp_v1', records: 'eng_records_v1',
};
function load(key, def) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? def; } catch { return def; } }
function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { toast('Memoria piena: esporta i progressi dalle Impostazioni.'); } }
const settings = () => Object.assign({ tema: 'auto', voce: '', rate: 0.95, reviewSize: 20, autoplay: true }, load(K.settings, {}));

/* =====================================================================
   Voce (sintesi) e microfono (riconoscimento)
   ===================================================================== */
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let VOICES = [];
function loadVoices() { if (synth) VOICES = synth.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)); }
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
function scoreVoice(v) {
  let s = /en[-_]GB/i.test(v.lang) ? 10 : /en[-_](IE|AU|NZ)/i.test(v.lang) ? 4 : /en[-_]US/i.test(v.lang) ? 3 : 0;
  if (/google|natural|neural|premium|enhanced/i.test(v.name)) s += 3;
  return s;
}
const FEM = /female|woman|kate|serena|martha|stephanie|amy|emma|libby|sonia|hazel|susan|samantha|victoria|karen|moira|tessa|fiona/i;
const MASC = /\bmale\b|daniel|arthur|oliver|george|ryan|thomas|brian|david|james|alex/i;
function mainVoice() {
  const want = settings().voce;
  return VOICES.find(v => v.name === want) || VOICES.slice().sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || null;
}
function secondVoice() {
  const a = mainVoice();
  if (!a) return null;
  const rest = VOICES.filter(v => v.name !== a.name).sort((x, y) => scoreVoice(y) - scoreVoice(x));
  const aFem = FEM.test(a.name);
  return rest.find(v => aFem ? MASC.test(v.name) && !FEM.test(v.name) : FEM.test(v.name))
    || rest.find(v => /en[-_]GB/i.test(v.lang)) || a;
}
// la voce di Oliver: la migliore tra quelle riconoscibili come maschili
const isMale = v => MASC.test(v.name) && !FEM.test(v.name);
const maleVoice = () => VOICES.filter(isMale).sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || mainVoice();
const SLOW = 0.62;
let speakGen = 0, interrupted = null;
function say(text, opts = {}) {
  if (interrupted) { const f = interrupted; interrupted = null; f(); }
  const gen = ++speakGen;
  const clean = String(text).replace(/[“”"«»]/g, '').replace(/…/g, '...');
  let finished = false;
  const end = () => { if (finished || gen !== speakGen) return; finished = true; interrupted = null; opts.onend && opts.onend(); };
  if (!synth) { setTimeout(end, 400); return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  const main = mainVoice();
  const v = opts.voice === 'B' ? secondVoice() : opts.voice === 'M' ? maleVoice() : main;
  u.lang = v ? v.lang : 'en-GB';
  if (v) u.voice = v;
  u.rate = opts.rate || settings().rate;
  if (opts.voice === 'B' && v === main) u.pitch = 0.8;
  // nessuna voce maschile riconoscibile sul telefono: si abbassa il tono
  if (opts.voice === 'M' && !(v && isMale(v))) u.pitch = 0.8;
  u.onend = end;
  u.onerror = end;
  interrupted = opts.oninterrupt || null;
  synth.speak(u);
  // alcuni browser non avvisano quando hanno finito: rete di sicurezza
  if (opts.onend) setTimeout(end, 2500 + clean.split(/\s+/).length * 650 / (u.rate || 1));
}
function stopSpeech() { if (interrupted) { const f = interrupted; interrupted = null; f(); } speakGen++; synth && synth.cancel(); }

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let activeRec = null;
function listen({ onResult, onEnd }) {
  if (!SR) return false;
  stopSpeech();
  try { activeRec && activeRec.abort(); } catch {}
  const r = new SR();
  r.lang = 'en-GB';
  r.interimResults = false;
  r.maxAlternatives = 5;
  let got = false;
  r.onresult = e => { got = true; onResult([...e.results[0]].map(a => a.transcript)); };
  r.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Per parlare devi permettere l’uso del microfono.');
    else if (e.error === 'network') toast('Il riconoscimento vocale richiede internet.');
    else if (e.error !== 'aborted') toast('Non ho sentito bene: riprova.');
  };
  r.onend = () => { activeRec = null; onEnd && onEnd(got); };
  try { r.start(); } catch { return false; }
  activeRec = r;
  return true;
}

/* =====================================================================
   Confronto delle risposte
   ===================================================================== */
const NUM_W = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const TENS_W = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function numWords(n) {
  n = +n;
  if (n < 20) return NUM_W[n];
  if (n < 100) return TENS_W[Math.floor(n / 10)] + (n % 10 ? ' ' + NUM_W[n % 10] : '');
  if (n === 100) return 'one hundred';
  return String(n);
}
const ORD_W = ['zeroth','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth'];
const ORD_TENS = ['','','twentieth','thirtieth','fortieth','fiftieth','sixtieth','seventieth','eightieth','ninetieth'];
function ordWords(n) {
  n = +n;
  if (n < 20) return ORD_W[n];
  if (n < 100) return n % 10 ? TENS_W[Math.floor(n / 10)] + ' ' + ORD_W[n % 10] : ORD_TENS[n / 10];
  return String(n);
}
// Dopo ’s e ’d un participio dice se sono «has» e «had» oppure «is» e «would».
// «would gone» e «is been» non esistono: lì la lettura è una sola. «she’s finished» ne ha due.
const PART = 'been|got|gone|had|done|seen|made|taken|eaten|given|left|found|lost|met|heard|told|written|bought|paid|said|sent|spent|slept|kept|felt|brought|caught|thought|taught|sold|understood|stood|sat|known|grown|flown|driven|spoken|chosen|broken|forgotten|begun|drunk|sung|swum|worn|ridden|won|built|held|woken|fallen|hidden|stolen|thrown|torn|(?![a-z]*eed\\b)[a-z]{2,}ed';
const PRIMA = '(?:(?:never|already|just|ever|not|also|only|really|even|still) )?';
const AGG_ED = '(?:tired|bored|interested|excited|worried|scared|surprised|married|relaxed|annoyed|pleased|embarrassed|disappointed|confused|shocked|amazed|frightened|relieved|retired|crowded|closed)\\b';
const D_HAD = new RegExp(`'d (?=${PRIMA}(?:better|${PART})\\b)`, 'g');
const S_HAS = new RegExp(`'s (?=${PRIMA}(?:been|got|had)\\b)`, 'g');
const S_HAS_FORSE = new RegExp(`'s (?=${PRIMA}(?!${AGG_ED})(?:${PART}|come|become|run|put|set|shut|read)\\b)`, 'g');
function norm(s, expand = true) {
  let t = String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'").replace(/\b([ap])\.m\./g, '$1m');
  if (expand) {
    t = t.replace(/\bcan't\b|\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not');
    t = t.replace(D_HAD, ' had ').replace(S_HAS, ' has ');
    if (expand === 'passato') t = t.replace(S_HAS_FORSE, ' has ');
    t = t.replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
      .replace(/'d\b/g, ' would').replace(/\b(he|she|it|that|what|where|who|there|here|how|when)'s\b/g, '$1 is')
      .replace(/\blet's\b/g, 'let us');
  }
  t = t.replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, (m, n) => ordWords(n))
    .replace(/\b(\d{1,3})\b/g, (m, n) => numWords(n)).replace(/\be-mail\b/g, 'email').replace(/-/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/(^|\s)'+|'+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
  return t.replace(/\b(ok|o k)\b/g, 'okay');
}
function isCorrect(input, answers, opt = {}) {
  const strictIn = norm(input, false);
  if (answers.some(a => norm(a, false) === strictIn)) return true;
  if (opt.strict) return false;
  // le due letture di ’s e ’d: «is/would» oppure «has/had»
  return [true, 'passato'].some(e => {
    const x = norm(input, e);
    if (opt.wrong && norm(opt.wrong, e) === x) return false;
    return answers.some(a => norm(a, e) === x);
  });
}
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Le parole di «target» che mancano in «input», evidenziate
function diffWords(target, input) {
  const words = String(target).split(/\s+/);
  const flat = [];
  words.forEach((w, k) => norm(w).split(' ').filter(Boolean).forEach(t => flat.push([t, k])));
  const b = norm(input).split(' ').filter(Boolean);
  const dp = Array.from({ length: flat.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = flat.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = flat[i][0] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const miss = new Set(flat.map(f => f[1]));
  const hit = new Set();
  for (let i = 0, j = 0; i < flat.length && j < b.length;) {
    if (flat[i][0] === b[j]) { hit.add(i); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  words.forEach((w, k) => { if (flat.every((f, i) => f[1] !== k || hit.has(i))) miss.delete(k); });
  return {
    html: words.map((w, k) => miss.has(k) ? `<span class="miss">${esc(w)}</span>` : esc(w)).join(' '),
    score: flat.length ? hit.size / flat.length : 0,
  };
}

/* =====================================================================
   Contenuti
   ===================================================================== */
const D = { idx: null, days: {}, gl: {}, words: {}, sents: {}, ex: {}, quiz: {}, trans: {}, fr: {}, extra: { suoni: [], verbi: [], falsi: [] } };
async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
function integrate(mod) {
  Object.assign(D.gl, mod.gl);
  for (const d of mod.giorni) {
    D.days[d.g] = d;
    (d.parole || []).forEach(p => { D.words[p.id] = Object.assign(p, { g: d.g }); });
    (d.frasi || []).forEach(f => { D.sents[f.id] = Object.assign(f, { g: d.g }); });
    (d.esercizi || []).forEach(e => { D.ex[e.id] = Object.assign(e, { g: d.g }); });
    (d.domande || []).forEach(e => { D.quiz[e.id] = Object.assign(e, { g: d.g }); });
    (d.traduci || []).forEach(t => { D.trans[t.id] = Object.assign(t, { g: d.g }); });
  }
}
async function loadData() {
  D.idx = await getJSON('data/indice.json');
  const files = D.idx.moduli.filter(m => m.file).map(m => 'data/' + m.file);
  (await Promise.all(files.map(getJSON))).forEach(integrate);
  try { D.extra = await getJSON('data/extra.json'); } catch {}
  try {
    const c = await getJSON('data/cultura.json');
    D.extra.cultura = c;
    for (const [k, v] of Object.entries(c.gl)) if (!D.gl[k]) D.gl[k] = v;
    c.frasario.forEach(cat => cat.frasi.forEach(f => { f.id = 'fr:' + f.en.toLowerCase().replace(/[^a-z0-9]+/g, '-'); D.fr[f.id] = f; }));
  } catch {}
}
const dayInfo = g => D.days[g] || null;
const dayTitle = g => (D.idx.giorni[g - 1] || {}).t || `Giorno ${g}`;
const moduleOfDay = g => g >= 365 ? 13 : Math.ceil(g / 28);
const weekOfDay = g => g >= 365 ? 52 : Math.ceil(g / 7);
const levelOfDay = g => g <= 56 ? 'A1' : g <= 140 ? 'A2' : g <= 252 ? 'B1' : 'B2';
const weekName = w => (D.idx.settimane[w - 1] || {}).t || `Settimana ${w}`;
const savedWords = () => load(K.saved, []);
const wordById = id => D.words[id] || savedWords().find(x => x.id === id) || null;
const exists = id => !!(wordById(id) || D.fr[id] || D.sents[id] || D.ex[id] || D.trans[id] || D.quiz[id]);

/* =====================================================================
   Stato del corso, ripetizione dilazionata, attività
   ===================================================================== */
const course = () => Object.assign({ cur: 1, g: {}, test: {} }, load(K.course, {}));
function updCourse(fn) { const c = course(); fn(c); save(K.course, c); return c; }
const dayState = g => course().g[g] || {};
const isDone = (g, c = course()) => !!(c.g[g] && (c.g[g].f || c.g[g].n));
function currentDay() {
  const c = course();
  let g = c.cur || 1;
  while (g < 365 && isDone(g, c)) g++;
  return g;
}

const STEP = {
  ripasso: ['repeat', 'Ripasso', 'Le cose in scadenza'],
  lezione: ['book', 'Lezione', 'La spiegazione, in italiano'],
  parole: ['cards', 'Parole nuove', 'Con pronuncia ed esempi'],
  dialogo: ['ear', 'Dialogo', 'Prima ascolta, poi leggi'],
  frasi: ['chat', 'Frasi', 'Ascolta e ripeti'],
  esercizi: ['target', 'Esercizi', 'Scelta, scrittura, ascolto, errori'],
  traduci: ['swap', 'Traduci', 'Dall’italiano all’inglese'],
  parla: ['mic', 'Parla', 'Rispondi e recita a voce'],
  scrivi: ['pen', 'Scrivi', 'Un breve testo tutto tuo'],
  extra: ['globe', 'Fuori dall’app', '30 minuti di inglese vero'],
  riepilogo: ['list', 'Riepilogo', 'I punti della settimana'],
  lettura: ['book', 'Lettura', 'Un testo con le cose imparate'],
  test: ['check', 'Test della settimana', 'Per vedere cosa è rimasto'],
  modulo: ['bolt', 'Test del modulo', 'Le ultime quattro settimane'],
  esame: ['bolt', 'Esame finale', 'Tutto il corso'],
};
const STEP_COL = {
  ripasso: ['g2', 'teiera'], lezione: ['g1', 'cabina'], parole: ['g6', 'cartoline'], dialogo: ['g4', 'tazze'], frasi: ['g5', 'fumetti'],
  esercizi: ['g9', 'freccette'], traduci: ['g3', 'cartelli'], parla: ['g7', 'bigben'], scrivi: ['g8', 'piuma'], extra: ['g4', 'bus'],
  riepilogo: ['g1', 'corona'], lettura: ['g5', 'stonehenge'], test: ['g2', 'orologio'], modulo: ['g9', 'leone'], esame: ['g8', 'corona'],
};
const OPTIONAL = new Set(['ripasso', 'parla', 'scrivi', 'extra']);
function stepsOf(d) {
  if (!d) return [];
  if (d.tipo === 'esame') return ['ripasso', d.lettura && 'lettura', 'esame', d.scrivi && 'scrivi'].filter(Boolean);
  if (d.tipo === 'ripasso' || d.tipo === 'modulo') {
    return ['riepilogo', d.lettura && 'lettura', 'test', d.tipo === 'modulo' && 'modulo', (d.parla || []).length && 'parla',
      d.scrivi && 'scrivi', 'ripasso', 'extra'].filter(Boolean);
  }
  return ['ripasso', d.lezione && 'lezione', (d.parole || []).length && 'parole', d.dialogo && 'dialogo',
    (d.frasi || []).length && 'frasi', 'esercizi', (d.traduci || []).length && 'traduci',
    (d.parla || []).length && 'parla', d.scrivi && 'scrivi', 'extra'].filter(Boolean);
}
const coreSteps = d => stepsOf(d).filter(s => !OPTIONAL.has(s));
const doneSteps = g => new Set(dayState(g).p || []);
function nextStep(g, after) {
  const d = dayInfo(g), done = doneSteps(g), steps = stepsOf(d);
  for (let k = after ? steps.indexOf(after) + 1 : 0; k < steps.length; k++) {
    const s = steps[k];
    if (!done.has(s) && !(s === 'ripasso' && !dueList().length)) return s;
  }
  return null;
}

const streakNow = () => { const s = load(K.streak, {}); return s.last === today() || s.last === yesterday() ? s.n || 0 : 0; };
function touchStreak() {
  const s = load(K.streak, {}), t = today();
  if (s.last === t) return;
  const n = s.last === yesterday() ? (s.n || 0) + 1 : 1;
  save(K.streak, { last: t, n, max: Math.max(n, s.max || 0, s.n || 0) });
}
function addXP(n) { save(K.xp, load(K.xp, 0) + n); }
function record(ok) {
  const a = load(K.activity, {}), t = today();
  const x = a[t] || { r: 0, ok: 0 };
  x.r++; if (ok) x.ok++;
  a[t] = x;
  save(K.activity, a);
  addXP(ok ? 10 : 2);
}
function markStep(g, step) {
  const d = dayInfo(g);
  let completed = false;
  updCourse(c => {
    const x = c.g[g] = c.g[g] || {};
    x.p = x.p || [];
    if (!x.p.includes(step)) x.p.push(step);
    if (!x.f && d && coreSteps(d).every(s => x.p.includes(s))) { x.f = today(); completed = true; }
    c.start = c.start || today();
    if (g === c.cur) { let n = g; while (n < 365 && isDone(n, c)) n++; c.cur = n; }
  });
  touchStreak();
  if (completed) addXP(50);
  return completed;
}

const INTERVALS = [1, 3, 7, 16, 35, 75, 160]; // giorni di attesa per le «scatole» 1, 2, 3…
const srs = () => load(K.srs, {});
function dueIn(days) { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(3, 0, 0, 0); return d.getTime(); }
function grade(id, ok, quasi) {
  if (D.quiz[id]) { record(ok); return; }            // le domande sul testo non si ripassano
  const all = srs(), s = all[id] || { box: 0, seen: 0, ok: 0 };
  if (quasi) { s.box = Math.max(0, s.box - 1); s.due = dueIn(1); }
  else if (ok) { s.box = (s.box || 0) + 1; s.due = dueIn(INTERVALS[Math.min(s.box - 1, INTERVALS.length - 1)]); }
  else { s.box = 0; s.due = Date.now(); }
  s.seen++; if (ok) s.ok++;
  s.last = Date.now();
  all[id] = s;
  save(K.srs, all);
  record(ok && !quasi);
  if (ok && !quasi) removeError(id); else addError(id);
}
function addError(id) { const e = load(K.errors, []).filter(x => x !== id); e.unshift(id); save(K.errors, e.slice(0, 150)); }
function removeError(id) { const e = load(K.errors, []); if (e.includes(id)) save(K.errors, e.filter(x => x !== id)); }
function dueList() {
  const c = course(), all = srs(), now = Date.now(), out = [];
  for (const [id, s] of Object.entries(all)) if (s.due <= now && exists(id)) out.push({ id, due: s.due, box: s.box });
  // parole di giorni studiati ma mai interrogate
  for (const w of Object.values(D.words)) {
    const x = c.g[w.g];
    if (!all[w.id] && x && (x.p || []).includes('parole')) out.push({ id: w.id, due: 0, box: 0 });
  }
  return out.sort((a, b) => a.due - b.due);
}
// «Lo so già»: i giorni contano come fatti, le parole entrano nel ripasso a poche per volta
function markKnown(days, on) {
  const fresh = [];
  updCourse(c => {
    for (const g of days) {
      const d = dayInfo(g);
      if (on) {
        const x = c.g[g] = c.g[g] || {};
        if (!x.f && !x.n) { x.n = today(); (d?.parole || []).forEach(p => fresh.push(p.id)); }
      } else delete c.g[g];
    }
    let n = c.cur || 1;
    while (n < 365 && isDone(n, c)) n++;
    c.cur = n;
  });
  if (fresh.length) {
    const all = srs(), seed = shuffle(fresh.filter(id => !all[id]));
    const spread = Math.max(3, Math.ceil(seed.length / 12));
    seed.forEach((id, k) => { all[id] = { box: 2, seen: 0, ok: 0, due: dueIn(1 + Math.floor(k * spread / Math.max(1, seed.length))) }; });
    save(K.srs, all);
  }
}

/* =====================================================================
   Navigazione
   ===================================================================== */
const stack = [];
const scrollAt = [];
let leavers = [];
const onLeave = f => leavers.push(f);
function leave() {
  leavers.forEach(f => { try { f(); } catch {} });
  leavers = [];
  clearTimeout(autoTimer);
  stopSpeech();
  try { activeRec && activeRec.abort(); } catch {}
  closePop();
}
function render() { leave(); (stack[stack.length - 1] || Home)(); }
function go(fn) { scrollAt[stack.length] = window.scrollY; stack.push(fn); history.pushState({ d: stack.length }, ''); render(); window.scrollTo(0, 0); }
function swap(fn) { if (!stack.length) return go(fn); stack[stack.length - 1] = fn; render(); window.scrollTo(0, 0); }
window.addEventListener('popstate', e => {
  if (!D.idx) return;
  const depth = e.state?.d || 0;
  if (depth > stack.length) { history.go(stack.length - depth); return; }   // voci rimaste da una sessione precedente
  stack.length = depth;
  render();
  const y = scrollAt[depth] || 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
});
document.getElementById('back').onclick = () => history.back();
function screen(title, right) {
  document.body.classList.toggle('is-home', !title);
  if (title) { document.getElementById('scena').innerHTML = ''; tinta(buio() ? '#191e31' : '#ffffff'); }
  document.getElementById('title').textContent = title || 'English';
  const br = document.getElementById('bar-right');
  br.innerHTML = '';
  if (right) br.append(...right);
  const c = $('<div class="fade-in"></div>');
  appEl.innerHTML = '';
  appEl.appendChild(c);
  return c;
}
function barButton(html, label, fn, cls) {
  const b = $(`<button class="bar-btn${cls ? ' ' + cls : ''}" type="button" aria-label="${esc(label)}">${html}</button>`);
  b.onclick = fn;
  return b;
}
function swipe(el, cb) {
  let x = null, y = null;
  el.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    x = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) cb(dx < 0 ? -1 : 1);
  }, { passive: true });
}
function toast(text) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const el = $('<div class="toast" role="status"></div>');
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}
function progress(c) {
  const el = $('<div class="pbar-row"><div class="pbar"><i></i></div><span></span></div>');
  c.appendChild(el);
  return (i, n) => { el.querySelector('i').style.width = (n ? i / n * 100 : 0) + '%'; el.querySelector('span').textContent = `${Math.min(i + 1, n)}/${n}`; };
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.defaultPrevented) return;
  if (e.target.closest('textarea,button,select')) return;
  const b = document.querySelector('[data-enter]:not(:disabled)');
  if (b) { e.preventDefault(); b.click(); }
});

/* =====================================================================
   Testo inglese: tocco sulle parole, lezioni in markdown
   ===================================================================== */
let popEl = null;
function closePop() {
  popEl && popEl.remove();
  popEl = null;
  document.querySelectorAll('.w.on,.en.on').forEach(x => x.classList.remove('on'));
}
// Nomi di persona che sono anche parole comuni: con la maiuscola valgono come nomi
const NOMI_PROPRI = { Mark: 'Mark (nome di persona)', Rob: 'Rob (nome di persona)' };
function lookup(word) {
  if (NOMI_PROPRI[word]) return [NOMI_PROPRI[word], '', '', 'nome'];
  const k = word.toLowerCase().replace(/’/g, "'");
  if (D.gl[k]) return D.gl[k];
  if (D.gl[k.replace(/'s$/, '')]) return D.gl[k.replace(/'s$/, '')];
  const piano = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (piano !== k && D.gl[piano]) return D.gl[piano];
  const w = Object.values(D.words).find(p => p.en.toLowerCase() === k);
  return w ? [w.it, w.ipa] : null;
}
function wordPop(el, word) {
  closePop();
  const r = lookup(word);
  say(word);
  el.classList.add('on');
  const p = $('<div class="pop" role="dialog"><div><b></b> <span class="ipa"></span></div><div class="tr"></div><div class="row"></div></div>');
  p.querySelector('b').textContent = word;
  if (r) {
    p.querySelector('.ipa').textContent = r[1] ? `/${r[1]}/` : '';
    p.querySelector('.tr').textContent = r[0] + (r[2] ? ` (da «${r[2]}»)` : '');
  } else p.querySelector('.tr').textContent = 'Parola non ancora nel corso';
  const row = p.querySelector('.row');
  const a = $(`<button class="btn sm soft" type="button" aria-label="Ascolta">${ic('vol')}</button>`);
  a.onclick = () => say(word);
  const s = $(`<button class="btn sm" type="button">${ic('slow')} Lento</button>`);
  s.onclick = () => say(word, { rate: SLOW });
  row.append(a, s);
  if (r && r[3] !== 'nome') {
    const add = $(`<button class="btn sm" type="button">${ic('plus')} Ripasso</button>`);
    add.onclick = () => { saveWord(r[2] || word.toLowerCase(), r[0], r[1]); add.disabled = true; add.textContent = 'Aggiunta'; };
    row.append(add);
  }
  document.body.appendChild(p);
  const rc = el.getBoundingClientRect(), pw = p.offsetWidth;
  p.style.left = Math.max(12, Math.min(window.innerWidth - pw - 12, rc.left + rc.width / 2 - pw / 2)) + window.scrollX + 'px';
  const below = rc.bottom + p.offsetHeight + 16 < window.innerHeight;
  p.style.top = (below ? rc.bottom + 8 : Math.max(8, rc.top - p.offsetHeight - 8)) + window.scrollY + 'px';
  popEl = p;
}
document.addEventListener('pointerdown', e => { if (popEl && !popEl.contains(e.target) && !e.target.closest('.w,.en')) closePop(); }, true);
function saveWord(en, it, ipa) {
  const known = Object.values(D.words).find(p => p.en.toLowerCase() === en.toLowerCase());
  const id = known ? known.id : 's:' + en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!known) { const l = savedWords(); if (!l.some(x => x.id === id)) { l.push({ id, en, it, ipa: ipa || '', t: '' }); save(K.saved, l); } }
  const all = srs();
  all[id] = Object.assign(all[id] || { box: 0, seen: 0, ok: 0 }, { due: Date.now() });
  save(K.srs, all);
  toast('Aggiunta al ripasso');
}
// Testo inglese con ogni parola toccabile
function tapText(text) {
  const span = document.createElement('span');
  span.lang = 'en';
  String(text).split(/([A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+)*)/).forEach((part, i) => {
    if (i % 2) {
      const w = document.createElement('span');
      w.className = 'w';
      w.textContent = part;
      w.onclick = e => { e.stopPropagation(); wordPop(w, part); };
      span.appendChild(w);
    } else if (part) span.appendChild(document.createTextNode(part));
  });
  return span;
}
function mdInline(s) {
  return esc(s).replace(/`([^`]+)`/g, '<span class="en" lang="en" role="button" tabindex="0">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(«])\*([^*]+)\*/g, '$1<i>$2</i>');
}
function md(src) {
  const rows = String(src || '').split('\n');
  const special = r => /^(####\s|\||>|\s*-\s|\s*\d+\.\s)/.test(r);
  let out = '', i = 0;
  const take = re => { const got = []; while (i < rows.length && re.test(rows[i])) got.push(rows[i++]); return got; };
  while (i < rows.length) {
    const r = rows[i];
    if (!r.trim()) { i++; continue; }
    if (/^####\s+/.test(r)) { out += `<h3>${mdInline(r.replace(/^####\s+/, ''))}</h3>`; i++; continue; }
    if (/^\|/.test(r)) {
      const cells = take(/^\|/).map(x => x.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
      const head = cells[0], body = cells.slice(1).filter(c => !c.every(x => /^:?-{2,}:?$/.test(x)));
      out += `<div class="tbl${head.length > 3 ? ' fitta' : ''}"><table><thead><tr>${head.map(c => `<th>${mdInline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(c => `<tr>${c.map(x => `<td>${mdInline(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (/^>/.test(r)) { out += `<div class="box">${ic('bulb')}<div>${take(/^>/).map(x => mdInline(x.replace(/^>\s?/, ''))).join('<br>')}</div></div>`; continue; }
    if (/^\s*-\s+/.test(r)) { out += `<ul>${take(/^\s*-\s+/).map(x => `<li>${mdInline(x.replace(/^\s*-\s+/, ''))}</li>`).join('')}</ul>`; continue; }
    if (/^\s*\d+\.\s+/.test(r)) { out += `<ol>${take(/^\s*\d+\.\s+/).map(x => `<li>${mdInline(x.replace(/^\s*\d+\.\s+/, ''))}</li>`).join('')}</ol>`; continue; }
    const p = [];
    while (i < rows.length && rows[i].trim() && !special(rows[i])) p.push(rows[i++]);
    out += `<p>${p.map(mdInline).join('<br>')}</p>`;
  }
  return out;
}
// Tocco sull'inglese (tra apici rovesciati) nelle lezioni
function wireEn(el) {
  el.addEventListener('click', e => {
    const t = e.target.closest('.en');
    if (!t) return;
    const txt = t.textContent.trim();
    if (/^\/.*\/$/.test(txt)) return;
    if (/^[A-Za-z]+(['’][A-Za-z]+)?$/.test(txt) && lookup(txt)) wordPop(t, txt);
    else { say(txt); t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 900); }
  });
}

/* =====================================================================
   Componenti comuni
   ===================================================================== */
function kick(c, icon, text) { c.appendChild($(`<div class="kick">${ic(icon)}<span>${esc(text)}</span></div>`)); }
function qcard(c, q, sub) {
  const card = $('<div class="qcard"><div class="q"></div></div>');
  const el = card.querySelector('.q');
  el.textContent = q;
  if (String(q).length > 60) el.classList.add('long');
  if (sub) { const s = $('<div class="sub"></div>'); s.textContent = sub; card.appendChild(s); }
  c.appendChild(card);
  return card;
}
function playButtons(text, opts = {}) {
  const row = $('<div></div>');
  const a = $(`<button class="big-play${opts.small ? ' sm' : ''}" type="button" aria-label="Ascolta">${ic('vol')}</button>`);
  const b = $(`<button class="big-play sm" type="button" aria-label="Ascolta lentamente">${ic('slow')}</button>`);
  a.onclick = () => say(text, opts);
  b.onclick = () => say(text, Object.assign({}, opts, { rate: SLOW }));
  row.append(a, b);
  return row;
}
function iconButton(icon, label, fn, cls) {
  const b = $(`<button class="icon-btn${cls ? ' ' + cls : ''}" type="button" aria-label="${esc(label)}">${ic(icon)}</button>`);
  b.onclick = e => { e.stopPropagation(); fn(b); };
  return b;
}
// Scelta multipla: chiama cb(giusta?) dopo il tocco
function choices(c, list, right, cb, render) {
  const box = $('<div class="opts"></div>');
  let answered = false;
  list.forEach(o => {
    const b = $('<button class="opt" type="button"></button>');
    if (render) render(b, o); else b.textContent = o;
    b.onclick = () => {
      if (answered) return;
      answered = true;
      const ok = o === right;
      [...box.children].forEach((x, k) => { x.disabled = true; if (list[k] === right) x.classList.add('ok'); });
      if (!ok) b.classList.add('ko');
      navigator.vibrate && navigator.vibrate(ok ? 15 : [20, 40, 20]);
      cb(ok, o);
    };
    box.appendChild(b);
  });
  c.appendChild(box);
  return box;
}
function feedback(cls, head, html) {
  return $(`<div class="fb ${cls}"><div class="h">${esc(head)}</div>${html || ''}</div>`);
}
function textInput(c, multiline) {
  const el = multiline
    ? $('<textarea class="field" rows="4" autocapitalize="sentences" spellcheck="false" lang="en"></textarea>')
    : $('<input class="field" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" lang="en">');
  c.appendChild(el);
  return el;
}
function micInto(input) {
  if (!SR) return null;
  const b = $(`<button class="btn soft" type="button" aria-label="Detta a voce">${ic('mic')}</button>`);
  b.onclick = () => {
    b.disabled = true;
    const started = listen({ onResult: alts => { input.value = alts[0]; input.dispatchEvent(new Event('input')); }, onEnd: () => { b.disabled = false; } });
    if (!started) b.disabled = false;
  };
  return b;
}
// «Dilla tu»: ascolta e confronta con la frase giusta
function sayItButton(target, out, label) {
  if (!SR) return null;
  const b = $(`<button class="btn soft" type="button">${ic('mic')} ${esc(label || 'Dilla tu')}</button>`);
  const reset = () => { b.disabled = false; b.innerHTML = `${ic('mic')} ${esc(label || 'Dilla tu')}`; };
  b.onclick = () => {
    b.disabled = true;
    b.innerHTML = `${ic('mic')} Ti ascolto…`;
    const t = typeof target === 'function' ? target() : target;
    const started = listen({
      onResult: alts => {
        const best = alts.map(a => Object.assign({ a }, diffWords(t, a))).sort((x, y) => y.score - x.score)[0];
        const ok = best.score >= 0.8 || alts.some(a => norm(a) === norm(t));
        out.innerHTML = '';
        out.appendChild(feedback(ok ? 'ok' : best.score >= 0.5 ? 'mid' : 'ko', ok ? 'Benissimo!' : 'Riprova',
          `<div class="expl">Ho capito: «${esc(best.a)}»</div>${ok ? '' : `<div class="sol">${best.html}</div>`}`));
      },
      onEnd: reset,
    });
    if (!started) reset();
  };
  return b;
}
function continueButton(c, label, fn) {
  const b = $(`<button class="btn primary block" type="button" data-enter>${label}</button>`);
  b.onclick = fn;
  c.appendChild(b);
  return b;
}

/* =====================================================================
   Tipi di domanda: ognuno disegna e chiama done({ok, quasi})
   ===================================================================== */
const TYPE_IT = { n: 'nome', v: 'verbo', agg: 'aggettivo', avv: 'avverbio', prep: 'preposizione', pron: 'pronome', det: 'determinante', num: 'numero', cong: 'congiunzione', inter: 'esclamazione', espr: 'espressione', phr: 'phrasal verb', nome: 'nome proprio' };
const wordSub = p => [TYPE_IT[p.t] || '', p.nota || ''].filter(Boolean).join(' · ');
function distractors(p, field) {
  const pool = Object.values(D.words).filter(w => w.id !== p.id && w[field].toLowerCase() !== p[field].toLowerCase());
  const near = pool.filter(w => w.t === p.t && Math.abs(w.g - (p.g || currentDay())) <= 14);
  const list = near.length >= 3 ? near : pool.filter(w => w.g <= (p.g || currentDay()) + 7);
  return uniq(sample(list.length >= 3 ? list : pool, 12).map(w => w[field])).slice(0, 3);
}
let autoTimer;
function auto(text) { clearTimeout(autoTimer); if (settings().autoplay) autoTimer = setTimeout(() => say(text), 250); }
function onEnter(input, button) {
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && button.isConnected) { e.preventDefault(); button.click(); } });
}
function typed(c, done, o) {
  kick(c, o.icon || 'pen', o.kick);
  const card = qcard(c, o.prompt, o.sub);
  if (o.wrong) card.querySelector('.q').classList.add('wrong');
  const inp = textInput(c, false);
  if (o.wrong) inp.value = o.wrong;
  const fbBox = $('<div></div>');
  const row = $('<div class="row" style="margin-top:10px"></div>');
  const hint = $(`<button class="btn" type="button" aria-label="Suggerimento">${ic('bulb')}</button>`);
  const check = $('<button class="btn primary grow" type="button" data-enter>Verifica</button>');
  row.append(hint);
  const mic = !o.wrong && micInto(inp);
  if (mic) row.append(mic);
  row.append(check);
  c.append(row, fbBox);
  let used = false;
  hint.onclick = () => {
    used = true;
    const words = o.answers[0].split(' ');
    const have = inp.value.trim() ? inp.value.trim().split(/\s+/) : [];
    let k = 0;
    while (k < words.length && have[k] && norm(have[k]) === norm(words[k])) k++;
    if (k >= words.length) return;
    const w = words[k];
    const cur = have[k] || '';
    let n = 0;
    while (n < cur.length && n < w.length && cur[n].toLowerCase() === w[n].toLowerCase()) n++;
    inp.value = words.slice(0, k).concat(w.slice(0, n + 1)).join(' ');
    inp.focus();
  };
  check.onclick = () => {
    const val = inp.value.trim();
    if (!val) return;
    const right = isCorrect(val, o.answers, { strict: o.strict, wrong: o.wrong });
    const typo = !right && o.answers.some(a => [true, 'passato'].some(e => { const x = norm(a, e); return x.length > 4 && lev(x, norm(val, e)) === 1; }));
    const ok = right && !used;
    row.remove();
    inp.readOnly = true;
    inp.classList.add(ok ? 'ok' : 'ko');
    const extra = `${o.ipa ? `<div class="ipa">/${esc(o.ipa)}/</div>` : ''}${o.it ? `<div class="expl muted">${esc(o.it)}</div>` : ''}${o.nota ? `<div class="expl">${mdInline(o.nota)}</div>` : ''}`;
    if (right) {
      fbBox.appendChild(feedback(ok ? 'ok' : 'mid', ok ? 'Giusto!' : 'Giusto, ma con l’aiuto', `<div class="sol">${esc(o.answers[0])}</div>${extra}`));
    } else {
      fbBox.appendChild(feedback(typo ? 'mid' : 'ko', typo ? 'Quasi: controlla come si scrive' : 'La risposta è',
        `<div class="sol">${diffWords(o.answers[0], val).html}</div>${extra}`));
    }
    fbBox.appendChild(playButtons(o.answers[0], { small: true }));
    say(o.answers[0]);
    navigator.vibrate && navigator.vibrate(ok ? 15 : [20, 40, 20]);
    done({ ok, quasi: typo });
  };
  onEnter(inp, check);
  if (!o.wrong) setTimeout(() => inp.focus({ preventScroll: true }), 80);
}
function reorder(c, done, o) {
  const words = o.en.split(/\s+/).map(w => w.replace(/^[«"“(]+|[.,!?;:»"”)…]+$/g, '')).filter(Boolean);
  if (words.length < 2) return false;
  kick(c, 'list', 'Metti le parole in ordine');
  const card = qcard(c, o.it);
  const listenBtn = $(`<button class="btn sm soft" type="button" style="margin-top:10px">${ic('vol')} Aiutino</button>`);
  listenBtn.onclick = () => say(o.en);
  card.appendChild(listenBtn);
  let order = words.map((w, k) => ({ w, k }));
  for (let i = 0; i < 8; i++) { order = shuffle(order); if (order.some((x, j) => x.w !== words[j])) break; }
  const line = $('<div class="line"><span class="ph">Tocca le parole qui sotto</span></div>');
  const bank = $('<div class="bank"></div>');
  const check = $('<button class="btn primary block" type="button" data-enter disabled>Verifica</button>');
  const chosen = [];
  let answered = false;
  const buttons = order.map(x => {
    const b = $('<button class="chip" type="button"></button>');
    b.textContent = x.w;
    b.onclick = () => { if (answered || b.classList.contains('used')) return; b.classList.add('used'); chosen.push({ x, b }); paint(); };
    bank.appendChild(b);
    return b;
  });
  function paint() {
    line.innerHTML = chosen.length ? '' : '<span class="ph">Tocca le parole qui sotto</span>';
    chosen.forEach((ch, i) => {
      const b = $('<button class="chip" type="button"></button>');
      b.textContent = ch.x.w;
      b.onclick = () => { if (answered) return; chosen.splice(i, 1); ch.b.classList.remove('used'); paint(); };
      line.appendChild(b);
    });
    check.disabled = chosen.length !== buttons.length;
  }
  c.append(line, bank, check);
  check.onclick = () => {
    answered = true;
    const got = chosen.map(ch => ch.x.w).join(' ');
    const ok = norm(got, false) === norm(words.join(' '), false);
    check.remove();
    bank.remove();
    c.appendChild(feedback(ok ? 'ok' : 'ko', ok ? 'Giusto!' : 'La frase è', `<div class="sol">${esc(o.en)}</div>${o.nota ? `<div class="expl">${mdInline(o.nota)}</div>` : ''}`));
    say(o.en);
    done({ ok });
  };
}
function dictation(c, done, o) {
  kick(c, 'ear', 'Dettato: scrivi quello che senti');
  const card = $('<div class="qcard"></div>');
  card.appendChild(playButtons(o.en));
  c.appendChild(card);
  const inp = textInput(c, false);
  const check = $('<button class="btn primary block" type="button" data-enter>Verifica</button>');
  c.appendChild(check);
  check.onclick = () => {
    const val = inp.value.trim();
    if (!val) return;
    const ok = isCorrect(val, [o.en]);
    const d = diffWords(o.en, val);
    check.remove();
    inp.readOnly = true;
    inp.classList.add(ok ? 'ok' : 'ko');
    c.appendChild(feedback(ok ? 'ok' : d.score >= 0.75 ? 'mid' : 'ko', ok ? 'Perfetto!' : 'Hai sentito',
      `<div class="sol">${ok ? esc(o.en) : d.html}</div>${o.it ? `<div class="expl muted">${esc(o.it)}</div>` : ''}`));
    done({ ok, quasi: !ok && d.score >= 0.75 });
  };
  onEnter(inp, check);
  auto(o.en);
}
function translate(c, done, t) {
  kick(c, 'swap', 'Traduci in inglese');
  qcard(c, t.it, t.nota);
  const inp = textInput(c, false);
  const row = $('<div class="row" style="margin-top:10px"></div>');
  const check = $('<button class="btn primary grow" type="button" data-enter>Controlla</button>');
  const mic = micInto(inp);
  if (mic) row.append(mic);
  row.append(check);
  c.appendChild(row);
  const out = $('<div></div>');
  c.appendChild(out);
  const models = t.en.map(e => `<div class="sol">${esc(e)}</div>`).join('');
  check.onclick = () => {
    const val = inp.value.trim();
    row.remove();
    inp.readOnly = true;
    if (val && isCorrect(val, t.en)) {
      inp.classList.add('ok');
      out.appendChild(feedback('ok', 'Giusto!', models));
      out.appendChild(playButtons(t.en[0], { small: true }));
      say(t.en[0]);
      return done({ ok: true });
    }
    out.appendChild(feedback('mid', val ? 'Confronta con la soluzione' : 'La soluzione è',
      `${val ? `<div class="expl">La tua: ${diffWords(t.en[0], val).html}</div>` : ''}${models}<div class="expl">Se la tua frase vuol dire la stessa cosa ed è corretta, segnala «Era giusta».</div>`));
    out.appendChild(playButtons(t.en[0], { small: true }));
    say(t.en[0]);
    const judge = $('<div class="row" style="margin-top:10px"><button class="btn bad grow" type="button">Sbagliata</button><button class="btn warn grow" type="button">Quasi</button><button class="btn good grow" type="button">Era giusta</button></div>');
    const [bad, mid, good] = judge.children;
    const end = r => { judge.remove(); done(r); };
    bad.onclick = () => end({ ok: false });
    mid.onclick = () => end({ ok: false, quasi: true });
    good.onclick = () => end({ ok: true });
    if (val) out.appendChild(judge); else end({ ok: false });
  };
  onEnter(inp, check);
}
function listenQuestion(c, done, e) {
  kick(c, 'ear', 'Ascolta e rispondi');
  const card = $('<div class="qcard"></div>');
  card.appendChild(playButtons(e.en));
  const q = $('<div class="sub" style="font-size:17px;color:var(--ink)"></div>');
  q.textContent = e.q || 'Che cosa hai sentito?';
  card.appendChild(q);
  c.appendChild(card);
  choices(c, shuffle([e.ok, ...e.opts]), e.ok, ok => {
    const t = $('<div class="sub" style="margin-top:8px"></div>');
    t.appendChild(tapText(e.en));
    card.appendChild(t);
    if (e.it) { const s = $('<div class="sub"></div>'); s.textContent = e.it; card.appendChild(s); }
    done({ ok });
  });
  auto(e.en);
}
function multiple(c, done, e) {
  const full = e.q.includes('___') ? e.q.replace('___', e.ok) : null;
  kick(c, 'target', full ? 'Completa' : 'Scegli la risposta');
  const card = qcard(c, e.q.replace('___', '____'), e.it && !full ? e.it : '');
  choices(c, shuffle([e.ok, ...e.opts]), e.ok, ok => {
    if (full) card.querySelector('.q').textContent = full;
    if (e.it && full) { const s = $('<div class="sub"></div>'); s.textContent = e.it; card.appendChild(s); }
    if (e.nota) c.appendChild(feedback(ok ? 'ok' : 'ko', ok ? 'Giusto!' : 'Attenzione', `<div class="expl">${mdInline(e.nota)}</div>`));
    if (e.it) say((full || e.q).replace(/\([^)]*\)/g, ' '));   // tra parentesi c'è l'aiuto in italiano
    done({ ok });
  });
}
function soundPair(c, done, e) {
  const target = pick(e.opts);
  kick(c, 'ear', 'Quale senti?');
  const card = $('<div class="qcard"></div>');
  card.appendChild(playButtons(target));
  c.appendChild(card);
  choices(c, e.opts, target, ok => {
    const info = e.opts.map(w => { const r = lookup(w); return `<div><b>${esc(w)}</b> ${r?.[1] ? `<span class="ipa">/${esc(r[1])}/</span>` : ''} ${r ? `<span class="muted">${esc(r[0])}</span>` : ''}</div>`; }).join('');
    c.appendChild(feedback(ok ? 'ok' : 'ko', ok ? 'Giusto!' : `Era «${target}»`, info));
    done({ ok });
  });
  auto(target);
}

// Un elemento di una sessione: {k: tipo, id}
const RENDER = {
  wi(c, done, it) {
    const p = wordById(it.id);
    if (!p) return false;
    kick(c, 'cards', 'Che cosa vuol dire?');
    const card = qcard(c, p.en, p.ipa ? `/${p.ipa}/` : '');
    card.appendChild(playButtons(p.en, { small: true }));
    choices(c, shuffle([p.it, ...distractors(p, 'it')]), p.it, ok => done({ ok }));
    auto(p.en);
  },
  we(c, done, it) {
    const p = wordById(it.id);
    if (!p) return false;
    kick(c, 'swap', 'Come si dice in inglese?');
    const card = qcard(c, p.it, wordSub(p));
    choices(c, shuffle([p.en, ...distractors(p, 'en')]), p.en, ok => {
      if (p.ipa) { const s = $('<div class="ipa" style="margin-top:8px"></div>'); s.textContent = `/${p.ipa}/`; card.appendChild(s); }
      say(p.en);
      done({ ok });
    });
  },
  wl(c, done, it) {
    const p = wordById(it.id);
    if (!p) return false;
    kick(c, 'ear', 'Che cosa senti?');
    const card = $('<div class="qcard"></div>');
    card.appendChild(playButtons(p.en));
    c.appendChild(card);
    choices(c, shuffle([p.it, ...distractors(p, 'it')]), p.it, ok => {
      const q = $('<div class="q" style="margin-top:8px"></div>');
      q.textContent = p.en;
      card.appendChild(q);
      if (p.ipa) { const s = $('<div class="ipa"></div>'); s.textContent = `/${p.ipa}/`; card.appendChild(s); }
      done({ ok });
    });
    auto(p.en);
  },
  ww(c, done, it) {
    const p = wordById(it.id);
    if (!p) return false;
    typed(c, done, { kick: 'Scrivi in inglese', prompt: p.it, sub: wordSub(p), answers: [p.en], ipa: p.ipa });
  },
  ex(c, done, it) {
    const e = D.ex[it.id] || D.quiz[it.id];
    if (!e) return false;
    if (e.t === 's') return multiple(c, done, e);
    if (e.t === 'w') return typed(c, done, { kick: 'Completa o scrivi', prompt: e.q, sub: e.it, answers: e.ok, nota: e.nota, strict: e.strict });
    if (e.t === 'e') return typed(c, done, { icon: 'warn', kick: 'Trova e correggi l’errore', prompt: e.q, wrong: e.q, sub: e.it, answers: e.ok, nota: e.nota, strict: e.strict });
    if (e.t === 'c') return reorder(c, done, e);
    if (e.t === 'd') return dictation(c, done, e);
    if (e.t === 'a') return listenQuestion(c, done, e);
    if (e.t === 'p') return soundPair(c, done, e);
    return false;
  },
  fl(c, done, it) {
    const f = D.sents[it.id];
    if (!f) return false;
    const others = uniq(sample(Object.values(D.sents).filter(x => x.id !== f.id && x.it !== f.it && Math.abs(x.g - f.g) <= 10), 6).map(x => x.it)).slice(0, 3);
    if (others.length < 2) return reorder(c, done, f);
    kick(c, 'ear', 'Che cosa vuol dire?');
    const card = $('<div class="qcard"></div>');
    card.appendChild(playButtons(f.en));
    c.appendChild(card);
    choices(c, shuffle([f.it, ...others]), f.it, ok => {
      const t = $('<div class="sub" style="font-size:18px;color:var(--ink);margin-top:8px"></div>');
      t.appendChild(tapText(f.en));
      card.appendChild(t);
      done({ ok });
    });
    auto(f.en);
  },
  fo(c, done, it) { const f = D.sents[it.id]; return f ? reorder(c, done, f) : false; },
  fd(c, done, it) { const f = D.sents[it.id]; return f ? dictation(c, done, f) : false; },
  tr(c, done, it) { const t = D.trans[it.id]; return t ? translate(c, done, t) : false; },
};

// Sessione di domande, una alla volta; le sbagliate tornano in fondo.
// Si riprende da dove si era se l'app si ricarica nello stesso giorno.
function Session({ title, key, items, retry = true, graded = true, onFinish }) {
  const c = screen(title);
  let st = key ? load(K.sess, {})[key] : null;
  if (!st || st.date !== today() || st.i >= st.q.length) st = { date: today(), q: items, i: 0, ok: 0, tot: 0 };
  st.q = st.q.filter(x => exists(x.id));
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  const persist = () => { if (!key) return; const all = load(K.sess, {}); all[key] = st; for (const k of Object.keys(all)) if (all[k].date !== today()) delete all[k]; save(K.sess, all); };
  const clear = () => { if (!key) return; const all = load(K.sess, {}); delete all[key]; save(K.sess, all); };
  function next() {
    stopSpeech();
    if (st.i >= st.q.length) { clear(); return onFinish({ ok: st.ok, tot: st.tot }); }
    bar(st.i, st.q.length);
    const it = st.q[st.i];
    wrap.innerHTML = '';
    wrap.className = '';
    void wrap.offsetWidth;
    wrap.className = 'fade-in';
    let answered = false;
    const done = res => {
      if (answered) return;
      answered = true;
      if (!it.r) { st.tot++; if (res.ok) st.ok++; if (graded) grade(it.id, res.ok, res.quasi); }
      if (!res.ok && retry && !it.r) st.q.push(Object.assign({}, it, { r: 1 }));
      st.i++;
      persist();
      const b = continueButton(wrap, `Continua ${ic('next')}`, () => { next(); window.scrollTo(0, 0); });
      setTimeout(() => b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80);
    };
    if ((RENDER[it.k] || RENDER.ex)(wrap, done, it) === false) { st.i++; next(); }
  }
  next();
}

/* =====================================================================
   Passi del giorno
   ===================================================================== */
function runStep(g, s) {
  const map = {
    ripasso: ReviewStep, lezione: LessonStep, parole: WordsStep, dialogo: DialogueStep, frasi: SentencesStep,
    esercizi: ExercisesStep, traduci: TranslateStep, parla: SpeakStep, scrivi: WriteStep, extra: ExtraStep,
    riepilogo: RecapStep, lettura: ReadingStep,
  };
  if (s === 'test' || s === 'modulo' || s === 'esame') return TestStep(g, s);
  return (map[s] || (() => DayScreen(g)))(g);
}
// Bandierine, rosa Tudor, una lode inglese e i coriandoli
const LODI = [['Brilliant!', 'Fantastico!'], ['Well done!', 'Ben fatto!'], ['Lovely job!', 'Ottimo lavoro!'], ['Spot on!', 'Perfetto!'], ['Cracking!', 'Grandioso!'], ['Good for you!', 'Bravo!']];
function festa(box, { coriandoli = true, lode = true } = {}) {
  box.insertAdjacentHTML('afterbegin', DIS.festone() + DIS.rosa('sfondo-rosa'));
  if (lode) {
    const [en, it] = pick(LODI);
    const b = $(`<button type="button" class="lode" lang="en">${en} ${ic('vol')}</button>`);
    b.onclick = () => { say(en); toast(`${en} · ${it}`); };
    box.appendChild(b);
  }
  if (coriandoli) lancia();
}
function lancia(n = 70) {
  const col = ['#c8102e', '#ffffff', '#1f3a8a', '#f2b632', '#1f8a4c'];
  const box = $('<div class="coriandoli" aria-hidden="true"></div>');
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;background:${col[i % col.length]};--d:${(1.6 + Math.random() * 1.6).toFixed(2)}s;--x:${Math.round(Math.random() * 120 - 60)}px;--r:${Math.round(Math.random() * 900 - 450)}deg;animation-delay:${(Math.random() * 0.4).toFixed(2)}s`;
    if (i % col.length === 1) p.style.boxShadow = '0 0 0 1px rgba(0,0,0,.12)';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4200);
  onLeave(() => box.remove());
}
/** nel medaglione di fine: un disegno di disegni.js, oppure un'icona */
const emblema = n => DIS.motivo(n) || ic(n);
function finishStep(g, step, msg) {
  markStep(g, step);
  swap(() => DoneScreen(g, step, msg));
}
function DoneScreen(g, step, msg = {}) {
  const c = screen(`Giorno ${g}`);
  const d = dayInfo(g);
  const complete = d && coreSteps(d).every(s => doneSteps(g).has(s));
  const box = $('<div class="card done-box"><div class="big"></div><h2></h2><p class="muted"></p></div>');
  box.querySelector('.big').innerHTML = emblema(msg.icon || 'check');
  box.querySelector('h2').textContent = msg.title || `${STEP[step][1]}: fatto!`;
  box.querySelector('p').textContent = msg.text || '';
  festa(box, { coriandoli: msg.icon !== 'tazze' });
  c.appendChild(box);
  const next = nextStep(g, step);
  if (next) continueButton(c, `Avanti: ${esc(STEP[next][1])} ${ic('next')}`, () => swap(() => runStep(g, next)));
  if (complete) {
    c.appendChild($(`<div class="card center"><b>Giorno ${g} completato</b><div class="muted small">${next ? 'Restano i passi facoltativi: fanno la differenza per parlare e scrivere.' : 'Ottimo lavoro. A domani!'}</div></div>`));
    if (!next && g < 365) continueButton(c, `Vai al giorno ${g + 1} ${ic('next')}`, () => swap(() => DayScreen(g + 1)));
  }
  const back = $('<button class="btn block" type="button">Torna al giorno</button>');
  back.onclick = () => history.back();
  c.appendChild(back);
}

function ReviewStep(g) {
  const due = dueList();
  if (!due.length) return finishStep(g, 'ripasso', { icon: 'tazze', title: 'Niente da ripassare', text: 'Sei in pari: le cose che sai torneranno al momento giusto.' });
  Session({
    title: 'Ripasso', key: 'rip', items: due.slice(0, settings().reviewSize).map(x => reviewItem(x.id, x.box)),
    onFinish: r => finishStep(g, 'ripasso', { title: 'Ripasso finito', text: `${r.ok} giuste su ${r.tot}.` }),
  });
}

function LessonStep(g) {
  const d = dayInfo(g);
  if (!d?.lezione) return finishStep(g, 'lezione');
  lessonPages(`Giorno ${g} · Lezione`, d, () => finishStep(g, 'lezione'), 'Ho capito');
}
// Le parti della lezione sono separate da ---: quelle molto brevi stanno insieme nella stessa schermata
function pagineLezione(testo) {
  const out = [];
  for (const p of testo.split(/\n\s*-{3,}\s*\n/).map(s => s.trim()).filter(Boolean)) {
    const prec = out[out.length - 1];
    if (prec && prec.length + p.length < 420) out[out.length - 1] = `${prec}\n\n${p}`;
    else out.push(p);
  }
  return out;
}
function lessonPages(title, d, onDone, lastLabel) {
  const c = screen(title);
  const pages = pagineLezione(d.lezione);
  let k = 0;
  const dots = $('<div class="dots-nav"></div>');
  const card = $('<div class="card lesson"></div>');
  const nav = $('<div class="row"></div>');
  const prev = $(`<button class="btn" type="button" aria-label="Pagina precedente">${ic('back')}</button>`);
  const next = $('<button class="btn primary grow" type="button" data-enter></button>');
  nav.append(prev, next);
  c.append(dots, card, nav);
  wireEn(card);
  const show = () => {
    card.innerHTML = (k === 0 && d.obiettivo ? `<div class="obj">${ic('target')}<div>${mdInline(d.obiettivo)}</div></div>` : '') + md(pages[k]);
    dots.innerHTML = pages.length > 1 ? pages.map((_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('') : '';
    prev.style.visibility = k ? 'visible' : 'hidden';
    next.innerHTML = k < pages.length - 1 ? `Avanti ${ic('next')}` : `${ic('check')} ${lastLabel}`;
    closePop();
    window.scrollTo(0, 0);
  };
  prev.onclick = () => { if (k > 0) { k--; show(); } };
  next.onclick = () => { if (k < pages.length - 1) { k++; show(); } else onDone(); };
  swipe(card, dir => { if (dir < 0 && k < pages.length - 1) { k++; show(); } else if (dir > 0 && k > 0) { k--; show(); } });
  show();
}

function WordsStep(g) {
  const d = dayInfo(g), P = d.parole || [];
  if (!P.length) return finishStep(g, 'parole');
  const c = screen(`Giorno ${g} · Parole nuove`);
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let i = 0;
  const quiz = () => swap(() => Session({
    title: `Giorno ${g} · Te le ricordi?`, key: `pn${g}`, items: shuffle(P).map(p => ({ k: 'wi', id: p.id })),
    onFinish: r => finishStep(g, 'parole', { title: r.ok === r.tot ? 'Tutte giuste!' : 'Parole imparate!', text: `${r.ok} giuste su ${r.tot}. Torneranno nel ripasso: prima spesso, poi sempre più di rado.` }),
  }));
  function show() {
    if (i >= P.length) return quiz();
    stopSpeech();
    closePop();
    bar(i, P.length);
    const p = P[i];
    wrap.innerHTML = '';
    const card = $('<div class="card wcard fade-in"><div class="big" lang="en"></div><div class="ipa"></div><div class="tools"></div><div class="it"></div><div class="note"></div></div>');
    card.querySelector('.big').textContent = p.en;
    card.querySelector('.ipa').textContent = p.ipa ? `/${p.ipa}/` : '';
    card.querySelector('.it').textContent = p.it;
    card.querySelector('.note').textContent = wordSub(p);
    card.querySelector('.tools').append(iconButton('vol', 'Ascolta', () => say(p.en)), iconButton('slow', 'Lentamente', () => say(p.en, { rate: SLOW }), 'plain'));
    if (p.ex) {
      const ex = $('<div class="ex"><div class="grow"><div class="e"></div><div class="t"></div></div></div>');
      ex.querySelector('.e').appendChild(tapText(p.ex));
      ex.querySelector('.t').textContent = p.exit || '';
      ex.appendChild(iconButton('vol', 'Ascolta l’esempio', () => say(p.ex), 'sm'));
      card.appendChild(ex);
    }
    wrap.appendChild(card);
    const out = $('<div></div>');
    const mic = sayItButton(p.en, out);
    if (mic) { mic.classList.add('block'); wrap.append(mic, out); }
    const nav = $('<div class="row" style="margin-top:12px"></div>');
    const prev = $(`<button class="btn" type="button" aria-label="Parola precedente">${ic('back')}</button>`);
    const next = $('<button class="btn primary grow" type="button" data-enter></button>');
    next.innerHTML = i < P.length - 1 ? `Avanti ${ic('next')}` : `${ic('check')} Ora vediamo se le ricordi`;
    prev.style.visibility = i ? 'visible' : 'hidden';
    prev.onclick = () => { i--; show(); };
    next.onclick = () => { i++; show(); };
    nav.append(prev, next);
    wrap.appendChild(nav);
    auto(p.en);
  }
  show();
}

// Riproduce in sequenza le battute; restituisce la funzione per fermare
function playLines(lines, voiceOf, { rate, onLine, onDone } = {}) {
  let k = 0, stopped = false;
  const stop = () => { if (stopped) return; stopped = true; onDone && onDone(); };
  const step = () => {
    if (stopped) return;
    if (k >= lines.length) return stop();
    onLine && onLine(k);
    say(lines[k].en, { voice: voiceOf(lines[k]), rate, oninterrupt: stop, onend: () => { if (!stopped) { k++; setTimeout(step, 420); } } });
  };
  step();
  return () => { if (!stopped) { stopped = true; stopSpeech(); onDone && onDone(); } };
}
function playAllControls(lines, voiceOf, onLine) {
  const row = $('<div class="row wrap"></div>');
  const play = $('<button class="btn primary listen-all" type="button"></button>');
  const slow = $(`<button class="btn" type="button">${ic('slow')} Lento</button>`);
  let stopFn = null;
  const idle = () => { stopFn = null; play.innerHTML = `${ic('play')} Ascolta tutto`; onLine && onLine(-1); };
  const start = rate => {
    if (stopFn) { stopFn(); return; }
    play.innerHTML = `${ic('stop')} Ferma`;
    stopFn = playLines(lines, voiceOf, { rate, onLine, onDone: idle });
  };
  play.onclick = () => start();
  slow.onclick = () => { if (stopFn) stopFn(); start(SLOW); };
  onLeave(() => stopFn && stopFn());
  idle();
  row.append(play, slow);
  return row;
}
// Testo con traduzione nascondibile (dialoghi e letture)
function textBlock(c, lines, { speakers, showIt = false } = {}) {
  const voiceOf = r => speakers && speakers.indexOf(r.s) % 2 ? 'B' : 'A';
  const list = $(`<div class="lines${showIt ? ' show-it' : ''}"></div>`);
  const nodes = lines.map(r => {
    const node = $('<div class="ln"><div class="body"><div class="who"></div><div class="e"></div><div class="t"></div></div></div>');
    if (speakers && speakers.indexOf(r.s) % 2) node.classList.add('b');
    node.querySelector('.who').textContent = r.s || '';
    if (!r.s) node.querySelector('.who').remove();
    node.querySelector('.e').appendChild(tapText(r.en));
    node.querySelector('.t').textContent = r.it;
    if (r.nota) { const n = $('<div class="nt"></div>'); n.innerHTML = `${ic('bulb')} ${esc(r.nota)}`; node.querySelector('.body').appendChild(n); }
    node.appendChild(iconButton('vol', 'Ascolta la frase', () => say(r.en, { voice: voiceOf(r) }), 'sm'));
    node.querySelector('.body').addEventListener('dblclick', () => node.querySelector('.t').style.display = 'block');
    list.appendChild(node);
    return node;
  });
  const mark = k => nodes.forEach((n, i) => { n.classList.toggle('on', i === k); if (i === k) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  const controls = playAllControls(lines, voiceOf, mark);
  const tr = $('<button class="btn" type="button"></button>');
  const paint = () => { tr.innerHTML = `${ic('eye')} ${list.classList.contains('show-it') ? 'Nascondi traduzione' : 'Traduzione'}`; };
  tr.onclick = () => { list.classList.toggle('show-it'); paint(); };
  paint();
  controls.appendChild(tr);
  c.append(controls, $('<div style="height:10px"></div>'), list);
  return voiceOf;
}
function questionsBlock(c, questions, title) {
  if (!questions?.length) return;
  c.appendChild($(`<div class="sec-h">${esc(title || 'Hai capito?')}</div>`));
  questions.forEach(q => {
    const box = $('<div class="card"><b></b><div style="height:8px"></div></div>');
    box.querySelector('b').textContent = q.q;
    choices(box, shuffle([q.ok, ...q.opts]), q.ok, ok => { grade(q.id, ok); });
    c.appendChild(box);
  });
}
function DialogueStep(g) {
  const d = dayInfo(g), dl = d.dialogo;
  if (!dl) return finishStep(g, 'dialogo');
  const speakers = uniq(dl.righe.map(r => r.s));
  const voiceOf = r => speakers.indexOf(r.s) % 2 ? 'B' : 'A';
  const c = screen(`Giorno ${g} · Dialogo`);
  const head = $(`<div class="card listen-hero"><div class="pill level">${ic('ear')} Solo ascolto</div><h2 style="margin:10px 0 4px"></h2><p class="muted" style="margin:0 0 14px">Ascolta senza leggere, anche due o tre volte. Poi rispondi.</p></div>`);
  head.querySelector('h2').textContent = dl.it || dl.titolo;
  head.appendChild(playAllControls(dl.righe, voiceOf));
  c.appendChild(head);
  questionsBlock(c, d.domande);
  continueButton(c, `Leggi il dialogo ${ic('next')}`, () => swap(() => {
    const c2 = screen(`Giorno ${g} · Dialogo`);
    c2.appendChild($(`<div class="card flat"><h3 lang="en">${esc(dl.titolo)}</h3><div class="muted small">${esc(dl.it)} · tocca una parola per la traduzione</div></div>`));
    textBlock(c2, dl.righe, { speakers });
    continueButton(c2, `${ic('check')} Fatto`, () => finishStep(g, 'dialogo'));
  }));
}

function SentencesStep(g) {
  const d = dayInfo(g);
  const c = screen(`Giorno ${g} · Frasi`);
  c.appendChild($('<p class="muted" style="margin:0 4px 12px">Ascolta ogni frase e <b>ripetila ad alta voce</b>, imitando il ritmo. Col microfono controlli se si capisce.</p>'));
  const list = $('<div class="lines show-it"></div>');
  (d.frasi || []).forEach(f => {
    const node = $('<div class="ln"><div class="body"><div class="e"></div><div class="t"></div><div class="out"></div></div></div>');
    node.querySelector('.e').appendChild(tapText(f.en));
    node.querySelector('.t').textContent = f.it;
    if (f.nota) { const n = $('<div class="nt"></div>'); n.innerHTML = `${ic('bulb')} ${esc(f.nota)}`; node.querySelector('.body').appendChild(n); }
    const tools = $('<div style="display:flex;flex-direction:column;gap:6px"></div>');
    tools.appendChild(iconButton('vol', 'Ascolta', () => say(f.en), 'sm'));
    tools.appendChild(iconButton('slow', 'Lentamente', () => say(f.en, { rate: SLOW }), 'sm plain'));
    if (SR) tools.appendChild(iconButton('mic', 'Ripeti', b => {
      const out = node.querySelector('.out');
      out.innerHTML = '<div class="muted small">Ti ascolto…</div>';
      const started = listen({
        onResult: alts => {
          const best = alts.map(a => Object.assign({ a }, diffWords(f.en, a))).sort((x, y) => y.score - x.score)[0];
          out.innerHTML = '';
          out.appendChild(best.score >= 0.8 ? feedback('ok', 'Benissimo!') : feedback('mid', 'Riprova', `<div class="expl">Ho capito: «${esc(best.a)}»</div><div>${best.html}</div>`));
        },
        onEnd: got => { if (!got) out.innerHTML = ''; },
      });
      if (!started) out.innerHTML = '';
    }, 'sm plain'));
    node.appendChild(tools);
    list.appendChild(node);
  });
  c.appendChild(list);
  const hide = $(`<button class="btn block" type="button">${ic('eye')} Nascondi le traduzioni</button>`);
  hide.onclick = () => { list.classList.toggle('show-it'); hide.innerHTML = `${ic('eye')} ${list.classList.contains('show-it') ? 'Nascondi' : 'Mostra'} le traduzioni`; };
  c.appendChild(hide);
  continueButton(c, `${ic('check')} Fatto`, () => finishStep(g, 'frasi'));
}

const writable = p => !/[?…]/.test(p.en) && p.en.split(' ').length <= 3;
function dayExercises(d) {
  const P = d.parole || [], E = d.esercizi || [];
  const warm = shuffle([
    ...sample(P, Math.ceil(P.length / 3)).map(p => ({ k: 'wi', id: p.id })),
    ...sample(P, 3).map(p => ({ k: 'we', id: p.id })),
    ...sample(P, 3).map(p => ({ k: 'wl', id: p.id })),
  ]);
  const write = sample(P.filter(writable), 3).map(p => ({ k: 'ww', id: p.id }));
  return [...warm, ...E.map(e => ({ k: 'ex', id: e.id })), ...write];
}
function ExercisesStep(g) {
  const d = dayInfo(g);
  Session({
    title: `Giorno ${g} · Esercizi`, key: `es${g}`, items: dayExercises(d),
    onFinish: r => finishStep(g, 'esercizi', { icon: r.ok / Math.max(1, r.tot) >= 0.8 ? 'corona' : 'freccette', title: 'Esercizi finiti', text: `${r.ok} giuste su ${r.tot} al primo colpo.` }),
  });
}
function TranslateStep(g) {
  const d = dayInfo(g);
  Session({
    title: `Giorno ${g} · Traduci`, key: `tr${g}`, items: (d.traduci || []).map(t => ({ k: 'tr', id: t.id })),
    onFinish: r => finishStep(g, 'traduci', { text: `${r.ok} giuste su ${r.tot}.` }),
  });
}

function aiPrompt(text) {
  navigator.clipboard?.writeText(text).then(
    () => toast('Copiato! Incollalo in un assistente AI (Claude, ChatGPT, Gemini…)'),
    () => toast('Non riesco a copiare: seleziona il testo a mano.'),
  ) ?? toast('Copia non disponibile su questo dispositivo.');
}
function SpeakStep(g) {
  const d = dayInfo(g);
  const c = screen(`Giorno ${g} · Parla`);
  c.appendChild($('<p class="muted" style="margin:0 4px 12px">Rispondi <b>ad alta voce</b>, prima senza guardare il modello. Non serve essere perfetti: serve parlare.</p>'));
  (d.parla || []).forEach(x => {
    const card = $('<div class="card"><b></b><div class="out"></div><div class="row wrap" style="margin-top:10px"></div></div>');
    card.querySelector('b').textContent = x.it;
    const row = card.querySelector('.row');
    const out = card.querySelector('.out');
    const mic = sayItButton(x.en, out, 'Parla');
    if (mic) row.appendChild(mic);
    const show = $(`<button class="btn" type="button">${ic('eye')} Modello</button>`);
    show.onclick = () => {
      show.disabled = true;
      const m = $('<div class="fb mid"><div class="sol"></div></div>');
      m.querySelector('.sol').appendChild(tapText(x.en));
      card.appendChild(m);
      card.appendChild(playButtons(x.en, { small: true }));
      say(x.en);
    };
    row.appendChild(show);
    c.appendChild(card);
  });
  if (d.dialogo) {
    const speakers = uniq(d.dialogo.righe.map(r => r.s));
    const card = $('<div class="card"><b>Recita il dialogo</b><p class="muted small" style="margin:4px 0 10px">Scegli una parte: l’altra la dice il telefono.</p><div class="row wrap"></div></div>');
    speakers.slice(0, 2).forEach(s => {
      const b = $('<button class="btn soft grow" type="button"></button>');
      b.textContent = `Sono ${s}`;
      b.onclick = () => go(() => RolePlay(g, s));
      card.querySelector('.row').appendChild(b);
    });
    c.appendChild(card);
  }
  const ai = $(`<button class="btn block" type="button">${ic('copy')} Copia il prompt per conversare con un’AI</button>`);
  ai.onclick = () => aiPrompt(`Sono italiano e studio inglese (livello ${levelOfDay(g)}). Facciamo una conversazione in inglese sul tema di oggi: «${d.titolo}». Usa frasi brevi e semplici, adatte al livello ${levelOfDay(g)}, fammi una sola domanda alla volta e, quando sbaglio, correggimi brevemente in italiano prima di continuare.`);
  c.appendChild(ai);
  continueButton(c, `${ic('check')} Fatto`, () => finishStep(g, 'parla'));
}
function RolePlay(g, role) {
  const dl = dayInfo(g).dialogo;
  const speakers = uniq(dl.righe.map(r => r.s));
  const c = screen(`Recita · ${role}`);
  const list = $('<div class="lines"></div>');
  const area = $('<div></div>');
  c.append(list, area);
  let k = 0, alive = true;
  onLeave(() => { alive = false; });
  function add(r, mine) {
    const node = $('<div class="ln"><div class="body"><div class="who"></div><div class="e"></div><div class="t" style="display:block"></div></div></div>');
    if (speakers.indexOf(r.s) % 2) node.classList.add('b');
    node.querySelector('.who').textContent = mine ? `${r.s} (tu)` : r.s;
    node.querySelector('.t').textContent = r.it;
    if (!mine) node.querySelector('.e').appendChild(tapText(r.en));
    list.appendChild(node);
    node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return node;
  }
  function turn() {
    if (!alive) return;
    area.innerHTML = '';
    if (k >= dl.righe.length) {
      const fine = $(`<div class="card done-box"><div class="big">${emblema('fumetti')}</div><h2>Scena finita!</h2></div>`);
      festa(fine);
      area.appendChild(fine);
      continueButton(area, `${ic('repeat')} Rifai la scena`, () => swap(() => RolePlay(g, role)));
      return;
    }
    const r = dl.righe[k], mine = r.s === role;
    const node = add(r, mine);
    if (!mine) {
      const now = k;
      say(r.en, { voice: speakers.indexOf(r.s) % 2 ? 'B' : 'A', onend: () => { if (k !== now) return; k++; setTimeout(turn, 300); } });
      const skip = continueButton(area, `Avanti ${ic('next')}`, () => { if (k !== now) return; stopSpeech(); k++; turn(); });
      skip.removeAttribute('data-enter');
      return;
    }
    const out = $('<div></div>');
    const mic = sayItButton(r.en, out, 'Di’ la tua battuta');
    if (mic) { mic.classList.add('block'); area.appendChild(mic); }
    area.appendChild(out);
    const show = $(`<button class="btn block" type="button">${ic('eye')} Mostra la battuta</button>`);
    show.onclick = () => { node.querySelector('.e').appendChild(tapText(r.en)); show.remove(); say(r.en); };
    area.appendChild(show);
    continueButton(area, `Avanti ${ic('next')}`, () => {
      if (!node.querySelector('.e').textContent) node.querySelector('.e').appendChild(tapText(r.en));
      k++;
      turn();
    });
  }
  turn();
}

function WriteStep(g) {
  const d = dayInfo(g), s = d.scrivi;
  if (!s) return finishStep(g, 'scrivi');
  const c = screen(`Giorno ${g} · Scrivi`);
  const card = $('<div class="card"><div class="pill level">Consegna</div><p style="margin:10px 0 0"></p></div>');
  card.querySelector('p').innerHTML = mdInline(s.consegna);
  wireEn(card);
  c.appendChild(card);
  const inp = textInput(c, true);
  inp.placeholder = 'Scrivi qui in inglese…';
  inp.value = load(K.writing, {})[g] || '';
  const count = $('<div class="muted small" style="margin:4px 4px 0"></div>');
  const paint = () => { const n = inp.value.trim().split(/\s+/).filter(Boolean).length; count.textContent = plur(n, 'parola', 'parole'); };
  inp.addEventListener('input', () => { const all = load(K.writing, {}); all[g] = inp.value; save(K.writing, all); paint(); });
  paint();
  c.appendChild(count);
  const show = $(`<button class="btn block" type="button">${ic('eye')} Confronta con un modello</button>`);
  c.appendChild(show);
  const after = $('<div></div>');
  c.appendChild(after);
  show.onclick = () => {
    show.remove();
    const m = $('<div class="card"><div class="pill good">Un esempio</div><div class="mod-text" style="margin-top:8px"></div></div>');
    s.modello.split('\n').forEach(line => { const p = $('<p style="margin:0 0 6px"></p>'); p.appendChild(tapText(line)); m.querySelector('.mod-text').appendChild(p); });
    m.appendChild(playButtons(s.modello, { small: true }));
    after.appendChild(m);
    if (s.controlla?.length) {
      const l = $('<div class="card check-list"><b>Controlla il tuo testo</b></div>');
      s.controlla.forEach(x => { const lab = $('<label><input type="checkbox"><span></span></label>'); lab.querySelector('span').innerHTML = mdInline(x); l.appendChild(lab); });
      wireEn(l);
      after.appendChild(l);
    }
  };
  const esito = $('<div></div>');
  const oliver = $(`<button class="btn soft block" type="button">${ic('spark')} Fallo correggere a Oliver</button>`);
  oliver.onclick = async () => {
    if (!inp.value.trim()) return toast('Prima scrivi il tuo testo.');
    if (!chiaveIA()) { esito.innerHTML = ''; esito.appendChild(schedaChiave(() => { esito.innerHTML = ''; oliver.onclick(); })); return; }
    oliver.disabled = true;
    esito.innerHTML = '<p class="muted center">Oliver sta leggendo…</p>';
    try {
      const r = await correggiConOliver(inp.value.trim(), s.consegna.replace(/`/g, ''), levelOfDay(g));
      const card = $(`<div class="card correzione">${DIS.oliver('mini')}<div class="testo"></div></div>`);
      card.querySelector('.testo').textContent = r;
      esito.innerHTML = '';
      esito.appendChild(card);
    } catch (e) { esito.innerHTML = ''; toast('Non ha funzionato: ' + erroreIA(e)); }
    finally { oliver.disabled = false; }
  };
  c.append(oliver, esito);
  const ai = $(`<button class="btn block" type="button">${ic('copy')} Copia per un’altra AI</button>`);
  ai.onclick = () => {
    if (!inp.value.trim()) return toast('Prima scrivi il tuo testo.');
    aiPrompt(`Sono italiano e studio inglese (livello ${levelOfDay(g)}). Correggi il mio testo: 1) riscrivilo corretto; 2) spiega ogni errore in italiano, in modo semplice; 3) dammi un consiglio per migliorare, senza usare parole o strutture troppo difficili per il livello ${levelOfDay(g)}.\n\nConsegna: ${s.consegna.replace(/`/g, '')}\n\nIl mio testo:\n${inp.value.trim()}`);
  };
  c.appendChild(ai);
  continueButton(c, `${ic('check')} Ho finito`, () => finishStep(g, 'scrivi'));
}

const EXTRA = {
  A1: [
    'Ascolta una puntata di **The Alphabet, numbers, greetings** di BBC Learning English e ripeti ad alta voce.',
    'Guarda 15 minuti di un cartone per bambini in inglese (per esempio **Peppa Pig**): frasi semplici e pronuncia chiara.',
    'Cambia la lingua del telefono in inglese (solo se sai come tornare indietro) e leggi le parole che riconosci.',
    'Metti un’etichetta in inglese su cinque oggetti di casa e dille ogni volta che li usi.',
    'Ascolta una canzone lenta in inglese con il testo davanti; cerchia mentalmente le parole che conosci.',
    'Su **News in Levels** leggi una notizia di **livello 1** e ascoltala due volte.',
    'Registra un vocale di 30 secondi in cui ti presenti; riascoltalo domani e rifallo meglio.',
  ],
  A2: [
    'Ascolta un episodio di **VOA Learning English** (notizie lette lentamente) e segna tre parole nuove.',
    'Guarda una puntata di una serie che conosci bene, con **sottotitoli in inglese** (solo 15 minuti).',
    'Su **News in Levels** leggi e ascolta una notizia di **livello 2**, poi raccontala ad alta voce.',
    'Scrivi un piccolo diario di cinque righe: che cosa hai fatto oggi.',
    'Leggi una pagina di un **graded reader** A2 (libri semplificati di Oxford, Cambridge o Penguin).',
    'Cerca su YouTube un video di ricette in inglese e segui i passaggi.',
    'Parla da solo per due minuti: descrivi la stanza in cui sei.',
  ],
  B1: [
    'Ascolta **6 Minute English** (BBC Learning English): prima senza testo, poi con la trascrizione.',
    'Guarda un episodio di una serie con sottotitoli in inglese; ripeti ad alta voce tre battute che ti piacciono.',
    'Leggi un articolo su **Simple English Wikipedia** di un argomento che ti interessa e riassumilo a voce in 1 minuto.',
    'Ascolta un podcast per studenti (per esempio **The English We Speak**) mentre cammini.',
    'Scrivi un messaggio di dieci righe a un amico immaginario su come è andata la settimana.',
    'Leggi un capitolo di un graded reader B1.',
    'Registra due minuti di parlato su un tema a scelta; riascoltati e correggi tre errori.',
  ],
  B2: [
    'Guarda un **TED Talk** con sottotitoli in inglese e scrivi l’idea principale in tre frasi.',
    'Leggi un articolo vero (**BBC News**, **The Guardian**, **The Conversation**) e segna le collocazioni utili.',
    'Ascolta un podcast per madrelingua (per esempio **The Rest is History** o **99% Invisible**) per 20 minuti.',
    'Guarda un film o un episodio **senza sottotitoli**; poi riguarda 5 minuti con i sottotitoli inglesi.',
    'Fai una conversazione di 15 minuti in inglese con un amico, un tutor o un’AI con la voce.',
    'Scrivi 150-200 parole su una questione discussa oggi e falle correggere.',
    'Leggi 10 pagine di un romanzo in inglese adatto (per esempio di Roald Dahl o un thriller moderno).',
  ],
};
const extraFor = d => d.extra || EXTRA[levelOfDay(d.g)][d.g % EXTRA[levelOfDay(d.g)].length];
function ExtraStep(g) {
  const d = dayInfo(g);
  const c = screen(`Giorno ${g} · Fuori dall’app`);
  const card = $('<div class="card lesson"><div class="pill gold">30 minuti di inglese vero</div><p style="margin:12px 0 0"></p></div>');
  card.querySelector('p').innerHTML = mdInline(extraFor(d));
  wireEn(card);
  c.appendChild(card);
  c.appendChild($('<p class="muted small" style="margin:0 6px">L’app ti dà la struttura; l’orecchio si allena con tanto inglese vero. Senza questa mezz’ora il B2 in un anno è molto difficile.</p>'));
  continueButton(c, `${ic('check')} Fatto`, () => finishStep(g, 'extra'));
}

const weekDays = w => Array.from({ length: 7 }, (_, i) => dayInfo(7 * w - 6 + i)).filter(Boolean);
function RecapStep(g) {
  const w = weekOfDay(g);
  const c = screen(`Settimana ${w} · Riepilogo`);
  c.appendChild($(`<div class="card flat center"><h2>${esc(weekName(w))}</h2><p class="muted small" style="margin:6px 0 0">I punti chiave dei sei giorni. Tocca un titolo per rivedere la lezione.</p></div>`));
  weekDays(w).filter(d => d.tipo === 'lezione').forEach(d => {
    const card = $(`<div class="card lesson"><button type="button" class="row" style="width:100%;text-align:left"><span class="pill level">${d.g}</span><b class="grow"></b>${ic('next')}</button><ul style="margin:8px 0 0"></ul></div>`);
    card.querySelector('b').textContent = d.titolo;
    card.querySelector('button').onclick = () => go(() => lessonPages(`Giorno ${d.g} · Lezione`, d, () => history.back(), 'Chiudi'));
    card.querySelector('ul').innerHTML = (d.breve || []).map(b => `<li>${mdInline(b)}</li>`).join('');
    wireEn(card);
    c.appendChild(card);
  });
  const P = weekDays(w).flatMap(d => d.parole || []);
  if (P.length) {
    const det = $(`<details class="card"><summary>${ic('cards')} Le parole della settimana <span class="pill">${P.length}</span></summary><div class="list" style="margin-top:10px"></div></details>`);
    P.forEach(p => det.querySelector('.list').appendChild(wordRow(p)));
    c.appendChild(det);
  }
  continueButton(c, `${ic('check')} Fatto`, () => finishStep(g, 'riepilogo'));
}
function ReadingStep(g) {
  const d = dayInfo(g), r = d.lettura;
  if (!r) return finishStep(g, 'lettura');
  const c = screen(`Giorno ${g} · Lettura`);
  c.appendChild($(`<div class="card flat"><h3 lang="en">${esc(r.titolo)}</h3><div class="muted small">${esc(r.it)} · leggi e ascolta, tocca le parole che non ricordi</div></div>`));
  textBlock(c, r.righe);
  questionsBlock(c, d.domande, 'Domande sul testo');
  continueButton(c, `${ic('check')} Fatto`, () => finishStep(g, 'lettura'));
}

function testItems(days, n) {
  const lessons = days.filter(Boolean);
  const P = lessons.flatMap(d => d.parole || []), E = lessons.flatMap(d => d.esercizi || []),
    F = lessons.flatMap(d => d.frasi || []), T = lessons.flatMap(d => d.traduci || []);
  const nE = Math.min(E.length, Math.round(n * 0.4)), nF = Math.min(F.length, Math.round(n * 0.15)), nT = Math.min(T.length, Math.round(n * 0.15));
  const nP = Math.min(P.length, n - nE - nF - nT);
  return shuffle([
    ...sample(P, nP).map(p => ({ k: pick(['wi', 'we', 'wl', writable(p) ? 'ww' : 'we']), id: p.id })),
    ...sample(E, nE).map(e => ({ k: 'ex', id: e.id })),
    ...sample(F, nF).map(f => ({ k: pick(['fo', 'fl', 'fd']), id: f.id })),
    ...sample(T, nT).map(t => ({ k: 'tr', id: t.id })),
  ]);
}
function TestStep(g, kind) {
  const w = weekOfDay(g), m = moduleOfDay(g);
  const spec = {
    test: { key: 'w' + w, title: `Test settimana ${w}`, n: 20, days: () => weekDays(w) },
    modulo: { key: 'm' + m, title: `Test modulo ${m}`, n: 36, days: () => Array.from({ length: 28 }, (_, i) => dayInfo(28 * m - 27 + i)) },
    esame: { key: 'esame', title: 'Esame finale', n: 60, days: () => Object.values(D.days) },
  }[kind];
  Session({
    title: spec.title, key: 'test' + spec.key, items: testItems(spec.days(), spec.n), retry: false,
    onFinish: r => {
      const pct = Math.round(100 * r.ok / Math.max(1, r.tot));
      updCourse(c => { c.test[spec.key] = Math.max(c.test[spec.key] || 0, pct); });
      finishStep(g, kind, {
        icon: pct >= 85 ? 'corona' : pct >= 60 ? 'bigben' : 'abc',
        title: `${pct}% · ${pct >= 60 ? 'Superato!' : 'Quasi: ripassa e riprova'}`,
        text: `${r.ok} giuste su ${r.tot}.` + (kind === 'esame' && pct >= 60 ? ' Hai completato il corso: congratulazioni!' : ''),
      });
    },
  });
}

/* =====================================================================
   Giorno e corso
   ===================================================================== */
function DayScreen(g) {
  g = Math.max(1, Math.min(365, g));
  const d = dayInfo(g);
  const prev = barButton(ic('back'), 'Giorno precedente', () => swap(() => DayScreen(g - 1)));
  const next = barButton(ic('next'), 'Giorno successivo', () => swap(() => DayScreen(g + 1)));
  prev.disabled = g <= 1;
  next.disabled = g >= 365;
  const c = screen(`Giorno ${g}`, [prev, next]);
  const m = D.idx.moduli[moduleOfDay(g) - 1];
  const t = m.n - 1;
  const head = $(`<div class="day-head"><div class="grow"><span class="pill level">${levelOfDay(g)}</span> <span class="pill">Modulo ${m.n} · ${esc(m.titolo)}</span><h2></h2><p class="muted"></p></div>
    <button type="button" class="cartolina" aria-label="La tappa del viaggio">${GIRO.vignetta(t)}<span>${esc(GIRO.TAPPE[t].nome)}</span></button></div>`);
  head.querySelector('h2').textContent = dayTitle(g);
  head.querySelector('p').textContent = d?.obiettivo || '';
  head.querySelector('.cartolina').onclick = () => go(() => Tappa(t));
  c.appendChild(head);
  if (!d) {
    c.appendChild($('<div class="card center"><b>Lezione in preparazione</b><p class="muted small" style="margin:6px 0 0">Il programma è già deciso: questa giornata sarà scritta nei prossimi aggiornamenti.</p></div>'));
    continueButton(c, `${ic('repeat')} Intanto ripassa`, () => go(Review));
    return;
  }
  const done = doneSteps(g);
  const state = dayState(g);
  const due = dueList().length;
  let nx = state.n ? null : nextStep(g);
  // a giorno finito il ripasso ha il suo posto in home: non lo si propone qui
  if (state.f && nx === 'ripasso') nx = nextStep(g, 'ripasso');
  stepsOf(d).forEach(s => {
    const [icon, label, sub] = STEP[s];
    let info = sub;
    if (s === 'ripasso') info = due ? `${plur(due, 'cosa', 'cose')} da ripassare` : 'Niente in scadenza';
    if (s === 'parole') info = `${d.parole.length} parole nuove`;
    if (OPTIONAL.has(s) && s !== 'ripasso') info += ' · consigliato';
    const [colore, motivo] = STEP_COL[s];
    const b = $(`<button class="step ${colore}${done.has(s) ? ' done' : ''}${s === nx ? ' next' : ''}" type="button">${DIS.motivo(motivo)}<span class="ico">${ic(icon)}</span><span class="txt"><b>${esc(label)}</b><small>${esc(info)}</small></span>${done.has(s) ? `<span class="chk">${ic('check')}</span>` : ic('next')}</button>`);
    b.onclick = () => go(() => runStep(g, s));
    c.appendChild(b);
  });
  if (nx) continueButton(c, `${done.size ? 'Continua' : 'Comincia'}: ${esc(STEP[nx][1])} ${ic('next')}`, () => go(() => runStep(g, nx)));
  else if (state.f && g < 365) continueButton(c, `Vai al giorno ${g + 1} ${ic('next')}`, () => swap(() => DayScreen(g + 1)));
  const row = $('<div class="row wrap" style="margin-top:12px"></div>');
  if (g !== currentDay()) {
    const b = $('<button class="btn grow" type="button">Riparti da questo giorno</button>');
    b.onclick = () => { updCourse(x => { x.cur = g; }); toast(`Il corso riparte dal giorno ${g}`); render(); };
    row.appendChild(b);
  }
  if (!state.f && !state.n) {
    const b = $('<button class="btn grow" type="button">Lo so già</button>');
    b.onclick = () => { markKnown([g], true); toast(`Giorno ${g}: segnato come già noto`); render(); };
    row.appendChild(b);
  } else {
    const b = $('<button class="btn grow" type="button">Segna da rifare</button>');
    b.onclick = () => { markKnown([g], false); updCourse(x => { x.cur = Math.min(x.cur, g); }); render(); };
    row.appendChild(b);
  }
  c.appendChild(row);
}

function CourseScreen() {
  const c = screen('Il corso');
  const state = course(), cur = currentDay(), curM = moduleOfDay(cur);
  const mappa = $(`<div class="card mappa-card">${GIRO.mappa(statoGiro())}<p class="muted">Il Grand Tour: tredici tappe, una per modulo. Tocca un numero per la cartolina.</p>
    <button type="button" class="btn soft sm">${ic('down')} Vai al giorno ${cur}</button></div>`);
  mappa.addEventListener('click', e => { const t = e.target.closest('[data-tappa]'); if (t) go(() => Tappa(+t.dataset.tappa)); });
  mappa.querySelector('button').onclick = () => c.querySelector('.day-row.cur')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  c.appendChild(mappa);
  D.idx.moduli.forEach(m => {
    const days = Array.from({ length: 28 }, (_, i) => 28 * (m.n - 1) + i + 1);
    if (m.n === 13) days.push(365);
    const n = days.filter(g => isDone(g, state)).length;
    const mod = $(`<div class="mod${n === days.length ? ' full' : ''}"><button type="button"><span class="mini">${GIRO.vignetta(m.n - 1)}<b>${n === days.length ? '✓' : m.n}</b></span><span class="grow" style="text-align:left"><b></b><br><small class="muted"></small></span><span class="pill level">${m.livello}</span></button></div>`);
    mod.querySelector('.grow b').textContent = m.titolo;
    const written = days.filter(g => dayInfo(g)).length;
    mod.querySelector('small').textContent = written ? `${n}/${days.length} fatti` : 'In preparazione';
    const head = mod.querySelector('button');
    let body = null;
    const open = () => {
      body = $('<div class="body"></div>');
      body.appendChild($(`<p class="muted small" style="margin:10px 4px 0">${esc(m.descr || '')}</p>`));
      const tappa = $(`<button type="button" class="btn soft sm" style="margin:8px 0 0">${ic('map')} Tappa ${m.n}: ${esc(GIRO.TAPPE[m.n - 1].nome)}</button>`);
      tappa.onclick = () => go(() => Tappa(m.n - 1));
      body.appendChild(tappa);
      let week = 0;
      days.forEach(g => {
        const w = weekOfDay(g);
        if (w !== week && g !== 365) { week = w; body.appendChild($(`<div class="wk-h">Settimana ${w} · ${esc(weekName(w))}</div>`)); }
        const st = state.g[g];
        const cls = st?.f ? 'done' : st?.n ? 'noted' : g === cur ? 'cur' : dayInfo(g) ? '' : 'todo';
        const row = $(`<button type="button" class="day-row ${cls}"><span class="n">${st?.f || st?.n ? '✓' : g}</span><span class="t"></span></button>`);
        row.querySelector('.t').textContent = dayTitle(g);
        row.onclick = () => go(() => DayScreen(g));
        body.appendChild(row);
      });
      const known = days.filter(g => dayInfo(g));
      if (known.length && n < days.length) {
        const b = $('<button class="btn block" type="button">Lo so già tutto il modulo</button>');
        b.onclick = () => {
          if (!confirm(`Segnare il modulo ${m.n} come già conosciuto? Le parole entreranno nel ripasso, un po’ alla volta.`)) return;
          markKnown(known, true);
          render();
        };
        body.appendChild(b);
      }
      mod.appendChild(body);
    };
    head.onclick = () => { if (body) { body.remove(); body = null; } else open(); };
    if (m.n === curM) open();
    c.appendChild(mod);
  });
}
function Tappa(i) {
  const T = GIRO.TAPPE[i], m = D.idx.moduli[i];
  const c = screen(`Tappa ${i + 1} di 13`);
  const card = $(`<div class="card tappa-h">${GIRO.vignetta(i)}<h2></h2><div class="dove"></div><p class="fatto" lang="en"></p><p class="muted small"></p></div>`);
  card.querySelector('h2').textContent = T.nome;
  card.querySelector('.dove').textContent = T.dove;
  card.querySelector('.fatto').appendChild(tapText(T.en));
  card.querySelectorAll('p')[1].textContent = T.it;
  card.appendChild(playButtons(T.en, { small: true }));
  c.appendChild(card);
  const days = giorniModulo(i + 1), n = days.filter(g => isDone(g)).length;
  c.appendChild($(`<div class="card"><div class="row"><b class="grow">Modulo ${m.n} · ${esc(m.titolo)}</b><span class="pill level">${m.livello}</span></div><p class="muted small" style="margin:6px 0 10px">${esc(m.descr || '')}</p><span class="pbar"><i style="width:${Math.round(100 * n / days.length)}%"></i></span><div class="muted small" style="margin-top:4px">${n} di ${days.length} giorni${n === days.length ? ' · tappa completata! 🎉' : ''}</div></div>`));
  const primo = days.find(g => !isDone(g)) || days[0];
  continueButton(c, `${ic('play')} ${n === days.length ? 'Rivedi' : 'Vai al'} giorno ${primo}`, () => go(() => DayScreen(primo)));
  const nav = $(`<div class="row" style="margin-top:12px"><button type="button" class="btn grow">${ic('back')} ${i ? esc(GIRO.TAPPE[i - 1].nome) : ''}</button><button type="button" class="btn grow">${i < 12 ? esc(GIRO.TAPPE[i + 1].nome) : ''} ${ic('next')}</button></div>`);
  const [prec, succ] = nav.children;
  if (!i) prec.style.visibility = 'hidden';
  if (i === 12) succ.style.visibility = 'hidden';
  prec.onclick = () => swap(() => Tappa(i - 1));
  succ.onclick = () => swap(() => Tappa(i + 1));
  c.appendChild(nav);
}

/* =====================================================================
   Ripasso, vocabolario, pronuncia, verbi, falsi amici, lezioni
   ===================================================================== */
function reviewItem(id, box) {
  if (D.trans[id]) return { k: 'tr', id };
  if (D.sents[id]) return { k: box >= 2 ? pick(['fo', 'fd', 'fl']) : pick(['fl', 'fo']), id };
  if (D.ex[id]) return { k: 'ex', id };
  if (D.fr[id]) return { k: box >= 2 ? pick(['mo', 'mt']) : pick(['ml', 'mo']), id };
  const p = wordById(id);
  if (p && id.startsWith('s:') && p.en.split(' ').length > 3) return { k: box >= 2 ? pick(['mt', 'md', 'mo']) : pick(['wi', 'mo']), id };
  let kinds = box <= 1 ? ['wi', 'we', 'wl'] : box === 2 ? ['we', 'wl', 'wi'] : ['ww', 'we', 'wl', 'ww'];
  if (p && !writable(p)) kinds = kinds.filter(k => k !== 'ww');
  return { k: pick(kinds), id };
}
function Review() {
  const due = dueList();
  if (!due.length) {
    const c = screen('Ripasso');
    const pari = $(`<div class="card done-box"><div class="big">${emblema('tazze')}</div><h2>Sei in pari!</h2><p class="muted">Le cose che sai tornano dopo 1, 3, 7, 16 giorni e così via.</p></div>`);
    festa(pari, { coriandoli: false, lode: false });
    c.appendChild(pari);
    const c2 = course();
    const pool = Object.values(D.words).filter(w => c2.g[w.g]);
    if (pool.length) continueButton(c, 'Ripassa comunque 10 parole', () => swap(() => Session({
      title: 'Ripasso libero', items: sample(pool, 10).map(w => reviewItem(w.id, 2)), graded: false,
      onFinish: r => swap(() => simpleDone('Ripasso libero finito', `${r.ok} giuste su ${r.tot}.`)),
    })));
    return;
  }
  Session({
    title: `Ripasso · ${plur(due.length, 'in scadenza', 'in scadenza')}`, key: 'rip',
    items: due.slice(0, settings().reviewSize).map(x => reviewItem(x.id, x.box)),
    onFinish: r => { touchStreak(); swap(() => simpleDone('Ripasso finito', `${r.ok} giuste su ${r.tot}. ${dueList().length ? `Ne restano ${dueList().length}.` : 'Sei in pari!'}`, dueList().length ? () => swap(Review) : null)); },
  });
}
function simpleDone(title, text, again) {
  const c = screen(title);
  const box = $(`<div class="card done-box"><div class="big">${emblema('freccette')}</div><h2></h2><p class="muted"></p></div>`);
  box.querySelector('h2').textContent = title;
  box.querySelector('p').textContent = text;
  festa(box);
  c.appendChild(box);
  if (again) continueButton(c, `${ic('repeat')} Un altro giro`, again);
  const b = $('<button class="btn block" type="button">Fatto</button>');
  b.onclick = () => history.back();
  c.appendChild(b);
}

function wordRow(p) {
  const s = srs()[p.id];
  const row = $('<div class="item"><div class="body"><b lang="en"></b><small></small></div></div>');
  row.querySelector('b').textContent = p.en + ' ';
  if (p.ipa) row.querySelector('b').appendChild($(`<span class="ipa">/${esc(p.ipa)}/</span>`));
  row.querySelector('small').textContent = p.it;
  if (s) row.appendChild($(`<div class="box-dots" title="Quanto la sai">${[1, 2, 3, 4].map(i => `<i class="${s.box >= i ? 'on' : ''}"></i>`).join('')}</div>`));
  row.appendChild(iconButton('vol', 'Ascolta', () => say(p.en), 'sm'));
  return row;
}
function Vocabulary() {
  const c = screen('Vocabolario');
  const search = $(`<div class="search">${ic('search')}<input type="search" placeholder="Cerca in inglese o in italiano…" autocomplete="off"></div>`);
  const chips = $('<div class="chips-f"></div>');
  const info = $('<div class="muted small" style="margin:0 4px 8px"></div>');
  const list = $('<div class="list"></div>');
  const train = $('<button class="btn soft block" type="button"></button>');
  c.append(search, chips, info, train, list);
  const state = course();
  const all = [...Object.values(D.words).sort((a, b) => a.g - b.g), ...savedWords().filter(x => x.id.startsWith('s:'))];
  const studied = w => !w.g || !!state.g[w.g];
  const filters = [
    ['studiate', 'Studiate', studied],
    ['deboli', 'Da rinforzare', w => { const s = srs()[w.id]; return s && s.box <= 1; }],
    ['salvate', 'Salvate', w => savedWords().some(x => x.id === w.id)],
    ['tutte', 'Tutto il corso', () => true],
  ];
  let filter = all.some(studied) ? 'studiate' : 'tutte', limit = 150;
  const input = search.querySelector('input');
  function paint() {
    chips.innerHTML = '';
    filters.forEach(([k, label]) => {
      const b = $(`<button type="button" class="${k === filter ? 'on' : ''}">${label}</button>`);
      b.onclick = () => { filter = k; limit = 150; paint(); };
      chips.appendChild(b);
    });
    const q = input.value.trim().toLowerCase();
    const f = filters.find(x => x[0] === filter)[2];
    const found = all.filter(w => f(w) && (!q || w.en.toLowerCase().includes(q) || w.it.toLowerCase().includes(q)));
    info.textContent = plur(found.length, 'parola', 'parole');
    list.innerHTML = '';
    found.slice(0, limit).forEach(w => list.appendChild(wordRow(w)));
    if (found.length > limit) {
      const more = $('<button class="btn block" type="button">Mostra altre</button>');
      more.onclick = () => { limit += 150; paint(); };
      list.appendChild(more);
    }
    list.style.display = found.length ? '' : 'none';
    train.style.display = found.length >= 4 ? '' : 'none';
    train.innerHTML = `${ic('cards')} Allena ${Math.min(20, found.length)} di queste parole`;
    train.onclick = () => go(() => Session({
      title: 'Parole scelte', items: sample(found, 20).map(w => reviewItem(w.id, 2)),
      onFinish: r => swap(() => simpleDone('Allenamento finito', `${r.ok} giuste su ${r.tot}.`)),
    }));
  }
  input.addEventListener('input', () => { limit = 150; paint(); });
  paint();
}

function Pronunciation() {
  const c = screen('Pronuncia');
  c.appendChild($('<p class="muted" style="margin:0 4px 12px">I suoni che in italiano non esistono (o che confondiamo). Impara il suono, ascolta gli esempi e prova il quiz.</p>'));
  if (!D.extra.suoni.length) c.appendChild($('<div class="card">In arrivo.</div>'));
  const list = $('<div class="list"></div>');
  D.extra.suoni.forEach(s => {
    const b = $('<button type="button" class="item" style="width:100%;text-align:left"><span class="pill level" style="min-width:52px;justify-content:center;font-size:15px"></span><span class="body"><b></b><small></small></span></button>');
    b.querySelector('.pill').textContent = s.suono;
    b.querySelector('b').textContent = s.nome;
    b.querySelector('small').textContent = s.esempi.slice(0, 3).map(e => e.en).join(', ');
    b.onclick = () => go(() => Sound(s));
    list.appendChild(b);
  });
  if (D.extra.suoni.length) c.appendChild(list);
}
function Sound(s) {
  const c = screen(`Il suono ${s.suono}`);
  const card = $('<div class="card lesson"><h3></h3><p class="come"></p><div class="box" style="display:none"></div></div>');
  card.querySelector('h3').textContent = `${s.suono} · ${s.nome}`;
  card.querySelector('.come').innerHTML = mdInline(s.come);
  if (s.errore) { const box = card.querySelector('.box'); box.style.display = ''; box.innerHTML = `${ic('warn')}<div>${mdInline(s.errore)}</div>`; }
  wireEn(card);
  c.appendChild(card);
  const list = $('<div class="list"></div>');
  s.esempi.forEach(e => list.appendChild(wordRow({ id: 'ex:' + e.en, en: e.en, it: e.it, ipa: e.ipa })));
  c.appendChild(list);
  if (s.coppie.length) {
    c.appendChild($('<div class="sec-h">Coppie che cambiano significato</div>'));
    const pl = $('<div class="list"></div>');
    s.coppie.forEach(cp => {
      const row = $('<div class="item" style="justify-content:space-around"></div>');
      cp.forEach(w => {
        const b = $(`<button type="button" class="btn sm">${ic('vol')} <span></span></button>`);
        b.querySelector('span').textContent = w.en + (w.ipa ? ` /${w.ipa}/` : '');
        b.onclick = () => say(w.en);
        row.appendChild(b);
      });
      pl.appendChild(row);
    });
    c.appendChild(pl);
    continueButton(c, `${ic('ear')} Quiz: quale senti?`, () => go(() => PairQuiz(s)));
  }
}
function PairQuiz(s) {
  let n = 0, ok = 0;
  const total = 10;
  const c = screen('Quale senti?');
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  const next = () => {
    if (n >= total) return swap(() => simpleDone('Quiz finito', `${ok} giuste su ${total}.`, () => swap(() => PairQuiz(s))));
    bar(n, total);
    wrap.innerHTML = '';
    const cp = pick(s.coppie);
    const target = pick(cp);
    const card = $('<div class="qcard"></div>');
    card.appendChild(playButtons(target.en));
    wrap.appendChild(card);
    choices(wrap, cp.map(x => x.en), target.en, good => { if (good) ok++; record(good); n++; continueButton(wrap, `Continua ${ic('next')}`, next); },
      (b, o) => { const w = cp.find(x => x.en === o); b.textContent = w.en + (w.ipa ? `  /${w.ipa}/` : ''); });
    auto(target.en);
  };
  next();
}

function Verbs() {
  const c = screen('Verbi irregolari');
  const V = D.extra.verbi;
  c.appendChild($('<p class="muted" style="margin:0 4px 12px">Base · passato (<i>past simple</i>) · participio. Tocca il verbo per sentire le tre forme.</p>'));
  if (V.length) continueButton(c, `${ic('target')} Allenati`, () => go(VerbQuiz));
  const search = $(`<div class="search" style="margin-top:10px">${ic('search')}<input type="search" placeholder="Cerca un verbo…" autocomplete="off"></div>`);
  const list = $('<div class="list"></div>');
  c.append(search, list);
  const paint = () => {
    const q = search.querySelector('input').value.trim().toLowerCase();
    list.innerHTML = '';
    V.filter(v => !q || [v.base, v.past, v.pp, v.it].some(x => x.toLowerCase().includes(q))).forEach(v => {
      const b = $('<button type="button" class="item" style="width:100%;text-align:left"><span class="body"><b lang="en"></b><small></small></span><span class="pill"></span></button>');
      b.querySelector('b').textContent = `${v.base} · ${v.past} · ${v.pp}`;
      b.querySelector('small').textContent = `${v.it}${v.ipa?.[1] ? ` · /${v.ipa[1]}/` : ''}`;
      b.querySelector('.pill').textContent = v.liv;
      // «read» al passato si pronuncia come «red»
      const voce = f => v.base === 'read' ? 'red' : f.replace('/', ', or ');
      b.onclick = () => say(`${v.base}. ${voce(v.past)}. ${voce(v.pp)}.`);
      list.appendChild(b);
    });
  };
  search.querySelector('input').addEventListener('input', paint);
  paint();
}
function VerbQuiz() {
  const lv = levelOfDay(currentDay());
  const order = ['A1', 'A2', 'B1', 'B2'];
  const pool = D.extra.verbi.filter(v => order.indexOf(v.liv) <= order.indexOf(lv));
  const items = sample(pool.length >= 8 ? pool : D.extra.verbi, 12);
  const c = screen('Verbi: allenamento');
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let n = 0, ok = 0;
  const next = () => {
    if (n >= items.length) return swap(() => simpleDone('Verbi finiti', `${ok} giuste su ${items.length}.`, () => swap(VerbQuiz)));
    bar(n, items.length);
    wrap.innerHTML = '';
    const v = items[n];
    const done = r => { if (r.ok) ok++; record(r.ok); n++; continueButton(wrap, `Continua ${ic('next')}`, next); };
    if (Math.random() < 0.65) {
      const which = Math.random() < 0.6 ? 'past' : 'pp';
      typed(wrap, done, { kick: which === 'past' ? 'Scrivi il passato (past simple)' : 'Scrivi il participio passato', prompt: v.base, sub: v.it, answers: v[which].split('/') });
    } else {
      kick(wrap, 'swap', 'Qual è il verbo?');
      qcard(wrap, v.past, 'passato di…');
      const others = sample(D.extra.verbi.filter(x => x !== v), 3).map(x => x.base);
      choices(wrap, shuffle([v.base, ...others]), v.base, good => { wrap.appendChild(feedback(good ? 'ok' : 'ko', good ? 'Giusto!' : 'No', `<div class="sol">${esc(v.base)} · ${esc(v.past)} · ${esc(v.pp)} — ${esc(v.it)}</div>`)); done({ ok: good }); });
    }
  };
  next();
}

function FalseFriends() {
  const c = screen('Falsi amici');
  const F = D.extra.falsi;
  c.appendChild($('<p class="muted" style="margin:0 4px 12px">Parole che <b>sembrano</b> italiane ma vogliono dire un’altra cosa.</p>'));
  if (F.length) continueButton(c, `${ic('target')} Quiz`, () => go(FalseQuiz));
  c.appendChild($('<div style="height:10px"></div>'));
  F.forEach(f => {
    const card = $('<div class="card"><div class="row"><b class="grow" lang="en" style="font-size:19px"></b></div><div class="ipa"></div><p style="margin:6px 0"></p><p class="small muted" style="margin:0"></p></div>');
    card.querySelector('b').textContent = f.en;
    card.querySelector('.row').appendChild(iconButton('vol', 'Ascolta', () => say(f.en), 'sm'));
    card.querySelector('.ipa').textContent = f.ipa ? `/${f.ipa}/` : '';
    card.querySelector('p').innerHTML = `= <b>${esc(f.vero)}</b>, non «${esc(f.sembra)}» (che si dice <span class="en">${esc(f.giusto)}</span>)`;
    const ex = card.querySelectorAll('p')[1];
    ex.appendChild(tapText(f.es));
    ex.appendChild(document.createTextNode(' — ' + f.esit));
    wireEn(card);
    c.appendChild(card);
  });
}
function FalseQuiz() {
  const items = sample(D.extra.falsi, 10);
  const c = screen('Falsi amici: quiz');
  const bar = progress(c);
  const wrap = $('<div></div>');
  c.appendChild(wrap);
  let n = 0, ok = 0;
  const next = () => {
    if (n >= items.length) return swap(() => simpleDone('Quiz finito', `${ok} giuste su ${items.length}.`, () => swap(FalseQuiz)));
    bar(n, items.length);
    wrap.innerHTML = '';
    const f = items[n];
    kick(wrap, 'warn', 'Che cosa vuol dire?');
    qcard(wrap, f.en, f.es);
    const other = pick(D.extra.falsi.filter(x => x !== f));
    choices(wrap, shuffle(uniq([f.vero, f.sembra, other.vero])), f.vero, good => {
      if (good) ok++;
      record(good);
      n++;
      wrap.appendChild(feedback(good ? 'ok' : 'ko', good ? 'Giusto!' : 'Trappola!', `<div class="expl">«${esc(f.sembra)}» si dice <b>${esc(f.giusto)}</b>.</div>`));
      continueButton(wrap, `Continua ${ic('next')}`, next);
    });
    auto(f.en);
  };
  next();
}

function Lessons() {
  const c = screen('Grammatica');
  c.appendChild($('<p class="muted" style="margin:0 4px 12px">Tutte le lezioni scritte, per rileggere una spiegazione quando serve.</p>'));
  const search = $(`<div class="search">${ic('search')}<input type="search" placeholder="Cerca (es. articoli, passato, do)…" autocomplete="off"></div>`);
  const box = $('<div></div>');
  c.append(search, box);
  const days = Object.values(D.days).filter(d => d.lezione).sort((a, b) => a.g - b.g);
  const paint = () => {
    const q = search.querySelector('input').value.trim().toLowerCase();
    box.innerHTML = '';
    D.idx.moduli.forEach(m => {
      const list = days.filter(d => moduleOfDay(d.g) === m.n && (!q || (d.titolo + ' ' + (d.breve || []).join(' ') + ' ' + d.lezione).toLowerCase().includes(q)));
      if (!list.length) return;
      box.appendChild($(`<div class="sec-h">Modulo ${m.n} · ${esc(m.titolo)}</div>`));
      const l = $('<div class="list"></div>');
      list.forEach(d => {
        const b = $('<button type="button" class="item" style="width:100%;text-align:left"><span class="pill"></span><span class="body"><b></b></span></button>');
        b.querySelector('.pill').textContent = d.g;
        b.querySelector('b').textContent = d.titolo;
        b.onclick = () => go(() => lessonPages(`Giorno ${d.g} · Lezione`, d, () => history.back(), 'Chiudi'));
        l.appendChild(b);
      });
      box.appendChild(l);
    });
  };
  search.querySelector('input').addEventListener('input', paint);
  paint();
}

/* =====================================================================
   Errori, progressi, impostazioni
   ===================================================================== */
function errorLabel(id) {
  const w = wordById(id);
  if (w) return [w.en, w.it];
  if (D.sents[id]) return [D.sents[id].en, D.sents[id].it];
  if (D.fr[id]) return [D.fr[id].en, D.fr[id].it];
  if (D.trans[id]) return [D.trans[id].en[0], D.trans[id].it];
  const e = D.ex[id];
  if (!e) return ['', ''];
  if (e.t === 's') return [e.q.includes('___') ? e.q.replace('___', e.ok) : e.ok, e.it || e.q];
  if (e.t === 'w' || e.t === 'e') return [e.ok[0], e.it || e.q];
  if (e.t === 'p') return [e.opts.join(' / '), 'Suoni simili'];
  return [e.en, e.it || ''];
}
function Errors() {
  const c = screen('I miei errori');
  const ids = load(K.errors, []).filter(exists);
  if (!ids.length) {
    const vuoto = $(`<div class="card done-box"><div class="big">${emblema('corona')}</div><h2>Nessun errore da rivedere</h2></div>`);
    festa(vuoto, { coriandoli: false, lode: false });
    c.appendChild(vuoto);
    return;
  }
  continueButton(c, `${ic('repeat')} Allenali (${Math.min(ids.length, 20)})`, () => go(() => Session({
    title: 'Errori', items: ids.slice(0, 20).map(id => reviewItem(id, 1)),
    onFinish: r => swap(() => simpleDone('Allenamento finito', `${r.ok} giuste su ${r.tot}.`)),
  })));
  const list = $('<div class="list" style="margin-top:12px"></div>');
  ids.slice(0, 60).forEach(id => {
    const [en, it] = errorLabel(id);
    const row = $('<div class="item"><div class="body"><b lang="en"></b><small></small></div></div>');
    row.querySelector('b').textContent = en;
    row.querySelector('small').textContent = it;
    row.appendChild(iconButton('vol', 'Ascolta', () => say(en), 'sm'));
    row.appendChild(iconButton('x', 'Togli', () => { removeError(id); row.remove(); }, 'sm plain'));
    list.appendChild(row);
  });
  c.appendChild(list);
}

function Progress() {
  const c = screen('Progressi');
  const state = course();
  const done = Object.values(state.g).filter(x => x.f).length;
  const known = Object.values(state.g).filter(x => x.n).length;
  const s = srs();
  const learned = Object.entries(s).filter(([id, v]) => (D.words[id] || id.startsWith('s:')) && v.box >= 2).length;
  const act = load(K.activity, {});
  const answers = Object.values(act).reduce((a, x) => a + x.r, 0);
  const right = Object.values(act).reduce((a, x) => a + x.ok, 0);
  const l = livelloPunti();
  c.appendChild($(`<div class="card grado-card"><div class="row"><span class="grado-n">${l.n}</span><div class="grow"><b lang="en">${l.nome}</b><div class="muted small">${l.it} · ${l.xp} punti</div></div></div>
    <span class="pbar" style="margin-top:12px"><i style="width:${Math.round(l.quota * 100)}%"></i></span><div class="muted small" style="margin-top:4px">${l.mancano ? `Mancano ${l.mancano} punti per «${GRADI[l.n][0]}»` : 'Grado massimo: sei una leggenda!'}</div></div>`));
  const giro = statoGiro();
  const TIMBRI = ['#c8102e', '#1f3a8a', '#197343', '#7a2d8a', '#b85c00', '#0e6e83'];
  const passaporto = $('<div class="card passaporto"><h3>Passaporto del Grand Tour</h3><div class="timbri"></div></div>');
  GIRO.TAPPE.forEach((T, i) => {
    const ok = giro.fatte.includes(i);
    const t = $(`<button type="button" class="timbro${ok ? ' ok' : ''}" style="--c:${TIMBRI[i % TIMBRI.length]}"><i>${ok ? GIRO.vignetta(i) : i + 1}</i></button>`);
    t.appendChild(document.createTextNode(T.nome));
    t.onclick = () => go(() => Tappa(i));
    passaporto.querySelector('.timbri').appendChild(t);
  });
  c.appendChild(passaporto);
  c.appendChild($(`<div class="stats">
    <div class="stat"><b>${done}</b><span>giorni fatti${known ? ` + ${known} noti` : ''}</span></div>
    <div class="stat"><b>${learned}</b><span>parole imparate</span></div>
    <div class="stat"><b>${streakNow()}</b><span>giorni di fila</span></div>
    <div class="stat"><b>${answers}</b><span>risposte</span></div>
    <div class="stat"><b>${answers ? Math.round(100 * right / answers) : 0}%</b><span>corrette</span></div>
    <div class="stat"><b>${load(K.xp, 0)}</b><span>punti</span></div>
  </div>`));
  c.appendChild($('<div class="sec-h">Traguardi</div>'));
  const rec = load(K.records, {});
  const serie = Math.max(streakNow(), load(K.streak, {}).max || 0);
  const BADGE = [
    ['cartelli', 'Primo passo', 'Un giorno fatto', done + known >= 1], ['flame', 'Una settimana', '7 giorni di fila', serie >= 7],
    ['orologio', 'Un mese', '30 giorni di fila', serie >= 30], ['bus', 'Cento giorni', '100 giorni', done + known >= 100],
    ['abc', 'Cento parole', '100 imparate', learned >= 100], ['fumetti', 'Mille parole', '1000 imparate', learned >= 1000],
    ['valigia', 'Viaggiatore', '3 tappe', giro.fatte.length >= 3], ['bigben', 'Fino a Londra', 'Tutte le tappe', giro.fatte.length >= 13],
    ['corona', 'Campione', 'Un test ≥ 85%', Object.values(state.test).some(p => p >= 85)], ['freccette', 'Fulmine', '200 punti in 60\u00a0s', (rec.sfida || 0) >= 200],
    ['cartoline', 'Lettore', '5 letture', Object.keys(load('eng_read_v1', {})).length >= 5], ['piuma', 'Autore', '10 voci tue', savedWords().length >= 10],
  ];
  const g2 = $('<div class="badge-g"></div>');
  BADGE.forEach(([dis, nome, sub, ok]) => g2.appendChild($(`<div class="badge${ok ? ' ok' : ''}"><span class="em">${emblema(dis)}</span><b>${nome}</b>${sub}</div>`)));
  c.appendChild(g2);
  const heat = $('<div class="card"><b>Le ultime 18 settimane</b><div class="heat" style="margin-top:10px"></div></div>');
  const h = heat.querySelector('.heat');
  const d = new Date();
  d.setDate(d.getDate() - 7 * 17 - ((d.getDay() + 6) % 7));
  const end = today();
  for (let i = 0; i < 7 * 18; i++) {
    const k = isoDay(d), r = act[k]?.r || 0;
    const lvl = r === 0 ? '' : r < 30 ? 'l1' : r < 80 ? 'l2' : 'l3';
    const cell = $(`<i class="${lvl}" title="${k}: ${r}"></i>`);
    if (k > end) cell.style.visibility = 'hidden';
    h.appendChild(cell);
    d.setDate(d.getDate() + 1);
  }
  c.appendChild(heat);
  const tests = Object.entries(state.test);
  if (tests.length) {
    const t = $('<div class="list"></div>');
    tests.forEach(([k, pct]) => {
      const label = k === 'esame' ? 'Esame finale' : k[0] === 'w' ? `Test settimana ${k.slice(1)}` : `Test modulo ${k.slice(1)}`;
      t.appendChild($(`<div class="item"><span class="body"><b>${label}</b></span><span class="pill ${pct >= 60 ? 'good' : 'red'}">${pct}%</span></div>`));
    });
    c.appendChild($('<div class="sec-h">Test</div>'));
    c.appendChild(t);
  }
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function reminder(time) {
  const [hh, mm] = (time || '19:00').split(':').map(Number);
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  if (d < new Date()) d.setDate(d.getDate() + 1);
  const p = n => String(n).padStart(2, '0');
  const local = x => `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`;
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const url = location.origin + location.pathname.replace(/index\.html$/, '');
  download('promemoria-inglese.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//English//Promemoria//IT', 'BEGIN:VEVENT',
    `UID:inglese-${Date.now()}@english`, `DTSTAMP:${stamp}`, `DTSTART:${local(d)}`, 'DURATION:PT60M', 'RRULE:FREQ=DAILY',
    'SUMMARY:🇬🇧 Inglese di oggi', `DESCRIPTION:La lezione del giorno: ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:È l’ora dell’inglese', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
}
function exportData() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('eng_') && k !== CHIAVE_IA) out[k] = localStorage.getItem(k); }
  download(`inglese-progressi-${today()}.json`, JSON.stringify(out), 'application/json');
}
function importData(file) {
  file.text().then(t => {
    const data = JSON.parse(t);
    const keys = Object.keys(data).filter(k => k.startsWith('eng_') && k !== CHIAVE_IA);
    if (!keys.length) throw new Error('vuoto');
    if (!confirm('Sostituire i progressi di questo dispositivo con quelli del file?')) return;
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith('eng_') && k !== CHIAVE_IA) localStorage.removeItem(k); }
    keys.forEach(k => localStorage.setItem(k, data[k]));
    toast('Progressi importati');
    setTimeout(() => location.reload(), 900);
  }).catch(() => toast('File non valido'));
}
async function updateApp() {
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.scope === new URL('./', location.href).href) await reg.unregister();
    }
    if ('caches' in window) await Promise.all((await caches.keys()).filter(k => k.startsWith('inglese-')).map(k => caches.delete(k)));
  } catch {}
  location.replace(location.pathname + '?fresh=' + Date.now());
}
function applyTheme(t) {
  if (t === 'chiaro') document.documentElement.setAttribute('data-theme', 'light');
  else if (t === 'scuro') document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
}
function Settings() {
  const c = screen('Impostazioni');
  const st = settings();
  const set = patch => save(K.settings, Object.assign(settings(), patch));
  loadVoices();
  const voice = $('<div class="card"><b>Voce</b><select class="field" style="margin-top:8px"></select><div class="row" style="margin-top:8px"><button class="btn soft grow" type="button">Prova la voce</button></div><div style="margin-top:12px" class="kv"><span>Velocità</span><b class="rv"></b></div><input type="range" min="0.6" max="1.15" step="0.05"></div>');
  const sel = voice.querySelector('select');
  sel.appendChild($('<option value="">Automatica (britannica)</option>'));
  VOICES.slice().sort((a, b) => scoreVoice(b) - scoreVoice(a)).forEach(v => {
    const o = document.createElement('option');
    o.value = v.name;
    o.textContent = `${v.name} (${v.lang})`;
    sel.appendChild(o);
  });
  sel.value = st.voce;
  sel.onchange = () => set({ voce: sel.value });
  voice.querySelector('button').onclick = () => say('Hello! My name is Anna. Nice to meet you.');
  const range = voice.querySelector('input');
  range.value = st.rate;
  const rv = voice.querySelector('.rv');
  rv.textContent = `${Math.round(st.rate * 100)}%`;
  range.oninput = () => { set({ rate: +range.value }); rv.textContent = `${Math.round(range.value * 100)}%`; };
  if (!VOICES.length) voice.appendChild($('<p class="muted small">Nessuna voce inglese trovata: installala nelle impostazioni di sintesi vocale del telefono.</p>'));
  c.appendChild(voice);

  const prefs = $(`<div class="card"><div class="kv"><span>Tema</span><select class="field" style="width:auto" data-k="tema"><option value="auto">Automatico</option><option value="chiaro">Chiaro</option><option value="scuro">Scuro</option></select></div><div class="kv"><span>Carte per ripasso</span><select class="field" style="width:auto" data-k="reviewSize"><option>10</option><option>20</option><option>30</option><option>50</option></select></div><div class="kv"><span>Pronuncia automatica</span><input type="checkbox" style="width:22px;height:22px" data-k="autoplay"></div></div>`);
  prefs.querySelector('[data-k=tema]').value = st.tema;
  prefs.querySelector('[data-k=tema]').onchange = e => { set({ tema: e.target.value }); applyTheme(e.target.value); disegnaSfondo(); };
  prefs.querySelector('[data-k=reviewSize]').value = st.reviewSize;
  prefs.querySelector('[data-k=reviewSize]').onchange = e => set({ reviewSize: +e.target.value });
  prefs.querySelector('[data-k=autoplay]').checked = st.autoplay;
  prefs.querySelector('[data-k=autoplay]').onchange = e => set({ autoplay: e.target.checked });
  c.appendChild(prefs);

  c.appendChild(schedaChiave());
  const rem = $(`<div class="card"><b>Promemoria giornaliero</b><p class="muted small" style="margin:4px 0 8px">Crea un evento ripetuto nel calendario del telefono.</p><div class="row"><input class="field grow" type="time" value="19:00"><button class="btn soft" type="button">${ic('bell')} Aggiungi</button></div></div>`);
  rem.querySelector('button').onclick = () => reminder(rem.querySelector('input').value);
  c.appendChild(rem);

  const data = $(`<div class="card"><b>I tuoi progressi</b><p class="muted small" style="margin:4px 0 10px">Restano solo su questo telefono: ogni tanto esportali.</p><div class="row wrap"><button class="btn grow" type="button">${ic('down')} Esporta</button><button class="btn grow" type="button">${ic('up')} Importa</button><button class="btn bad grow" type="button">Azzera</button></div><input type="file" accept=".json,application/json" hidden></div>`);
  const [exp, imp, reset] = data.querySelectorAll('button');
  const file = data.querySelector('input');
  exp.onclick = exportData;
  imp.onclick = () => file.click();
  file.onchange = () => file.files[0] && importData(file.files[0]);
  reset.onclick = () => {
    if (!confirm('Cancellare tutti i progressi? Non si può annullare.')) return;
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith('eng_')) localStorage.removeItem(k); }
    location.reload();
  };
  c.appendChild(data);
  const upd = $(`<button class="btn block" type="button">${ic('repeat')} Aggiorna l’app</button>`);
  upd.onclick = updateApp;
  c.appendChild(upd);
  c.appendChild($('<p class="muted small center" style="margin-top:16px">Pronunce: ipa-dict (MIT) ed espeak-ng · Livelli delle parole controllati con CEFR-J Vocabulary Profile · Voce e microfono: quelli del telefono.</p>'));
}

/* =====================================================================
   Home e benvenuto
   ===================================================================== */
function greeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return ['Good morning!', 'Buongiorno!'];
  if (h >= 12 && h < 18) return ['Good afternoon!', 'Buon pomeriggio!'];
  if (h >= 18 && h < 23) return ['Good evening!', 'Buonasera!'];
  return ['Good night!', 'Buonanotte!'];
}
function Welcome() {
  const c = screen(null);
  scenaHome();
  c.appendChild($(`<section class="hero benvenuto"><div class="eyebrow">Welcome!</div><h2>Da zero al B2 in 365 giorni</h2><p>Un corso di inglese pensato per chi parla italiano: un giorno alla volta, con lezioni, ascolto, parlato e ripasso. E un viaggio in tredici tappe, da Dover a Londra.</p><div class="hero-giro">${GIRO.vignetta(0)}${GIRO.vignetta(2)}${GIRO.vignetta(12)}</div></section>`));
  c.appendChild($(`<div class="card lesson"><h3>Come funziona</h3><ul>
    <li>Ogni giorno: <b>ripasso</b>, lezione, parole, <b>dialogo</b> da ascoltare, esercizi, traduzione, <b>parlato</b> e <b>scrittura</b>.</li>
    <li>Calcola circa <b>un’ora e mezza</b> al giorno: 50-60 minuti qui e 30 con inglese vero (l’app ti dice cosa).</li>
    <li>Il 7° giorno si ripassa; ogni quattro settimane c’è un test.</li></ul></div>`));
  const start = day => {
    save(K.course, { cur: 1, g: {}, test: {}, start: today() });
    if (day > 1) markKnown(Array.from({ length: day - 1 }, (_, i) => i + 1).filter(dayInfo), true);
    updCourse(x => { x.cur = day; });
    history.replaceState({ d: 0 }, '');
    Home();
  };
  continueButton(c, `${ic('play')} Comincio da zero`, () => start(1));
  const known = D.idx.moduli.filter((m, i) => i > 0 && D.days[28 * (m.n - 1) + 1]);
  if (known.length) {
    const det = $('<details class="card" style="margin-top:12px"><summary>So già un po’ di inglese</summary><div class="stack" style="margin-top:10px"></div></details>');
    known.forEach(m => {
      const b = $('<button type="button" class="btn block"></button>');
      b.textContent = `Parti dal modulo ${m.n}: ${m.titolo} (${m.livello})`;
      b.onclick = () => start(28 * (m.n - 1) + 1);
      det.querySelector('.stack').appendChild(b);
    });
    c.appendChild(det);
  }
  c.appendChild($('<p class="muted small center">Potrai sempre saltare avanti, tornare indietro o segnare un giorno come «lo so già».</p>'));
}
