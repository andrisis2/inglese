"""Pronuncia IPA britannica per le parole del corso.

Ordine delle fonti:
  1. corso/ipa_manuale.tsv  correzioni scritte a mano (vincono sempre);
  2. corso/ipa.tsv          cache versionata, così il corso si ricostruisce
                            anche senza dizionari installati;
  3. ipa-dict (en_UK)       file indicato da IPA_DICT
                            (github.com/open-dict-data/ipa-dict, licenza MIT);
  4. espeak-ng -v en-gb     per le parole che il dizionario non ha.

Le trascrizioni dei punti 3 e 4 vengono normalizzate alla notazione dei
dizionari per studenti: /r/ e /e/ semplici, accento davanti alla sillaba,
niente accento sui monosillabi.
"""
import os
import re
import shutil
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'corso', 'ipa.tsv')
MANUALE = os.path.join(ROOT, 'corso', 'ipa_manuale.tsv')

VOCALI = set('aeiouæɑɒʌɔəɜɪʊ')
ATTACCHI = {
    'p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h', 'm', 'n', 'l', 'r', 'w', 'j',
    'tʃ', 'dʒ',
    'pl', 'pr', 'bl', 'br', 'tr', 'dr', 'kl', 'kr', 'ɡl', 'ɡr', 'fl', 'fr', 'θr', 'ʃr', 'sp', 'st', 'sk', 'sm', 'sn',
    'sl', 'sf', 'sw', 'tw', 'dw', 'kw', 'ɡw', 'θw', 'pj', 'bj', 'tj', 'dj', 'kj', 'ɡj', 'fj', 'vj', 'mj', 'nj', 'lj',
    'hj', 'sj', 'spl', 'spr', 'str', 'skr', 'skw', 'stj', 'spj', 'skj',
}


def _leggi_tsv(path, fonti=None):
    out = {}
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            for riga in f:
                riga = riga.rstrip('\n')
                if not riga or riga.startswith('#'):
                    continue
                campi = riga.split('\t')
                if len(campi) >= 2:
                    out[campi[0]] = campi[1]
                    if fonti is not None and len(campi) > 2:
                        fonti[campi[0]] = campi[2]
    return out


def _unita(s):
    """Spezza la trascrizione in unità: affricate intere, il resto lettera per lettera."""
    out, i = [], 0
    while i < len(s):
        if s[i:i + 2] in ('tʃ', 'dʒ'):
            out.append(s[i:i + 2])
            i += 2
        else:
            out.append(s[i])
            i += 1
    return out


def sposta_accenti(s):
    """L'accento passa dalla vocale all'inizio della sillaba: kˈʌm → ˈkʌm."""
    u = _unita(s)
    i = 0
    while i < len(u):
        if u[i] in ('ˈ', 'ˌ'):
            j = i - 1
            gruppo = []
            while j >= 0 and u[j] not in VOCALI and u[j] not in ('ː', 'ˈ', 'ˌ', ' '):
                gruppo.insert(0, u[j])
                j -= 1
            inizio_parola = j < 0 or u[j] == ' '
            for k in range(len(gruppo) + 1):
                coda = ''.join(gruppo[k:])
                if inizio_parola or coda in ATTACCHI or not coda:
                    if coda:
                        mark = u.pop(i)
                        u.insert(j + 1 + k, mark)
                    break
        i += 1
    return ''.join(u)


def _sillabe(s):
    return len(re.findall(r'[aeiouæɑɒʌɔəɜɪʊ]+ː?', s))


def normalizza(s):
    s = s.strip().strip('/')
    s = s.replace('ɹ', 'r').replace('ɐ', 'ə').replace('ᵻ', 'ɪ').replace('ɛ', 'e').replace('g', 'ɡ')
    s = re.sub(r'a(?![ɪʊ])', 'æ', s)
    s = s.replace('iə', 'ɪə').replace('ɪɪə', 'ɪə')
    s = sposta_accenti(s)
    if _sillabe(s) <= 1:
        s = s.replace('ˈ', '').replace('ˌ', '')
    return s


class Ipa:
    def __init__(self):
        self.manuale = _leggi_tsv(MANUALE)
        self.fonti = {}
        self.cache = _leggi_tsv(CACHE, self.fonti)
        self.nuove = False
        self.mancanti = set()
        self._dizionario = None
        self._espeak = shutil.which('espeak-ng')

    def _diz(self):
        if self._dizionario is None:
            self._dizionario = {}
            path = os.environ.get('IPA_DICT', '')
            if path and os.path.exists(path):
                with open(path, encoding='utf-8') as f:
                    for riga in f:
                        campi = riga.rstrip('\n').split('\t')
                        if len(campi) == 2:
                            prima = campi[1].split(',')[0]
                            self._dizionario.setdefault(campi[0], prima)
        return self._dizionario

    def parola(self, w):
        """IPA di una parola sola (senza spazi), o '' se non si trova."""
        chiave = w.replace('’', "'")
        for k in (chiave, chiave.lower()):
            if k in self.manuale:
                return self.manuale[k]
        for k in (chiave, chiave.lower()):
            if k in self.cache:
                return self.cache[k]
        d = self._diz()
        val = d.get(chiave) or d.get(chiave.lower())
        fonte = 'dizionario'
        if val:
            out = normalizza(val)
        elif self._espeak:
            fonte = 'espeak'
            r = subprocess.run([self._espeak, '-v', 'en-gb', '--ipa', '-q', chiave],
                               capture_output=True, text=True, timeout=20)
            out = normalizza(' '.join(r.stdout.split()))
        else:
            out = ''
        if out:
            self.cache[chiave] = out
            self.fonti[chiave] = fonte
            self.nuove = True
        else:
            self.mancanti.add(chiave)
        return out

    def frase(self, testo):
        """IPA di un'espressione di più parole (ogni parola per conto suo)."""
        t = testo.replace('’', "'")
        for k in (t, t.lower()):
            if k in self.manuale:
                return self.manuale[k]
        pezzi = [p for p in re.split(r"[^A-Za-z'\-.]+", t) if p.strip('.')]
        out = []
        for p in pezzi:
            p = p.strip('.')
            x = self.parola(p)
            if not x:
                return ''
            out.append(x.split(',')[0])
        return ' '.join(out)

    def salva_cache(self):
        if not self.nuove:
            return
        with open(CACHE, 'w', encoding='utf-8') as f:
            f.write('# generato da scripts/ipa.py (ipa-dict en_UK, MIT; espeak-ng). Le correzioni vanno in ipa_manuale.tsv\n')
            for k in sorted(self.cache):
                f.write(f'{k}\t{self.cache[k]}\t{self.fonti.get(k, "")}\n')
