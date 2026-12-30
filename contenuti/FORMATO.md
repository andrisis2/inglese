# Contenuti fuori dal corso

Frasario, modi di dire, proverbi, curiosità, «parole gemelle» e letture. Si modificano i `.txt` di
questa cartella e si ricostruisce con `python3 scripts/build.py`, che crea `data/cultura.json`
(generato: non si tocca a mano). Come per il corso, il build deve finire **senza avvisi**.

Ogni parola inglese di questi testi si tocca nell'app per vederne la traduzione: se manca dal corso e
dal glossario, il build lo segnala e la si aggiunge a `glossario.txt` (`inglese = italiano`).

Le righe vuote e quelle che iniziano con `#` (ma non `##`) sono commenti.

| File | Formato |
|---|---|
| `frasario.txt` | `## Categoria \| motivo \| colore`, poi una frase per riga: `english = italiano` |
| `modi.txt` | `idiom = significato \| esempio inglese = traduzione` |
| `proverbi.txt` | `proverbio inglese = proverbio italiano` |
| `curiosita.txt` | `frase inglese = traduzione` |
| `trucchi.txt` | `## Titolo \| colore`, `nota: spiegazione`, poi coppie `english = italiano` |
| `letture.txt` | `## Title \| A1-B2 \| Titolo`, righe `english = italiano`, domande `? question = giusta \| sbagliata \| sbagliata` |

- **colore**: `g1`…`g9` (i colori delle icone, in `app.css`).
- **motivo**: uno dei disegni di `disegni.js` (`teiera`, `cartelli`, `cabina`, `bigben`, `bus`,
  `detective`, `corona`, `ombrello`, `ponte`, `tazze`, `valigia`, `stonehenge`, `pioggia`, `orologio`,
  `remi`, `freccette`, `piuma`, `fumetti`, `cassetta`, `bulldog`, `cartoline`, `bussola`, `leone`, `abc`).
- Gli id del frasario e delle letture nascono dal testo inglese: cambiare una frase o un titolo
  azzera il suo ripasso o il segno di «letta».
- Inglese britannico. Nessun testo preso da libri o canzoni: le letture sono originali.
