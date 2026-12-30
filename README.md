# English — da zero al B2

App web (PWA) per chi parla italiano e vuole imparare l'inglese da zero fino al livello **B2** in un anno.
Funziona anche senza rete e si installa sul telefono come un'app.

**App:** https://andrisis2.github.io/inglese/

## Come installarla sul telefono
- **Android (Chrome):** apri l'indirizzo, menu ⋮ → **Installa app** (o «Aggiungi a schermata Home»).
- **iPhone (Safari):** apri l'indirizzo, tasto **Condividi** → **Aggiungi alla schermata Home**.

## Il corso in 365 giorni
13 moduli di 4 settimane: A1 (giorni 1-56), A2 (57-140), B1 (141-252), B2 (253-364) e l'esame il giorno 365.
Il programma completo è in [`corso/PROGRAMMA.md`](corso/PROGRAMMA.md); a che punto sono le lezioni in [`STATO.md`](STATO.md).

Ogni giorno:
1. **Ripasso** delle cose in scadenza (ripetizione dilazionata: dopo 1, 3, 7, 16, 35… giorni);
2. **Lezione** in italiano, con i tipici errori di chi parla italiano;
3. **Parole nuove** con pronuncia (simboli IPA e voce) ed esempi;
4. **Dialogo**: prima si ascolta senza testo, poi si legge e si traduce al tocco;
5. **Frasi** da ripetere ad alta voce, con controllo al microfono;
6. **Esercizi**: scelta, scrittura, ascolto, dettato, frasi da ricomporre, errori da correggere, suoni simili;
7. **Traduci** dall'italiano;
8. **Parla** (rispondere a voce, recitare il dialogo) e **Scrivi** (con un modello e la correzione tramite un'AI);
9. **Fuori dall'app**: 30 minuti di inglese vero, con un suggerimento diverso ogni giorno.

Il 7° giorno si ripassa (riepilogo, lettura, test), ogni 4 settimane c'è il test del modulo.

Si viaggia: le tappe del **Grand Tour** (da Dover a Londra, una per modulo) con mappa e cartoline, e il
passaporto coi timbri.

In più: flashcard, dettati, numeri e ore, palestra di grammatica, giochi, «I miei esercizi», «Traduci tu»,
vocabolario, pronuncia dei suoni difficili (con quiz «quale senti?»), verbi irregolari, falsi amici,
grammatica, dialoghi, frasario, letture graduate, curiosità britanniche, modi di dire e proverbi, errori da
rivedere, progressi e traguardi, promemoria nel calendario, esporta/importa.

C'è anche **Oliver**, un tutor con cui parlare o scrivere in inglese: usa l'intelligenza artificiale Gemini di
Google con la chiave gratuita di chi la usa (ciò che si dice a Oliver viene inviato a Google).

## Quanto tempo serve
Per arrivare al B2 servono circa 500-600 ore: **un'ora e mezza al giorno** (50-60 minuti nell'app e 30 di
inglese vero fuori). Con meno tempo il corso funziona lo stesso, ma ci vuole più di un anno.

## I dati
I progressi restano sul telefono (nessun account, nessun server). Dalle Impostazioni si possono esportare.

## Per chi modifica i contenuti
Le lezioni si scrivono in `corso/sNN.txt` (una settimana per file, formato in [`corso/FORMATO.md`](corso/FORMATO.md)),
frasario e letture in `contenuti/` (formato in [`contenuti/FORMATO.md`](contenuti/FORMATO.md)).
Poi:

```
python3 scripts/build.py            # crea data/*.json e controlla tutto
python3 scripts/build.py --parole   # elenca le parole usate prima di essere insegnate
```

Lo script controlla che ogni testo usi solo parole e grammatica già spiegate, che nessuna parola sia
introdotta due volte e che ogni giorno sia completo.

## Fonti
- Pronunce: [ipa-dict](https://github.com/open-dict-data/ipa-dict) (MIT) e [espeak-ng](https://github.com/espeak-ng/espeak-ng).
- Livelli del lessico: *The CEFR-J Wordlist* (Tono Lab, Tokyo University of Foreign Studies), usata come riferimento.
- Caratteri: Inter, Libre Caslon e Baloo 2 (OFL). Voce e riconoscimento vocale: quelli del telefono.
- Confine della mappa: Natural Earth (dominio pubblico), tramite world-atlas.
