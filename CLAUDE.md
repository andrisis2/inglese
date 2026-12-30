# English — da zero al B2: istruzioni per Claude

App PWA per imparare l'inglese (utente italiano, da zero al B2 in un anno). Sorella dell'app del russo
(`andrisis2/russo`), ma con dati e codice separati.

**Leggi `STATO.md`**: dice a che punto sono le lezioni. L'utente scrive in italiano: rispondi in italiano.

## Git e pubblicazione
- Crea i rami sempre da `origin/main` (`git fetch origin` prima).
- GitHub Pages pubblica `main`. L'utente vuole che le modifiche vengano **pubblicate senza chiedere
  conferma** (come per il russo): PR e squash-merge su `main`, poi comunica solo l'esito.

## Contenuti del corso
- Si modifica `corso/sNN.txt` (formato: `corso/FORMATO.md`, programma: `corso/PROGRAMMA.md`), poi
  `python3 scripts/build.py` e si sistemano **tutti** gli avvisi. Si committano sorgenti, `data/` e
  `corso/ipa.tsv`.
- Per le parole nuove conviene il dizionario ipa-dict `en_UK.txt` (variabile `IPA_DICT`); senza, si usa
  `espeak-ng`. Controllare le pronunce nuove: le correzioni vanno in `corso/ipa_manuale.tsv`.
- Ogni parola si introduce una volta sola; gli id di frasi, esercizi e traduzioni nascono dal testo
  (cambiarli azzera il ripasso dell'utente).
- Inglese britannico, segnalando le principali differenze americane.

## App
- File senza librerie né build, caricati in quest'ordine: `disegni.js`, `giro.js`, `app.js`, `casa.js`,
  `pratica.js`, `cultura.js`, `tutor.js`, `avvio.js` (`app.css` per lo stile). Frasario, letture, modi di
  dire ecc. stanno in `contenuti/` (stesso build del corso).
- Cambiando i file dell'app si alza il numero in `CACHE` di `sw.js`; un file nuovo va aggiunto a `SHELL`.
- Illustrazioni originali in SVG (mai personaggi o marchi altrui): Oliver è il tutor dell'app (il ritratto viene dalla
  copertina fornita dall'utente).

## Trappole
- Il dominio `andrisis2.github.io` è condiviso con altre app: `localStorage` solo con prefisso `eng_`,
  cache del service worker solo con prefisso `inglese-`, mai toccare il service worker di altre app.
- `data/*.json` sono generati: non modificarli a mano.
- Prima di pubblicare prova l'app in un browser (server locale + Playwright, schermo da telefono):
  nessun errore in console.
