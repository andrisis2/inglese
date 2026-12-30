# Stato del progetto

## Coordinate
- **Repo:** https://github.com/andrisis2/inglese
- **App live (GitHub Pages, ramo `main`):** https://andrisis2.github.io/inglese/

## Cosa c'è
- App completa (25/12/2026) con la grafica nuova del 26/12/2026: scena di Londra che cambia con l'ora, il meteo
  e la stagione; campagna sullo sfondo; il **Grand Tour** (mappa e 13 cartoline, una tappa per modulo); copertina
  d’avvio «English with Oliver»; **Oliver**, il tutor (IA con la chiave gratuita di Google Gemini dell’utente).
- Sezioni: ripasso, i miei esercizi, traduci tu, Oliver, progressi (grado, passaporto, traguardi); Pratica
  (flashcard, scrittura, frasi, verbi, numeri e ore, palestra, giochi, errori) e Teoria (vocabolario, lezioni,
  pronuncia, dialoghi, frasario, letture e cultura, modi di dire, falsi amici).
- Programma dei 365 giorni: `corso/PROGRAMMA.md` (titoli di tutti i giorni).
- Contenuti extra: `corso/suoni.txt` (pronuncia), `corso/verbi.txt` (irregolari), `corso/falsi_amici.txt`;
  in `contenuti/` frasario (15 categorie), modi di dire, proverbi, curiosità, parole gemelle e 16 letture
  (formato: `contenuti/FORMATO.md`).

## File dell'app (caricati in quest'ordine, senza librerie)
| File | Cosa fa |
|---|---|
| `disegni.js` | illustrazioni SVG: scena di Londra, campagna, motivi, rosa Tudor, scena del tè |
| `giro.js` | le 13 tappe del Grand Tour, le cartoline e la mappa della Gran Bretagna |
| `app.js` | memoria, voce, ripasso, esercizi, corso, giorni, vocabolario, progressi, impostazioni |
| `casa.js` | la home: scena, grado, carta di oggi, tappa, «Oggi per te», schede |
| `pratica.js` | flashcard, scrittura, frasi, numeri e ore, palestra, giochi, miei esercizi, traduci tu |
| `cultura.js` | dialoghi, frasario, letture e cultura, modi di dire |
| `tutor.js` | Oliver (Gemini) e la correzione dei testi |
| `avvio.js` | copertina, service worker, caricamento |

- `arte/copertina.jpg` (copertina «English with Oliver», fornita dall’utente il 30/12/2026) → `node arte/rendi.js` →
  `splash.jpg`, `splash-ios/` e il ritratto `oliver.jpg`. `arte/copertina.py` e `.svg` sono la copertina precedente, non più usata.
- `arte/icona.py` → `arte/icona.svg` → `node arte/icona.js` → `icons/` (l’icona: il bulldog Biscuit nella tazza).
- `fonts/`: Inter, Libre Caslon e Baloo 2 (licenze OFL accanto).
- Cambiando un file dell'app si alza il numero in `CACHE` di `sw.js`; un file nuovo va aggiunto anche a `SHELL`.

## Lezioni scritte
| Settimane | Giorni | Livello |
|---|---|---|
| 1-4 (modulo 1) | 1-28 | A1 |
| 5-8 (modulo 2) | 29-56 | A1 |
| 9-12 (modulo 3) | 57-84 | A2 |
| 13-16 (modulo 4) | 85-112 | A2 |
| 17-20 (modulo 5) | 113-140 | A2 |
| 21-24 (modulo 6) | 141-168 | B1 |
| 25-28 (modulo 7) | 169-196 | B1 |
| 29-32 (modulo 8) | 197-224 | B1 |
| 33-36 (modulo 9) | 225-252 | B1 |
| 37-40 (modulo 10) | 253-280 | B2 |
| 41-44 (modulo 11) | 281-308 | B2 |
| 45-48 (modulo 12) | 309-336 | B2 |
| 49-52 (modulo 13) | 337-365 | B2 |

**Il corso è completo (25/12/2026):** tutti i 365 giorni sono scritti, con il test del modulo 13 (giorno 364) e l’esame finale (giorno 365).
Da qui in poi le modifiche sono correzioni e miglioramenti: si cambia il sorgente in `corso/sNN.txt` e si ricostruisce.
Un verbo irregolare nuovo va aggiunto sia a `corso/verbi.txt` (la tabella dell’app) sia a `IRREGOLARI` in `scripts/build.py`.
L'obiettivo di ogni settimana è `python3 scripts/build.py --parole` con **0 avvisi** e nessuna parola «non ancora insegnata».
Il build controlla anche l'ordine della grammatica: `going to`, comparativi, `should`, `have to`, present perfect (dal giorno 85),
relative (dal 110), past continuous (113), primo condizionale (117), passivo, condizionali, `wish`, past perfect… non devono comparire prima della lezione che li spiega (`CANCELLI` e `CANCELLI_FRASI` in `scripts/build.py`).

## Dove sta cosa nell'app
- Dati: `data/indice.json` (tutti i giorni), `data/mNN.json` (un file per modulo scritto), `data/extra.json`,
  `data/cultura.json`.
- Sul telefono, in `localStorage` con prefisso `eng_`: `eng_course_v1` (giorno, passi, test), `eng_srs_v1`
  (ripetizione dilazionata), `eng_settings_v1`, `eng_activity_v1`, `eng_streak_v1`, `eng_errors_v1`,
  `eng_writing_v1`, `eng_saved_v1` (parole aggiunte al ripasso), `eng_sess_v1` (sessioni a metà), `eng_xp_v1`,
  `eng_records_v1` (primati dei giochi), `eng_flash_v1`, `eng_tab_v1`, `eng_read_v1` (letture fatte),
  `eng_gemini_key` (mai nei backup), `eng_tutor_memoria`, `eng_tutor_conf`.
- Risposte scritte (`norm()` e `isCorrect()` in `app.js`): maiuscole e punteggiatura non contano, le contrazioni
  valgono come la forma lunga; `’s` e `’d` si leggono «is/would» oppure «has/had» secondo la parola che segue.
- Passi del giorno: `stepsOf()` in `app.js`; il giorno è «fatto» con lezione, parole, dialogo, frasi,
  esercizi e traduci (parla, scrivi e «fuori dall'app» sono consigliati).
- Tipi di domanda: `RENDER` in `app.js` (più `mo`, `md`, `mt`, `ml`, `ts` in `pratica.js`); gli esercizi dei
  sorgenti hanno `t` = `s` scelta, `w` scrittura, `c` ricomporre, `a` ascolto, `d` dettato, `e` correggi
  l'errore, `p` suoni simili.
