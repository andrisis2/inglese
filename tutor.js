/* Oliver, il tutor di inglese: conversazione con Gemini di Google, con la chiave
   personale dell'utente (salvata solo su questo dispositivo, fuori dai backup). */
'use strict';

const CHIAVE_IA = 'eng_gemini_key';
const MEMORIA_IA = 'eng_tutor_memoria';
const CONF_IA = 'eng_tutor_conf';
// si provano in ordine: Google cambia spesso i nomi dei modelli
const MODELLI = ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
let modelloBuono = 0;

const chiaveIA = () => { try { return localStorage.getItem(CHIAVE_IA) || ''; } catch { return ''; } };

async function gemini(corpo) {
  for (let i = modelloBuono; i < MODELLI.length; i++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELLI[i]}:generateContent`,
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chiaveIA() }, body: JSON.stringify(corpo) });
    if (r.status === 404 && i < MODELLI.length - 1) continue;
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((d.error && d.error.message) || `errore ${r.status}`);
    modelloBuono = i;
    return (d.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  }
  throw new Error('nessun modello disponibile');
}
const erroreIA = e => /key|permission|403|400/i.test(e.message) ? 'controlla la chiave di Google.' : e.message;

const SCENE = [['cafe', 'Al bar'], ['pub', 'Al pub'], ['station', 'In stazione'], ['hotel', 'In albergo'], ['doctor', 'Dal medico'],
  ['shop', 'In un negozio di vestiti'], ['interview', 'Colloquio di lavoro'], ['flat', 'Affittare una stanza'], ['friends', 'Organizzare la serata'], ['debate', 'Un dibattito di attualità']];

function istruzioniOliver(o) {
  const g = currentDay(), liv = levelOfDay(g), m = D.idx.moduli[moduleOfDay(g) - 1];
  const parole = Object.values(D.words).filter(w => w.g < g).slice(-80).map(w => w.en).join(', ');
  const temi = Array.from({ length: 6 }, (_, i) => dayInfo(g - 6 + i)).filter(Boolean).map(d => d.titolo).join('; ');
  const scena = (SCENE.find(s => s[0] === o.scena) || [])[1];
  return [
    'You are Oliver, an English tutor from Brighton who lives in London with his bulldog Biscuit: patient, cheerful and encouraging.',
    `The student is Italian. Level ${liv} (course module «${m.titolo}», day ${g} of 365). Use British English that suits level ${liv}.`,
    o.lingua === 'en+it'
      ? 'Reply in English and then add, on a separate line starting with «IT:», a short help in Italian. If the student speaks Italian, understand it and show how to say it in English.'
      : 'Speak ONLY English that suits the level, also for corrections.',
    o.modo === 'correzioni' ? 'After each student sentence, correct the grammar and vocabulary mistakes and explain briefly why (in Italian), then carry on the conversation.' : '',
    o.modo === 'scena' ? `Role play: «${scena}» (title in Italian). You play the other character, the student is the customer or the main character. Stay in character.` : '',
    temi ? `Recently studied topics (Italian titles): ${temi}.` : '',
    parole ? `Words already studied (prefer them): ${parole}.` : '',
    o.memoria ? `From the previous conversation:\n${o.memoria}` : '',
    'Keep replies short: 1-3 sentences, and end with a question.',
    'ALWAYS answer with a JSON object: "trascrizione" (the exact words of the student’s voice message, empty string if the message was typed), "pronuncia" (only if you hear clear mistakes in the audio: one sentence in Italian, otherwise empty string), "risposta" (what you say).',
  ].filter(Boolean).join('\n');
}

/* ---------- registrazione audio → WAV ---------- */
function wav(pezzi, freq) {
  const n = pezzi.reduce((s, c) => s + c.length, 0);
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const scrivi = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  scrivi(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); scrivi(8, 'WAVE'); scrivi(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, freq, true);
  v.setUint32(28, freq * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); scrivi(36, 'data'); v.setUint32(40, n * 2, true);
  let o = 44;
  for (const c of pezzi) for (let i = 0; i < c.length; i++) { v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true); o += 2; }
  const u8 = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(s);
}
// Tocca per parlare, tocca di nuovo per inviare: restituisce la funzione che ferma
async function registratore() {
  const flusso = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') await ctx.resume();
  const codice = "registerProcessor('inglese-rec',class extends AudioWorkletProcessor{process(i){if(i[0]&&i[0][0])this.port.postMessage(i[0][0].slice());return true}})";
  const url = URL.createObjectURL(new Blob([codice], { type: 'application/javascript' }));
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
  const nodo = new AudioWorkletNode(ctx, 'inglese-rec');
  const pezzi = [];
  nodo.port.onmessage = e => { if (pezzi.length < 4000) pezzi.push(e.data); };
  ctx.createMediaStreamSource(flusso).connect(nodo);
  return () => {
    flusso.getTracks().forEach(t => t.stop());
    nodo.disconnect();
    ctx.close();
    const durata = pezzi.reduce((s, c) => s + c.length, 0) / ctx.sampleRate;
    return durata > 0.5 ? wav(pezzi, ctx.sampleRate) : null;
  };
}

/* ---------- la chiave ---------- */
function schedaChiave(dopo) {
  const card = $(`<div class="card"><b>${ic('lock')} La tua chiave di Google</b>
    <p class="small" style="margin:8px 0">Oliver usa l’intelligenza artificiale Gemini di Google. La chiave è gratuita: vai su <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>, premi «Create API key» e incollala qui.</p>
    <p class="muted small" style="margin:0 0 10px">Resta solo su questo dispositivo e non finisce nelle copie dei progressi. Ciò che dici a Oliver viene inviato a Google.</p>
    <div class="row"><input class="field grow" type="password" placeholder="Incolla la chiave…" autocomplete="off"><button class="btn primary" type="button">Salva</button></div></div>`);
  const inp = card.querySelector('input');
  inp.value = chiaveIA();
  const salva = () => {
    const v = inp.value.trim();
    try { if (v) localStorage.setItem(CHIAVE_IA, v); else localStorage.removeItem(CHIAVE_IA); } catch {}
    modelloBuono = 0;
    toast(v ? 'Chiave salvata' : 'Chiave rimossa');
    if (v && dopo) dopo();
  };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); salva(); } };
  card.querySelector('button').onclick = salva;
  return card;
}

// Correzione di un testo scritto (usata anche dal passo «Scrivi»)
async function correggiConOliver(testo, consegna, liv) {
  return gemini({
    system_instruction: { parts: [{ text: `You are Oliver, an English tutor. The student is Italian, level ${liv}. Answer in Italian with: 1) the corrected text (in English); 2) a short list of the mistakes, each explained simply in Italian; 3) one tip. Do not use structures above level ${liv}. Plain text, no markdown headings.` }] },
    contents: [{ role: 'user', parts: [{ text: `Consegna: ${consegna}\n\nIl mio testo:\n${testo}` }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 1200 },
  });
}

/* ---------- la conversazione ---------- */
function TutorOliver() {
  const c = screen('Oliver, il tutor');
  const conf = Object.assign({ lingua: 'en+it', modo: 'chiacchiera', scena: 'cafe' }, load(CONF_IA, {}));
  const storia = [];
  let occupata = false, ferma = null, viva = true;
  onLeave(() => {
    viva = false;
    if (ferma) { ferma(); ferma = null; }
    const m = storia.slice(-8).map(x => `${x.role === 'user' ? 'Student' : 'Oliver'}: ${x.parts[0].text.slice(0, 160)}`).join('\n');
    if (m) try { localStorage.setItem(MEMORIA_IA, m); } catch {}
  });
  let memoria = '';
  // le conversazioni salvate quando la tutor si chiamava Poppy
  try { memoria = (localStorage.getItem(MEMORIA_IA) || '').replace(/^Poppy:/gm, 'Oliver:'); } catch {}
  const salvaConf = () => save(CONF_IA, conf);

  c.appendChild($(`<div class="oliver-testa">${DIS.oliver()}<div><h2 lang="en">Hiya, I’m Oliver!</h2><p>Parlami o scrivimi in inglese. Tocca una parola per sapere che cosa vuol dire.</p></div></div>`));

  const gruppo = (scelte, attuale, fn) => {
    const box = $('<div class="chips-f"></div>');
    scelte.forEach(([v, t]) => {
      const b = $(`<button type="button" class="${v === attuale() ? 'on' : ''}">${t}</button>`);
      b.onclick = () => { fn(v); [...box.children].forEach(x => x.classList.toggle('on', x === b)); };
      box.appendChild(b);
    });
    return box;
  };
  const scena = $(`<select class="field" aria-label="Scena" style="margin-bottom:10px">${SCENE.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`);
  scena.value = conf.scena;
  scena.hidden = conf.modo !== 'scena';
  scena.onchange = () => { conf.scena = scena.value; salvaConf(); };
  c.appendChild(gruppo([['en+it', 'Inglese + aiuto italiano'], ['en', 'Solo inglese']], () => conf.lingua, v => { conf.lingua = v; salvaConf(); }));
  c.appendChild(gruppo([['chiacchiera', 'Chiacchiera'], ['correzioni', 'Con correzioni'], ['scena', 'Gioco di ruolo']], () => conf.modo, v => { conf.modo = v; scena.hidden = v !== 'scena'; salvaConf(); }));
  c.appendChild(scena);
  const chat = $('<div class="chat" aria-live="polite"></div>');
  const stato = $('<p class="muted small center" role="status"></p>');
  c.appendChild(chat);

  function bolla(mia, testo) {
    const b = $(`<div class="bolla${mia ? ' mia' : ''}"></div>`);
    if (mia) { b.textContent = testo; chat.appendChild(b); }
    else {
      const riga = $(`<div class="msg">${DIS.oliver('mini')}</div>`);
      riga.appendChild(b);
      chat.appendChild(riga);
      const en = [];
      testo.split('\n').filter(x => x.trim()).forEach(r => {
        const it = r.match(/^\s*IT:\s*(.*)$/);
        if (it) b.appendChild($(`<div class="muted small">${esc(it[1])}</div>`));
        else { en.push(r); const d = $('<div></div>'); d.appendChild(tapText(r)); b.appendChild(d); }
      });
      const inglese = en.join(' ');
      const t = $('<div class="row" style="margin-top:6px"></div>');
      t.append(iconButton('vol', 'Ascolta', () => say(inglese, { voice: 'M' }), 'sm'), iconButton('slow', 'Lentamente', () => say(inglese, { voice: 'M', rate: SLOW }), 'sm plain'));
      b.appendChild(t);
    }
    b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return testo;
  }

  async function manda({ testo, audio }) {
    if (occupata) return;
    if (!chiaveIA()) { chiedi(() => manda({ testo, audio })); return; }
    if (!navigator.onLine) return toast('Oliver ha bisogno della rete.');
    occupata = true;
    stato.textContent = 'Oliver sta pensando…';
    if (testo) bolla(true, testo);
    const turno = { role: 'user', parts: audio
      ? [{ inlineData: { mimeType: 'audio/wav', data: audio } }, { text: 'Voice message from the student: transcribe it, check the pronunciation and reply.' }]
      : [{ text: testo || 'Greet the student in English and ask what they would like to talk about.' }] };
    try {
      const grezzo = await gemini({
        system_instruction: { parts: [{ text: istruzioniOliver(Object.assign({ memoria }, conf)) }] },
        contents: [...storia, turno],
        generationConfig: { temperature: 0.8, maxOutputTokens: 600, responseMimeType: 'application/json',
          responseSchema: { type: 'OBJECT', properties: { trascrizione: { type: 'STRING' }, pronuncia: { type: 'STRING' }, risposta: { type: 'STRING' } }, required: ['risposta'] } },
      });
      if (!viva) return;
      let out;
      try { out = JSON.parse(grezzo); } catch { out = { risposta: grezzo }; }
      const sentito = (out.trascrizione || '').trim();
      if (audio) bolla(true, sentito || '(audio non chiaro)');
      storia.push({ role: 'user', parts: [{ text: testo || sentito || 'Hello!' }] });
      if (out.pronuncia) chat.appendChild($(`<div class="fb mid small">${ic('ear')} ${esc(out.pronuncia)}</div>`));
      const risposta = (out.risposta || '').trim();
      if (risposta) {
        storia.push({ role: 'model', parts: [{ text: risposta }] });
        bolla(false, risposta);
        say(risposta.split('\n').filter(r => !/^\s*IT:/.test(r)).join(' '), { voice: 'M' });
        record(true);
      }
      stato.textContent = '';
    } catch (e) {
      stato.textContent = 'Non ha funzionato: ' + erroreIA(e);
    } finally { occupata = false; }
  }

  const mic = $(`<button type="button" class="mic-grande" aria-label="Parla con Oliver">${ic('mic')}</button>`);
  mic.onclick = async () => {
    if (ferma) {
      const audio = ferma();
      ferma = null;
      mic.classList.remove('on');
      mic.innerHTML = ic('mic');
      stato.textContent = '';
      if (audio) manda({ audio }); else toast('Troppo breve: parla e poi tocca di nuovo.');
      return;
    }
    if (!chiaveIA()) return chiedi();
    if (occupata) return;
    stopSpeech();
    try {
      ferma = await registratore();
      mic.classList.add('on');
      mic.innerHTML = ic('stop');
      stato.textContent = 'Ti ascolto… tocca di nuovo per inviare.';
    } catch { toast('Microfono non disponibile: scrivi qui sotto.'); }
  };
  const riga = $(`<div class="row"><input class="field grow" lang="en" placeholder="…oppure scrivi qui" enterkeyhint="send" aria-label="Messaggio"><button class="btn primary" type="button" aria-label="Invia">${ic('send')}</button></div>`);
  const inp = riga.querySelector('input');
  const invia = () => { const t = inp.value.trim(); if (t && !occupata) { inp.value = ''; manda({ testo: t }); } };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); invia(); } };
  riga.querySelector('button').onclick = invia;
  const avvio = $(`<button type="button" class="btn block">${ic('chat')} Comincia tu, Oliver</button>`);
  avvio.onclick = () => manda({});
  c.append(stato, mic, riga, avvio);

  const chiaveBox = $('<div></div>');
  c.appendChild(chiaveBox);
  function chiedi(dopo) {
    chiaveBox.innerHTML = '';
    chiaveBox.appendChild(schedaChiave(() => { chiaveBox.innerHTML = ''; dopo && dopo(); }));
    chiaveBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  if (!chiaveIA()) chiaveBox.appendChild(schedaChiave(() => { chiaveBox.innerHTML = ''; }));
}
