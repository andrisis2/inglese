# Formato dei sorgenti del corso

Una settimana per file: `corso/s01.txt` … `corso/s52.txt`. Si costruisce con:

```
python3 scripts/build.py            # crea data/*.json e stampa gli avvisi
python3 scripts/build.py --parole   # elenca anche le parole usate ma non ancora insegnate
```

La pronuncia delle parole nuove viene dalla cache `corso/ipa.tsv`; per le parole
che non ci sono ancora si usa il dizionario ipa-dict (variabile `IPA_DICT`) o
`espeak-ng` (vedi `scripts/ipa.py`). Le correzioni vanno in `corso/ipa_manuale.tsv`.

## Struttura di una settimana

```
# Settimana 1 | Ciao, piacere!

## Giorno 1 | Hello! Salutare e dire il proprio nome
obiettivo: Una frase che dice cosa saprai fare alla fine.
breve: Un punto chiave (va nel riepilogo della settimana). Anche più righe.
extra: (facoltativo) attività fuori dall'app per oggi.

### Lezione
Markdown in italiano: **grassetto**, *corsivo*, elenchi «- » o «1. », tabelle «|»,
riquadri «> », sottotitoli «#### ». Una riga «---» divide le pagine.
L'inglese va tra apici rovesciati: `I'm Marco` — si tocca e si sente.

### Parole
hello = ciao, salve [espr] | Hello, I'm Anna. = Ciao, sono Anna.
go = andare [v; went, gone] | I go home. = Vado a casa.
bus /bʌs/ = autobus [n] | The bus is here. = L'autobus è qui.

### Dialogo | At the school | A scuola
Anna: Hello! I'm Anna. = Ciao! Sono Anna.

### Domande
? Come si chiama la ragazza? {Anna | Marta | Maria}

### Frasi
Nice to meet you. = Piacere di conoscerti. // nota facoltativa

### Esercizi
? I ___ Marco. {am | is | are} = Io sono Marco. // spiegazione
> Scrivi «ciao» (informale) → Hi / Hello
~ What is your name? = Come ti chiami?
@ My name is Paul. → Come si chiama? {Paul | Anna | Marco}
% Nice to meet you. = Piacere di conoscerti.
! I have 20 years. → I am 20. = Ho 20 anni. // spiegazione dell'errore
& ship | sheep

### Traduci
Hello, I'm Anna. | Hi, I'm Anna. = Ciao, sono Anna. // nota

### Parla
- Saluta e di' il tuo nome. → Hello! I'm Marco.

### Scrivi
Scrivi due frasi per presentarti.
modello: Hello! My name is Sara. Nice to meet you.
controlla: Hai scritto «I» maiuscolo?

### Glossario
tea = tè
```

## Le regole

- **Parole**: `inglese [/ipa/] = italiano [tipo; nota] | esempio = traduzione`.
  Tipi: `n v agg avv prep pron det num cong inter espr phr nome`. La pronuncia
  si mette a mano solo se quella automatica è sbagliata. Una parola (con lo
  stesso tipo) si introduce **una volta sola** in tutto il corso. Per i verbi
  irregolari e i plurali strani, la nota: `[v; went, gone]`; per la forma
  americana `[n; in America: color]` (così è accettata anche quella).
- **Dialogo**: `Nome: battuta = traduzione`, 8-14 righe. L'app lo fa prima
  **solo ascoltare** (con le domande), poi leggere.
- **Frasi**: le frasi chiave del giorno.
- **Esercizi**:
  - `?` scelta multipla (la prima è quella giusta; `___` viene riempito);
    se c'è `= traduzione` la domanda è una frase inglese e viene controllata
    (tra parentesi si possono mettere aiuti in italiano, che non si controllano);
  - `>` risposta scritta (alternative con ` / `);
  - `~` frase da ricomporre (una sola soluzione: attenzione agli avverbi);
  - `@` ascolto: frase sentita → domanda → risposte;
  - `%` dettato;
  - `!` trova e correggi l'errore (gli errori tipici degli italiani!);
  - `&` suoni simili: si sente una parola e si sceglie quale.
- Nelle risposte scritte l'app considera uguali forme lunghe e contratte
  (`I am` = `I'm`), e ignora maiuscole e punteggiatura.
- **Traduci**: dall'italiano all'inglese, solo con parole e grammatica già
  spiegate. L'italiano deve togliere i dubbi: «(a un amico)», «(a più persone)».
- **Parla**: `- consegna → risposta modello`.
- **Scrivi**: la consegna, `modello:` (una o più righe), `controlla:` (le cose
  da verificare da soli). Nell'app c'è anche «Copia per farlo correggere».
- **Glossario**: parole che compaiono nei testi ma non si studiano (parole
  «passive»): al tocco si vede la traduzione.
- Il **7° giorno** ha `### Lettura | Titolo | Titolo italiano` (righe
  `inglese = italiano`), `### Domande` (almeno 4), e se serve `Scrivi`/`Parla`.
  Il riepilogo e i test si generano da soli; il 28°, 56°… giorno aggiungono il
  test del modulo, il 365° l'esame finale.

Gli id di frasi, esercizi e traduzioni nascono dal testo: cambiare una frase ne
azzera il ripasso.

## Controlli dello script

- parole non ancora insegnate (né in glossario) nei testi inglesi;
- forme usate prima della lezione che le spiega (`does`/`don't` prima del
  giorno 25, `can` prima del 31, `would` prima del 34, `was` prima del 50,
  passati irregolari prima del 57, `will` prima del 66, `should` prima dell'80…);
- parole introdotte due volte, frasi ripetute, sezioni mancanti o troppo corte,
  esercizi scritti male.

L'obiettivo è **zero avvisi**.
