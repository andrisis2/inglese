#!/usr/bin/env python3
"""Costruisce i dati dell'app (data/*.json) dai sorgenti in corso/.

Uso:
  python3 scripts/build.py              costruisce e stampa gli avvisi
  python3 scripts/build.py --parole     stampa anche, giorno per giorno, le
                                        parole usate nei testi ma non ancora
                                        insegnate né in glossario
  IPA_DICT=.../en_UK.txt python3 scripts/build.py
                                        usa il dizionario ipa-dict per le
                                        parole nuove (vedi scripts/ipa.py)

Il formato dei sorgenti è descritto in corso/FORMATO.md.
"""
import json
import os
import re
import sys
import unicodedata
from collections import OrderedDict, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ipa import Ipa  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'corso')
OUT = os.path.join(ROOT, 'data')

TIPI = {'n', 'v', 'agg', 'avv', 'prep', 'pron', 'det', 'num', 'cong', 'inter', 'espr', 'phr', 'nome'}

# Nomi di persona, di luogo e simili: si possono usare sempre.
NOMI = set("""
jo lea raj tommaso ferri meg chris rob rita clare ann pietro tuscany britain kim lucca
anna marco sara sarah tom emma paolo giulia luca john mary peter james sophie lucy david kate ben alice jack olivia harry
chloe sam laura paul mark julia andrea elena francesco chiara davide martina simone giorgio lisa mike nick amy dan
rose george william charlotte daniel lily max oliver ruby leo mia noah ella oscar grace ahmed priya carlos yuki
paola roberto stefano francesca sofia giovanni alessandro valentina federico silvia matteo nina eva marta rosa luigi nico browns
brown smith jones taylor wilson evans green white black
rossi bianchi conti verdi hans carlos yuki kat cate tim ted joan jon schmidt smyth
london rome milan york manchester oxford cambridge brighton bristol liverpool edinburgh glasgow dublin
naples turin venice florence bologna palermo verona bari cardiff kent florida olga lisbon portugal dubai morgan ecuador
england scotland wales ireland italy france spain germany europe america australia canada japan china india brazil
paris madrid berlin tokyo sydney boston
""".split())

# Forme irregolari → forma base (per riconoscere le parole già insegnate)
IRREGOLARI = {}


def _irr(base, *forme):
    for f in forme:
        IRREGOLARI.setdefault(f, []).append(base)


_irr('be', 'am', 'is', 'are', 'was', 'were', 'been', 'being')
_VERBI_IRR = """
have has had having; do does did done doing; go goes went gone going; get gets got gotten getting; say says said;
make made; take took taken; come came; see saw seen; know knew known; think thought; give gave given; find found;
tell told; become became; leave left; feel felt; put; bring brought; begin began begun; keep kept; hold held;
write wrote written; stand stood; hear heard; let; mean meant; set; meet met; run ran; pay paid; sit sat; speak
spoke spoken; lie lay lain; lead led; read; grow grew grown; lose lost; fall fell fallen; send sent; build built;
understand understood; draw drew drawn; break broke broken; spend spent; cut; rise rose risen; drive drove driven;
buy bought; wear wore worn; choose chose chosen; seek sought; throw threw thrown; catch caught; deal dealt; win won;
forget forgot forgotten; sleep slept; eat ate eaten; drink drank drunk; swim swam swum; sing sang sung; ring rang
rung; fly flew flown; blow blew blown; bite bit bitten; hide hid hidden; ride rode ridden; shake shook shaken;
steal stole stolen; swear swore sworn; tear tore torn; wake woke woken; fight fought; teach taught; sell sold;
hang hung; dig dug; stick stuck; strike struck; swing swung; feed fed; bleed bled; breed bred; flee fled; slide
slid; light lit; shoot shot; lend lent; bend bent; burn burnt; learn learnt; dream dreamt; smell smelt; spell spelt;
spill spilt; freeze froze frozen; bear bore born; beat beaten; hit; hurt; cost; shut; quit; fit; split; spread;
forbid forbade forbidden; forgive forgave forgiven; mistake mistook mistaken; overcome overcame; sink sank sunk;
spring sprang sprung; withdraw withdrew withdrawn; spin spun; shrink shrank shrunk; swell swollen; sting stung; arise arose arisen; overtake overtook overtaken; undergo underwent undergone; overhear overheard; mislead misled; broadcast; forecast; stink stank stunk; wind wound; shine shone; show showed shown; sew sewn; sow sown; mow mown;
saw sawn; prove proven; lay laid; bet; burst; cast; knit; thrust; upset; kneel knelt; leap leapt; lean leant;
creep crept; weep wept; sweep swept; kneel; grind ground; wring wrung; cling clung; fling flung; sling slung;
misunderstand misunderstood; rewrite rewrote rewritten; redo redid redone; sublet sublet sublet; oversleep overslept;
unwind unwound; proofread proofread proofread; rebuild rebuilt
"""
for _riga in _VERBI_IRR.split(';'):
    _p = _riga.split()
    if _p:
        _irr(_p[0], *_p[1:])
for _sing, _plur in [('man', 'men'), ('woman', 'women'), ('child', 'children'), ('person', 'people'), ('tooth', 'teeth'),
                     ('foot', 'feet'), ('mouse', 'mice'), ('knife', 'knives'), ('wife', 'wives'), ('life', 'lives'),
                     ('leaf', 'leaves'), ('shelf', 'shelves'), ('half', 'halves'), ('loaf', 'loaves'),
                     ('sheep', 'sheep'), ('fish', 'fish'), ('policeman', 'policemen'), ('grandchild', 'grandchildren')]:
    _irr(_sing, _plur)
for _base, _forme in [('good', ['better', 'best']), ('well', ['better', 'best']), ('bad', ['worse', 'worst']),
                      ('far', ['further', 'farther', 'furthest', 'farthest']), ('much', ['more', 'most']),
                      ('many', ['more', 'most']), ('little', ['less', 'least']), ('old', ['elder', 'eldest'])]:
    _irr(_base, *_forme)

# Forme che presuppongono una grammatica non ancora spiegata: (giorno minimo)
CANCELLI = {"does": 25, "don't": 25, "doesn't": 25, 'can': 31, "can't": 31, 'cannot': 31, 'would': 34,
            'some': 37, 'any': 37,
            'was': 50, 'were': 50, "wasn't": 50, "weren't": 50, 'did': 55, "didn't": 55, 'will': 66, "won't": 66,
            'should': 80, "shouldn't": 80, 'must': 82, "mustn't": 82}
# Strutture di più parole da non usare prima della lezione che le spiega
_PART = (r"(?:been|gone|seen|done|made|eaten|had|read|met|written|taken|given|come|become|found|forgotten|lost|won|"
         r"sold|bought|heard|left|paid|said|sent|spent|told|thought|understood|brought|begun|broken|chosen|drunk|"
         r"driven|flown|grown|known|ridden|run|sung|swum|worn|[a-z]{2,}ed)")
# Formule di cortesia che si imparano a memoria prima del secondo condizionale (lettere ed e-mail)
RE_FORMULE = re.compile(r"(?i)\b(?:I|we)(?:'d| would)\s+(?:be\s+(?:very\s+)?grateful|appreciate\s+it)\s+if\b")
CANCELLI_FRASI = [
    (re.compile(r"\b[Gg]oing\s+to\s+(?!the\b|a\b|an\b|my\b|your\b|his\b|her\b|our\b|their\b|work\b|school\b|bed\b|"
                r"university\b|church\b|[A-Z])[a-z]+"), 64, '«going to» per il futuro'),
    (re.compile(r"(?i)(?:\b(?:have|has)|'ve|\bhaven't|\bhasn't)\s+(?:(?:never|ever|already|just|not)\s+)?" + _PART + r"\b"),
     85, 'present perfect'),
    (re.compile(r"(?i)'s\s+(?:(?:never|ever|already|just|not)\s+)?(?:been|gone)\b"), 85, 'present perfect'),
    (re.compile(r"(?i)\b(?:have|has|having|had)\s+to\b"), 81, '«have to»'),
    (re.compile(r"(?i)\b(?:than|bigger|smaller|cheaper|older|younger|better|worse|taller|longer|shorter|faster|nicer|"
                r"easier|warmer|colder|hotter|larger|quieter|busier|happier)\b"), 71, 'comparativo'),
    (re.compile(r"(?i)\bthe\s+(?:most\s+[a-z]+|best|worst|[a-z]+iest|biggest|largest|oldest|youngest|newest|cheapest|"
                r"nicest|smallest|tallest|longest|fastest)\b"), 72, 'superlativo'),
    (re.compile(r"(?i)\btoo\s+(?:small|big|old|young|hot|cold|expensive|late|long|short|tired|busy|noisy|far|difficult|"
                r"easy|heavy|tight|loose)\b"), 75, '«too» + aggettivo'),
    (re.compile(r"(?i)\b(?:a|an|the)\s+[a-z]+\s+(?:who|which)\b"), 110, 'frase relativa'),
    # (?-i:…) = sensibile alle maiuscole
    (re.compile(r"(?i)\b(?:was|were|wasn't|weren't)\s+(?:not\s+)?(?!(?:interesting|boring|exciting|relaxing|tiring|"
                r"amazing|surprising|worrying|nothing|something|anything|everything|morning|evening|building|king|ring)\b)"
                r"[a-z]{2,}ing\b"), 113, 'past continuous'),
    (re.compile(r"(?i)\bif\b[^.?!\"]*?(?:\bwill\b|'ll\b|\bwon't\b)|(?:\bwill\b|'ll\b|\bwon't\b)[^.?!\"]*?\bif\b"),
     117, 'primo periodo ipotetico'),
    (re.compile(r"(?i)\b(?:ought\s+to|had\s+better)\b|'d\s+better\b"), 125, '«ought to / had better»'),
    (re.compile(r"(?i)\b(?:so|neither|nor)\s+(?:do|did|am|can|have|was|will|would)\s+(?:I|he|she|we|they)\b"),
     132, '«so do I / neither do I»'),
    (re.compile(r"(?i)(?:\b(?:have|has)|'ve|'s|\bhaven't|\bhasn't)\s+been\s+[a-z]+ing\b"), 141, 'present perfect continuous'),
    (re.compile(r"(?i)\bused\s+to\b"), 148, '«used to»'),
    (re.compile(r"(?-i:\bmight\b|\bMight\b|\bmay\b)"), 156, '«may / might»'),
    (re.compile(r"(?i)(?:\bwill\b|'ll\b|\bwon't\b)\s+(?:probably\s+|definitely\s+)?be\s+(?!(?:interesting|boring|"
                r"exciting|relaxing|tiring|amazing|nothing|something|anything|everything|morning|evening)\b)[a-z]{2,}ing\b"),
     158, 'future continuous'),
    (re.compile(r"(?i)(?:\bwill\b|'ll\b|\bwon't\b)\s+have\s+(?:been|gone|done|seen|made|taken|left|got|finished|"
                r"[a-z]{3,}ed)\b"), 159, 'future perfect'),
    (re.compile(r"(?i)(?:\bhad\b|\bhadn't\b)\s+(?:(?:already|never|just|not)\s+)?(?:been|gone|done|seen|eaten|taken|"
                r"given|made|left|finished|forgotten|bought|lost|found|met|heard|told|started|arrived|[a-z]{4,}ed)\b"),
     166, 'past perfect'),
    (re.compile(r"(?i)\b(?:am|is|are|was|were|been|being|be)\s+(?:made|built|written|invented|discovered|produced|"
                r"grown|held|spoken|sold|founded|designed|directed|composed|printed|published|painted|taught|chosen|"
                r"delivered|stolen)\b(?!\s+(?:of|from|in\s+[A-Z]))"), 169, 'forma passiva'),
    (re.compile(r"(?i)\bif\b[^.?!\"]*?(?:\bwould\b|'d\b|\bwouldn't\b)|(?:\bwould\b|'d\b|\bwouldn't\b)[^.?!\"]*?\bif\b"),
     184, 'secondo condizionale'),
    (re.compile(r"(?i)\bI\s+wish\b(?!\s+you\b)|\bif\s+only\b"), 254, '«I wish»'),
    (re.compile(r"(?i)(?:\b(?:would|could|should|must|might)\b|\bwouldn't\b|\bshouldn't\b|\bcouldn't\b)\s+have\s+"
                r"(?:been|gone|done|seen|taken|given|made|left|got|[a-z]{3,}ed)\b"), 253, 'condizionale passato'),
]

# Le forme passate vere e proprie (non i plurali come «lives» e «leaves»): quelle che
# sono anche presenti o parole comuni non contano.
PASSATI_IRREGOLARI = {f for _r in _VERBI_IRR.split(';') if _r.split() for f in _r.split()[1:]
                      if not f.endswith('ing')
                      and f != _r.split()[0] + 'ed'                    # «showed» è regolare
                      and not (_r.split()[0].endswith('e') and f == _r.split()[0] + 'd')
                      and f not in ('has', 'does', 'goes', 'gets', 'says', 'read', 'got', 'left', 'put', 'let', 'set', 'cut')}

avvisi = []


def avviso(f, n, msg):
    avvisi.append((os.path.basename(f) if f else '', n or 0, msg))


# ---------------------------------------------------------------------------
# Utilità
# ---------------------------------------------------------------------------
def hash36(s):
    h = 5381
    for ch in s:
        h = ((h << 5) + h + ord(ch)) & 0xFFFFFFFF
    out, digits = '', '0123456789abcdefghijklmnopqrstuvwxyz'
    while True:
        h, r = divmod(h, 36)
        out = digits[r] + out
        if not h:
            return out


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


RE_TOKEN = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+(?:['’][A-Za-z]+)*)*")


def tokens(testo):
    t = re.sub(r'\b[ap]\.m\.', ' ', testo)
    return [x.replace('’', "'") for x in RE_TOKEN.findall(t)]


def espandi(tok):
    """«don't» → do, not; «I'm» → i, am; «Tom's» → tom."""
    t = tok.lower().replace('’', "'")
    if t == "can't":
        return ['can', 'not']
    if t == "won't":
        return ['will', 'not']
    if t == "let's":
        return ['let', 'us']
    if t == 'cannot':
        return ['can', 'not']
    if t.endswith("n't"):
        return [t[:-3], 'not']
    m = re.match(r"^(.*)'(m|re|ve|ll|d|s)$", t)
    if m:
        base, suf = m.groups()
        extra = {'m': 'am', 're': 'are', 've': 'have', 'll': 'will', 'd': 'would'}.get(suf)
        return [base] + ([extra] if extra else [])
    return [t]


# Parole che non sono plurali o forme flesse di altre («his» non viene da «hi»).
NON_FLETTERE = set("""his its this yes is as us has was does goes gets says hers ours yours theirs news always
sometimes perhaps across whose those these thus bus gas plus less unless lens""".split())


def manca_e(radice):
    """«com», «car», «us»: vocale sola + consonante, quindi il verbo base finiva in «e».
    (Se invece finiva in consonante, in «-ing» e «-ed» la raddoppia: hopping, stopped.)"""
    return bool(re.search(r'(^|[^aeiou])[aeiou][^aeiouwxy]$', radice))


def candidati(t):
    """Forme base possibili di una parola flessa."""
    c = [t]
    c += IRREGOLARI.get(t, [])
    if t in NON_FLETTERE:
        return c

    def agg(x):
        if len(x) > 1 and x not in c:
            c.append(x)

    if t.endswith('ies'):
        agg(t[:-3] + 'y')
    if t.endswith('es'):
        agg(t[:-1]); agg(t[:-2])                 # «hates» → hate, poi hat
    if t.endswith('s'):
        agg(t[:-1])
    if t.endswith('ied'):
        agg(t[:-3] + 'y')
    if t.endswith('ed'):
        if manca_e(t[:-2]):
            agg(t[:-1]); agg(t[:-2])
        else:
            agg(t[:-2]); agg(t[:-1])
        if len(t) > 4 and t[-3] == t[-4]:
            agg(t[:-3])
    if t.endswith('ing') and len(t) > 4:
        if manca_e(t[:-3]):
            agg(t[:-3] + 'e'); agg(t[:-3])
        else:
            agg(t[:-3]); agg(t[:-3] + 'e')
        if len(t) > 5 and t[-4] == t[-5]:
            agg(t[:-4])
        if t.endswith('ying'):
            agg(t[:-4] + 'ie')
    for suf, n in (('er', 2), ('est', 3)):
        if t.endswith(suf) and len(t) > n + 2:
            agg(t[:-n]); agg(t[:-(n - 1)])
            if t[:-n].endswith('i'):
                agg(t[:-n - 1] + 'y')
            if len(t) > n + 3 and t[-n - 1] == t[-n - 2]:
                agg(t[:-n - 1])
    return c


# ---------------------------------------------------------------------------
# Lettura dei sorgenti
# ---------------------------------------------------------------------------
RE_SETT = re.compile(r'^#\s*Settimana\s+(\d+)\s*\|\s*(.+?)\s*$')
RE_GIORNO = re.compile(r'^##\s*Giorno\s+(\d+)\s*\|\s*(.+?)\s*$')
RE_SEZ = re.compile(r'^###\s*([A-Za-zÀ-ù ]+?)\s*(?:\|\s*(.+?))?\s*$')


def leggi_settimana(path):
    with open(path, encoding='utf-8') as f:
        righe = f.read().split('\n')
    sett = None
    giorni = []
    g = sez = None
    for n, riga in enumerate(righe, 1):
        m = RE_SETT.match(riga)
        if m:
            sett = (int(m.group(1)), m.group(2))
            continue
        m = RE_GIORNO.match(riga)
        if m:
            g = {'g': int(m.group(1)), 'titolo': m.group(2), 'riga': n, 'breve': [], 'meta': {}, 'sezioni': OrderedDict()}
            giorni.append(g)
            sez = None
            continue
        if g is None:
            if riga.strip():
                avviso(path, n, 'testo prima del primo giorno')
            continue
        m = RE_SEZ.match(riga)
        if m and not riga.startswith('####'):
            sez = m.group(1).strip().lower()
            if sez in g['sezioni']:
                avviso(path, n, f'sezione «{sez}» ripetuta')
            g['sezioni'][sez] = {'arg': m.group(2) or '', 'righe': []}
            continue
        if sez is None:
            if not riga.strip():
                continue
            chiave, _, val = riga.partition(':')
            chiave = chiave.strip().lower()
            if chiave == 'breve':
                g['breve'].append(val.strip())
            elif chiave in ('obiettivo', 'extra'):
                g['meta'][chiave] = val.strip()
            else:
                avviso(path, n, f'riga non riconosciuta: {riga[:60]}')
            continue
        g['sezioni'][sez]['righe'].append((n, riga))
    if sett is None:
        avviso(path, 1, 'manca «# Settimana N | Titolo»')
        sett = (0, '')
    return sett, giorni


def righe_piene(g, nome):
    s = g['sezioni'].get(nome)
    return [(n, r.strip()) for n, r in s['righe'] if r.strip()] if s else []


def separa_nota(s):
    i = s.rfind(' // ')
    return (s[:i].strip(), s[i + 4:].strip()) if i >= 0 else (s.strip(), '')


def separa_it(s):
    i = s.rfind(' = ')
    return (s[:i].strip(), s[i + 3:].strip()) if i >= 0 else (s.strip(), '')


def opzioni(path, n, s):
    m = re.search(r'\{(.*)\}', s)
    if not m:
        avviso(path, n, 'mancano le opzioni {…}')
        return None
    opz = [x.strip() for x in m.group(1).split('|')]
    if len(opz) < 2 or len(set(opz)) != len(opz) or not all(opz):
        avviso(path, n, f'opzioni ripetute o vuote: {opz}')
    return s[:m.start()].strip(), opz, s[m.end():].strip()


def esercizio(path, n, riga):
    tipo, resto = riga[0], riga[1:].strip()
    resto, nota = separa_nota(resto)
    e = None
    if tipo == '?':
        r = opzioni(path, n, resto)
        if not r:
            return None
        q, opz, coda = r
        it = coda[1:].strip() if coda.startswith('=') else ''
        e = {'t': 's', 'q': q, 'ok': opz[0], 'opts': opz[1:], 'it': it}
    elif tipo in '>!':
        sin, sep, dx = resto.partition('→')
        if not sep:
            avviso(path, n, 'manca «→»')
            return None
        dx, it = separa_it(dx.strip())
        ok = [x.strip() for x in dx.split(' / ') if x.strip()]
        if not ok:
            avviso(path, n, 'manca la risposta')
            return None
        e = {'t': 'w' if tipo == '>' else 'e', 'q': sin.strip(), 'ok': ok, 'it': it}
        if tipo == '!' and any(semplice(x) == semplice(sin) for x in ok):
            avviso(path, n, 'la frase «sbagliata» è uguale alla correzione')
        # quando la risposta si distingue solo per la forma (contratta o no),
        # l'app non deve considerare equivalenti le due scritture
        if (tipo == '!' and any(norm_risposta(x) == norm_risposta(sin) for x in ok)) or re.search(r'forma (corta|lunga|contratta)', sin):
            e['strict'] = 1
    elif tipo == '~':
        en, it = separa_it(resto)
        if len(en.split()) < 3:
            avviso(path, n, 'frase da ricomporre troppo corta')
        e = {'t': 'c', 'en': en, 'it': it}
    elif tipo == '%':
        en, it = separa_it(resto)
        e = {'t': 'd', 'en': en, 'it': it}
    elif tipo == '@':
        en, sep, dx = resto.partition('→')
        if not sep:
            avviso(path, n, 'manca «→»')
            return None
        r = opzioni(path, n, dx.strip())
        if not r:
            return None
        q, opz, coda = r
        it = coda[1:].strip() if coda.startswith('=') else ''
        e = {'t': 'a', 'en': en.strip(), 'q': q, 'ok': opz[0], 'opts': opz[1:], 'it': it}
    elif tipo == '&':
        parole = [x.strip() for x in resto.split('|') if x.strip()]
        if len(parole) < 2:
            avviso(path, n, 'coppia di suoni con meno di due parole')
            return None
        e = {'t': 'p', 'opts': parole}
    else:
        avviso(path, n, f'tipo di esercizio sconosciuto: {riga[:40]}')
        return None
    if nota:
        e['nota'] = nota
    e['id'] = 'e:' + hash36(tipo + '|' + resto)
    e['_riga'] = n
    return e


def semplice(s):
    return ' '.join(t.lower() for t in tokens(s))


def norm_risposta(s):
    return ' '.join(x for t in tokens(s) for x in espandi(t))


# ---------------------------------------------------------------------------
# Costruzione di un giorno
# ---------------------------------------------------------------------------
def tipo_giorno(g):
    if g == 365:
        return 'esame'
    if g % 28 == 0:
        return 'modulo'
    if g % 7 == 0:
        return 'ripasso'
    return 'lezione'


RE_PAROLA = re.compile(
    r'^(?P<en>[^=/]+?)(?:\s+/(?P<ipa>[^/]+)/)?\s*=\s*(?P<it>[^\[|]+?)\s*(?:\[(?P<t>[^\]]*)\])?\s*'
    r'(?:\|\s*(?P<ex>.+?)\s*=\s*(?P<exit>.+?))?\s*$')


def parole(path, g, ipa):
    out = []
    for n, riga in righe_piene(g, 'parole'):
        m = RE_PAROLA.match(riga)
        if not m:
            avviso(path, n, f'parola non leggibile: {riga[:60]}')
            continue
        en = m.group('en').strip().replace('’', "'")
        tt = (m.group('t') or '').split(';', 1)
        t = tt[0].strip()
        if t not in TIPI:
            avviso(path, n, f'tipo mancante o sconosciuto per «{en}»: «{t}»')
        nota = tt[1].strip() if len(tt) > 1 else ''
        pron = m.group('ipa') or (ipa.frase(en) if (' ' in en or '-' in en and ipa.parola(en) == '') else ipa.parola(en))
        if ' ' in en:
            pron = ' '.join(x.split(',')[0] for x in pron.split(' ')) if pron else pron
        if not pron:
            avviso(path, n, f'manca la pronuncia di «{en}»')
        p = {'en': en, 'it': m.group('it').strip(), 't': t, 'ipa': pron, '_riga': n}
        if nota:
            p['nota'] = nota
        if m.group('ex'):
            p['ex'] = m.group('ex').strip()
            p['exit'] = m.group('exit').strip()
        else:
            avviso(path, n, f'«{en}» senza frase di esempio')
        out.append(p)
    return out


def righe_testo(path, g, nome, parlanti):
    out = []
    for n, riga in righe_piene(g, nome):
        s = None
        if parlanti:
            m = re.match(r'^([^:=]{1,24}):\s+(.*)$', riga)
            if not m:
                avviso(path, n, 'riga del dialogo senza «Nome:»')
                continue
            s, riga = m.group(1).strip(), m.group(2)
        riga, nota = separa_nota(riga)
        en, it = separa_it(riga)
        if not it:
            avviso(path, n, f'manca la traduzione: {en[:50]}')
        r = {'en': en, 'it': it, '_riga': n}
        if s:
            r['s'] = s
        if nota:
            r['nota'] = nota
        out.append(r)
    return out


def costruisci_giorno(path, sett, g, ipa):
    d = OrderedDict(g=g['g'], w=sett[0], tipo=tipo_giorno(g['g']), titolo=g['titolo'])
    d['obiettivo'] = g['meta'].get('obiettivo', '')
    d['breve'] = g['breve']
    if g['meta'].get('extra'):
        d['extra'] = g['meta']['extra']
    s = g['sezioni']
    if 'lezione' in s:
        d['lezione'] = '\n'.join(r for _, r in s['lezione']['righe']).strip()
    d['parole'] = parole(path, g, ipa)
    for nome, parlanti in (('dialogo', True), ('lettura', False)):
        if nome in s:
            arg = [x.strip() for x in s[nome]['arg'].split('|')]
            d[nome] = {'titolo': arg[0], 'it': arg[1] if len(arg) > 1 else '',
                       'righe': righe_testo(path, g, nome, parlanti)}
    for nome, chiave in (('domande', 'domande'), ('esercizi', 'esercizi')):
        lista = [e for e in (esercizio(path, n, r) for n, r in righe_piene(g, nome)) if e]
        if lista:
            d[chiave] = lista
    frasi = []
    for n, riga in righe_piene(g, 'frasi'):
        riga, nota = separa_nota(riga)
        en, it = separa_it(riga)
        if not it:
            avviso(path, n, 'frase senza traduzione')
        f = {'en': en, 'it': it, '_riga': n, 'id': 'f:' + hash36(norm_risposta(en))}
        if nota:
            f['nota'] = nota
        frasi.append(f)
    d['frasi'] = frasi
    trad = []
    for n, riga in righe_piene(g, 'traduci'):
        riga, nota = separa_nota(riga)
        en, it = separa_it(riga)
        alts = [x.strip() for x in en.split('|') if x.strip()]
        if not it or not alts:
            avviso(path, n, 'riga da tradurre senza «= italiano»')
            continue
        t = {'it': it, 'en': alts, '_riga': n, 'id': 't:' + hash36(it + '|' + norm_risposta(alts[0]))}
        if nota:
            t['nota'] = nota
        trad.append(t)
    d['traduci'] = trad
    parla = []
    for n, riga in righe_piene(g, 'parla'):
        m = re.match(r'^-\s*(.+?)\s*→\s*(.+)$', riga)
        if not m:
            avviso(path, n, 'riga di «Parla» senza «- consegna → risposta»')
            continue
        parla.append({'it': m.group(1), 'en': m.group(2).strip(), '_riga': n})
    d['parla'] = parla
    if 'scrivi' in s:
        consegna, modello, controlla = [], [], []
        for n, riga in righe_piene(g, 'scrivi'):
            if riga.lower().startswith('modello:'):
                modello.append(riga[8:].strip())
            elif riga.lower().startswith('controlla:'):
                controlla.append(riga[10:].strip())
            else:
                consegna.append(riga)
        d['scrivi'] = {'consegna': ' '.join(consegna), 'modello': '\n'.join(modello), 'controlla': controlla}
        if not consegna or not modello:
            avviso(path, g['riga'], f'giorno {g["g"]}: «Scrivi» senza consegna o modello')
    gloss = OrderedDict()
    for n, riga in righe_piene(g, 'glossario'):
        en, _, it = riga.partition(' = ')       # nella traduzione può esserci un altro «=»
        en, it = en.strip(), it.strip()
        if not it:
            avviso(path, n, 'glossario: manca «= italiano»')
            continue
        gloss[en.lower().replace('’', "'")] = it
    d['_gloss'] = gloss
    d['_file'] = path
    return d


def controlla_completezza(d, riga):
    f, g = d['_file'], d['g']
    if not d['obiettivo']:
        avviso(f, riga, f'giorno {g}: manca l\'obiettivo')
    if d['tipo'] == 'lezione':
        minimi = [('breve', 1), ('parole', 8), ('frasi', 6), ('esercizi', 10), ('traduci', 5), ('parla', 2)]
        for k, n in minimi:
            if len(d.get(k) or []) < n:
                avviso(f, riga, f'giorno {g}: {k} = {len(d.get(k) or [])} (ne servono almeno {n})')
        for k in ('lezione', 'dialogo', 'domande', 'scrivi'):
            if not d.get(k):
                avviso(f, riga, f'giorno {g}: manca «{k}»')
        if d.get('dialogo') and len(d['dialogo']['righe']) < 6:
            avviso(f, riga, f'giorno {g}: dialogo troppo corto')
    else:
        if d['tipo'] != 'esame' and (not d.get('lettura') or len(d['lettura']['righe']) < 8):
            avviso(f, riga, f'giorno {g}: manca la lettura (almeno 8 righe)')
        if len(d.get('domande') or []) < 4:
            avviso(f, riga, f'giorno {g}: servono almeno 4 domande')


# ---------------------------------------------------------------------------
# Controllo del vocabolario e della grammatica già spiegata
# ---------------------------------------------------------------------------
def testi_inglesi(d):
    """(riga, testo inglese) di tutto ciò che lo studente legge o deve produrre."""
    out = []
    for p in d['parole']:
        if p.get('ex'):
            out.append((p['_riga'], p['ex']))
    for k in ('dialogo', 'lettura'):
        for r in (d.get(k) or {}).get('righe', []):
            out.append((r['_riga'], r['en']))
    for x in d['frasi']:
        out.append((x['_riga'], x['en']))
    for t in d['traduci']:
        out += [(t['_riga'], a) for a in t['en']]
    for x in d['parla']:
        out.append((x['_riga'], x['en']))
    for e in (d.get('esercizi') or []) + (d.get('domande') or []):
        n = e['_riga']
        if e['t'] in ('c', 'd'):
            out.append((n, e['en']))
        elif e['t'] == 'a':
            out.append((n, e['en']))
        elif e['t'] in ('w', 'e'):
            out += [(n, a) for a in e['ok']]
        elif e['t'] == 's' and e.get('it'):
            intera = e['q'].replace('___', e['ok']) if '___' in e['q'] else e['q']
            # tra parentesi nella domanda ci sono gli aiuti in italiano
            out.append((n, re.sub(r'\([^)]*\)', ' ', intera)))
        elif e['t'] == 'p':
            continue
    if d.get('scrivi'):
        out.append((0, d['scrivi']['modello']))
    return out


class Vocabolario:
    def __init__(self):
        self.note = set()      # forme introdotte

    def aggiungi(self, parola):
        for tok in tokens(parola):
            self.note.add(tok.lower())
            for x in espandi(tok):
                self.note.add(x)

    def nota(self, tok):
        t = tok.lower()
        if len(t) == 1 or t in self.note or t in NOMI or t.rstrip("'s") in NOMI:
            return True
        if '-' in t and all(self.nota(x) for x in t.split('-') if x):
            return True
        parti = espandi(tok)
        return all(p in NOMI or any(c in self.note for c in candidati(p)) for p in parti)


# ---------------------------------------------------------------------------
# Programma (titoli di tutti i 365 giorni), moduli, contenuti extra
# ---------------------------------------------------------------------------
def leggi_programma():
    titoli, settimane = {}, {}
    path = os.path.join(SRC, 'PROGRAMMA.md')
    with open(path, encoding='utf-8') as f:
        for riga in f:
            m = re.match(r'^(\d{1,3})\.\s+(.+?)\s*$', riga)
            if m:
                titoli[int(m.group(1))] = m.group(2)
            m = re.match(r'^\*\*Settimana\s+(\d+)\s*·\s*(.+?)\*\*\s*$', riga)
            if m:
                settimane[int(m.group(1))] = m.group(2)
            m = re.match(r'^\*\*Giorno 365 · (.+?)\*\*', riga)
            if m:
                titoli[365] = m.group(1)
    mancanti = [g for g in range(1, 366) if g not in titoli]
    if mancanti:
        avviso(path, 0, f'titoli mancanti per i giorni {mancanti[:10]}…')
    return titoli, settimane


def leggi_moduli():
    out = []
    with open(os.path.join(SRC, 'moduli.txt'), encoding='utf-8') as f:
        for riga in f:
            riga = riga.strip()
            if not riga or riga.startswith('#'):
                continue
            n, titolo, livello, descr = [x.strip() for x in riga.split('|', 3)]
            out.append({'n': int(n), 'titolo': titolo, 'livello': livello, 'descr': descr})
    return out


def blocchi(path):
    """File a blocchi «## titolo» seguiti da righe «chiave: valore»."""
    if not os.path.exists(path):
        return []
    out, cur = [], None
    with open(path, encoding='utf-8') as f:
        for riga in f:
            riga = riga.rstrip()
            if riga.startswith('## '):
                cur = {'titolo': riga[3:].strip(), 'campi': defaultdict(list)}
                out.append(cur)
            elif cur is not None and ':' in riga and not riga.startswith('#'):
                k, v = riga.split(':', 1)
                cur['campi'][k.strip().lower()].append(v.strip())
    return out


def extra(ipa):
    suoni = []
    for b in blocchi(os.path.join(SRC, 'suoni.txt')):
        c = b['campi']
        parts = [x.strip() for x in b['titolo'].split('|')]
        esempi = [dict(zip(('en', 'it'), separa_it(x))) for x in ';'.join(c.get('esempi', [])).split(';') if x.strip()]
        for e in esempi:
            e['ipa'] = ipa.parola(e['en']) if ' ' not in e['en'] else ipa.frase(e['en'])
        coppie = [[y.strip() for y in x.split('/')] for x in ','.join(c.get('coppie', [])).split(',') if '/' in x]
        # nelle coppie si ascolta la parola da sola: vale la forma forte (l'ultima)
        coppie = [[{'en': w, 'ipa': ipa.parola(w).split(', ')[-1]} for w in cp] for cp in coppie]
        suoni.append({'suono': parts[0], 'nome': parts[1] if len(parts) > 1 else '',
                      'come': ' '.join(c.get('come', [])), 'errore': ' '.join(c.get('errore', [])),
                      'esempi': esempi, 'coppie': coppie})
    # forme scritte uguali ma pronunciate diversamente dal dizionario
    ipa_verbi = {('read', 1): 'red', ('read', 2): 'red', ('wind', 0): 'waɪnd', ('wind', 1): 'waʊnd', ('wind', 2): 'waʊnd',
                 ('tear', 0): 'teə', ('lead', 0): 'liːd', ('sew', 0): 'səʊ', ('sow', 0): 'səʊ', ('lie', 0): 'laɪ'}
    verbi = []
    path = os.path.join(SRC, 'verbi.txt')
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            for riga in f:
                riga = riga.strip()
                if not riga or riga.startswith('#'):
                    continue
                campi = [x.strip() for x in riga.split('|')]
                if len(campi) != 5:
                    avviso(path, 0, f'verbo con campi sbagliati: {riga}')
                    continue
                base, past, pp, it, liv = campi
                verbi.append({'base': base, 'past': past, 'pp': pp, 'it': it, 'liv': liv,
                              'ipa': [ipa_verbi.get((base, k)) or ipa.parola(x.split('/')[0])
                                      for k, x in enumerate((base, past, pp))]})
    falsi = []
    path = os.path.join(SRC, 'falsi_amici.txt')
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            for riga in f:
                riga = riga.strip()
                if not riga or riga.startswith('#'):
                    continue
                campi = [x.strip() for x in riga.split('|')]
                if len(campi) != 5:
                    avviso(path, 0, f'falso amico con campi sbagliati: {riga}')
                    continue
                en, vero, sembra, giusto, es = campi
                en_es, it_es = separa_it(es)
                falsi.append({'en': en, 'vero': vero, 'sembra': sembra, 'giusto': giusto,
                              'es': en_es, 'esit': it_es, 'ipa': ipa.parola(en) if ' ' not in en else ipa.frase(en)})
    return {'suoni': suoni, 'verbi': verbi, 'falsi': falsi}


_UNITA = dict(zip('one two three four five six seven eight nine'.split(),
                  'uno due tre quattro cinque sei sette otto nove'.split()))
_DECINE = dict(zip('twenty thirty forty fifty sixty seventy eighty ninety'.split(),
                   'venti trenta quaranta cinquanta sessanta settanta ottanta novanta'.split()))


def numero_composto(t):
    """«twenty-one» → «ventuno»"""
    d, _, u = t.partition('-')
    if d in _DECINE and u in _UNITA:
        it = _DECINE[d][:-1] if _UNITA[u] in ('uno', 'otto') else _DECINE[d]
        return it + ('tré' if _UNITA[u] == 'tre' else _UNITA[u])
    return None


def glossario_base():
    out = {}
    path = os.path.join(SRC, 'glossario_base.txt')
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            for riga in f:
                riga = riga.strip()
                if riga and not riga.startswith('#'):
                    en, _, it = riga.partition(' = ')       # nella traduzione può esserci un altro «=»
                    out[en.strip().lower()] = it.strip()
    return out


def pulisci(o):
    if isinstance(o, dict):
        return OrderedDict((k, pulisci(v)) for k, v in o.items() if not k.startswith('_'))
    if isinstance(o, list):
        return [pulisci(x) for x in o]
    return o


def scrivi_json(nome, obj, a_righe=None):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, nome)
    comp = dict(ensure_ascii=False, separators=(',', ':'))
    if a_righe:
        testa = {k: v for k, v in obj.items() if k != a_righe}
        corpo = ',\n'.join(json.dumps(x, **comp) for x in obj[a_righe])
        s = json.dumps(testa, **comp)[:-1] + (',' if testa else '') + f'"{a_righe}":[\n{corpo}\n]}}\n'
    else:
        s = json.dumps(obj, **comp) + '\n'
    vecchio = open(path, encoding='utf-8').read() if os.path.exists(path) else None
    if s != vecchio:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(s)


# ---------------------------------------------------------------------------
# Contenuti fuori dal corso (contenuti/): frasario, modi di dire, proverbi,
# curiosità, trucchi per le parole gemelle, letture graduate
# ---------------------------------------------------------------------------
CONT = os.path.join(ROOT, 'contenuti')
NOMI_CONT = set("""oliver biscuit luna patel ravi camden waterloo stonehenge wimbledon shakespeare stratford avon loch ness
fringe beatles caledonian sleeper barber seville edward bob elizabeth stratford-upon-avon""".split())


def righe_contenuto(nome):
    path = os.path.join(CONT, nome)
    with open(path, encoding='utf-8') as f:
        for n, riga in enumerate(f, 1):
            riga = riga.strip()
            if riga and (not riga.startswith('#') or riga.startswith('## ')):
                yield path, n, riga


def coppia(path, n, riga):
    en, sep, it = riga.partition(' = ')
    if not sep or not en.strip() or not it.strip():
        avviso(path, n, f'manca « = »: {riga[:60]}')
    return en.strip(), it.strip()


def cultura(ipa, traduzione):
    testi = []                                    # (file, riga, testo inglese) per il tocco sulle parole
    out = {'frasario': [], 'modi': [], 'proverbi': [], 'curiosita': [], 'trucchi': [], 'letture': []}
    viste = set()

    def inglese(path, n, t):
        testi.append((path, n, t))
        return t

    for path, n, riga in righe_contenuto('frasario.txt'):
        if riga.startswith('## '):
            titolo, motivo, colore = [x.strip() for x in riga[3:].split('|')]
            out['frasario'].append({'titolo': titolo, 'motivo': motivo, 'colore': colore, 'frasi': []})
            continue
        en, it = coppia(path, n, riga)
        if en.lower() in viste:
            avviso(path, n, f'frase ripetuta: {en}')
        viste.add(en.lower())
        out['frasario'][-1]['frasi'].append({'en': inglese(path, n, en), 'it': it})

    for path, n, riga in righe_contenuto('modi.txt'):
        testa, sep, esempio = riga.partition(' | ')
        en, it = coppia(path, n, testa)
        es, esit = coppia(path, n, esempio)
        inglese(path, n, en)
        out['modi'].append({'en': en, 'it': it, 'es': inglese(path, n, es), 'esit': esit})

    for nome, chiave in (('proverbi.txt', 'proverbi'), ('curiosita.txt', 'curiosita')):
        for path, n, riga in righe_contenuto(nome):
            en, it = coppia(path, n, riga)
            out[chiave].append({'en': inglese(path, n, en), 'it': it})

    for path, n, riga in righe_contenuto('trucchi.txt'):
        if riga.startswith('## '):
            titolo, colore = [x.strip() for x in riga[3:].split('|')]
            out['trucchi'].append({'titolo': titolo, 'colore': colore, 'nota': '', 'coppie': []})
        elif riga.startswith('nota:'):
            out['trucchi'][-1]['nota'] = riga[5:].strip()
        else:
            en, it = coppia(path, n, riga)
            out['trucchi'][-1]['coppie'].append({'en': inglese(path, n, en), 'it': it})

    for path, n, riga in righe_contenuto('letture.txt'):
        if riga.startswith('## '):
            titolo, liv, it = [x.strip() for x in riga[3:].split('|')]
            if liv not in ('A1', 'A2', 'B1', 'B2'):
                avviso(path, n, f'livello sconosciuto: {liv}')
            out['letture'].append({'id': 'l:' + slug(titolo), 'titolo': inglese(path, n, titolo), 'liv': liv, 'it': it,
                                   'righe': [], 'domande': []})
        elif riga.startswith('? '):
            q, _, risposte = riga[2:].partition(' = ')
            r = [x.strip() for x in risposte.split('|')]
            if len(r) != 3 or len(set(r)) != 3:
                avviso(path, n, f'servono tre risposte diverse: {riga[:60]}')
            out['letture'][-1]['domande'].append({'q': q.strip(), 'ok': r[0], 'opts': r[1:]})
        else:
            en, it = coppia(path, n, riga)
            out['letture'][-1]['righe'].append({'en': inglese(path, n, en), 'it': it})

    # la traduzione al tocco delle parole di questi testi
    extra_gl = {}
    for path, n, riga in righe_contenuto('glossario.txt'):
        en, it = coppia(path, n, riga)
        extra_gl[en.lower()] = it
    gl, ignote = {}, {}
    for path, n, testo in testi:
        if path.endswith('frasario.txt'):
            testo = re.sub(r'«[^»]*»', ' ', testo)                      # le parole italiane citate
        testo = re.sub(r'\d+(st|nd|rd|th)\b', ' ', testo)                 # «5th»
        testo = unicodedata.normalize('NFD', testo).encode('ascii', 'ignore').decode()   # «café» → «cafe»
        for tok in tokens(testo):
            k = tok.lower()
            if len(tok) < 2 or k in gl or k in ignote:
                continue
            base_nome = re.sub(r"['’]s$", '', k)
            if k in extra_gl:
                gl[k] = [extra_gl[k], ipa.parola(k)]
            elif base_nome in NOMI or base_nome in NOMI_CONT:
                gl[k] = ['nome proprio', '', '', 'nome']
            elif r := traduzione(k) or traduzione(base_nome):
                v = [r[0], r[1] if r[2].lower() == k else ipa.parola(k)]
                if r[2].lower() != k:
                    v.append(r[2])
                gl[k] = v
            else:
                ignote[k] = (path, n)
    for k, (path, n) in ignote.items():
        avviso(path, n, f'parola senza traduzione (aggiungila a contenuti/glossario.txt): {k}')
    out['gl'] = gl
    return out


# ---------------------------------------------------------------------------
def main():
    ipa = Ipa()
    titoli, nomi_sett = leggi_programma()
    moduli = leggi_moduli()
    base = glossario_base()

    giorni = OrderedDict()
    for nome in sorted(os.listdir(SRC)):
        if not re.match(r's\d\d\.txt$', nome):
            continue
        path = os.path.join(SRC, nome)
        sett, gg = leggi_settimana(path)
        if sett[0] != int(nome[1:3]):
            avviso(path, 1, 'il numero della settimana non corrisponde al nome del file')
        attesi = list(range(7 * sett[0] - 6, 7 * sett[0] + 1))
        if [g['g'] for g in gg] not in (attesi, attesi + [365]):
            avviso(path, 1, f'giorni attesi {attesi[0]}-{attesi[-1]}, trovati {[g["g"] for g in gg]}')
        for g in gg:
            d = costruisci_giorno(path, sett, g, ipa)
            controlla_completezza(d, g['riga'])
            if d['g'] in giorni:
                avviso(path, g['riga'], f'giorno {d["g"]} scritto due volte')
            giorni[d['g']] = d
    giorni = OrderedDict(sorted(giorni.items()))

    # parole introdotte una volta sola, id, vocabolario e grammatica nell'ordine dei giorni
    voc = Vocabolario()
    viste, ids = {}, set()
    mancanti = OrderedDict()
    lessico = {}           # parola del Glossario → (traduzione, ipa, lemma), per il tocco sulle parole
    sensi = {}             # parola delle Parole → tutti i suoi significati («book» = libro, prenotare)
    americane = {}         # le varianti americane valgono solo scritte così («check», non «checked»)
    frasi_viste = {}
    for g, d in giorni.items():
        f = d['_file']
        for p in d['parole']:
            k = (p['en'].lower(), p['t'])
            if k in viste:
                avviso(f, p['_riga'], f'«{p["en"]}» già introdotta il giorno {viste[k]}')
            viste[k] = g
            pid = 'w:' + slug(p['en'])
            if pid in ids:
                pid += '-' + p['t']
            ids.add(pid)
            p['id'] = pid
            voc.aggiungi(p['en'])
            if p.get('nota'):
                for extra_forma in re.findall(r'(?:past|passato|pl\.?|plurale)\s*:?\s*([A-Za-z\-]+)', p['nota']):
                    voc.aggiungi(extra_forma)
                for americana in re.findall(r'in America:\s*([A-Za-z\- ]+)', p['nota']):
                    americana = americana.strip()
                    voc.aggiungi(americana)
                    if ' ' not in americana:      # di «to go» non si ricava il significato di «to»
                        americane.setdefault(americana.lower(), (p['it'], ipa.parola(americana), p['en']))
            if ' ' not in p['en']:
                v = sensi.setdefault(p['en'].lower(), {'en': p['en'], 'ipa': p['ipa'], 's': []})
                v['s'].append((p['t'], p['it'], g))
        for k_, it_ in d['_gloss'].items():
            voc.aggiungi(k_)
            lessico.setdefault(k_, (it_, ipa.parola(k_) if ' ' not in k_ else ipa.frase(k_), k_))
        ignote = []
        for n, testo in testi_inglesi(d):
            for tok in tokens(testo):
                if not voc.nota(tok):
                    ignote.append((tok, n))
                t = tok.lower()
                soglia = CANCELLI.get(t)
                if soglia is None and t in PASSATI_IRREGOLARI and t not in voc.note:
                    soglia = 57
                if soglia is None and "'ll" in t:
                    soglia = 66
                if soglia and g < soglia and t not in ('left',):
                    avviso(f, n, f'giorno {g}: «{tok}» prima della lezione che la spiega (giorno {soglia})')
            senza_formule = RE_FORMULE.sub('', testo)
            for rx, soglia, cosa in CANCELLI_FRASI:
                if g < soglia and (trovato := rx.search(senza_formule)):
                    avviso(f, n, f'giorno {g}: «{trovato.group(0)}» ({cosa}) prima del giorno {soglia}')
        if ignote:
            mancanti[g] = ignote
        for x in d['frasi']:
            if x['id'] in frasi_viste:
                avviso(f, x['_riga'], f'frase già usata il giorno {frasi_viste[x["id"]]}: {x["en"]}')
            frasi_viste[x['id']] = g
        for e in (d.get('esercizi') or []) + (d.get('domande') or []):
            if e['id'] in ids:
                e['id'] = e['id'] + 'x' + str(g)
            ids.add(e['id'])

    # traduzione al tocco: per ogni parola dei testi.
    # L’app unisce i dizionari di tutti i moduli, quindi ogni parola ha una sola traduzione: prima il
    # significato già insegnato quando la si incontra la prima volta, poi quelli aggiunti più avanti
    # (così «minutes» resta «minuto» e solo dopo aggiunge «verbale»).
    def voce(w, forma, fino, stretto=False):
        """Il significato di w, fra le Parole insegnate entro il giorno «fino», quando nel testo è scritta
        «forma»: per i passati e le «-ing» contano i verbi, per «-er/-est» gli aggettivi."""
        v = sensi.get(w)
        s = [x for x in v['s'] if x[2] <= fino] if v else []
        if not s:
            return None
        if forma != w:
            if forma in IRREGOLARI or re.search(r'(ed|ing)$', forma):
                s = [x for x in s if x[0] == 'v'] or ([] if stretto and re.search(r'(ed|ing)$', forma) else s)
            elif re.search(r'(er|est)$', forma):
                s = [x for x in s if x[0] in ('agg', 'avv')] or s
        else:                                   # «left» = sinistra, ma anche passato di «leave»
            for b in IRREGOLARI.get(w, []):
                s = s + [x for x in sensi.get(b, {}).get('s', []) if x[0] == 'v' and x[2] <= fino]
        return ('; '.join(dict.fromkeys(x[1] for x in s)), v['ipa'], v['en']) if s else None

    def cerca(tok, fino=999, solo_parole=False):
        """Le Parole vincono sul Glossario, il Glossario sul glossario di base."""
        t = tok.lower()

        def altrove(w):
            if solo_parole:
                return None
            if w in lessico:
                return lessico[w]
            return (base[w], ipa.parola(w), w) if w in base else None

        r = voce(t, t, fino, solo_parole) or altrove(t)
        if r:
            return r
        if solo_parole and (t in lessico or t in base):     # la forma ha già un significato suo («doesn’t»)
            return None
        if not solo_parole:
            if numero := numero_composto(t):
                return (numero, ipa.parola(t), t)
            if t in americane:
                return americane[t]
        if re.sub(r"['’]s$", '', t) in NOMI:      # «James's» non è «jam»
            return None
        for c in candidati(t)[1:]:
            r = voce(c, t, fino, solo_parole) or altrove(c)
            if r:
                return r
        if "'" in t:
            parti = espandi(t)
            if parti and parti[0] != t:
                r = cerca(parti[0], fino, solo_parole)
                if r:
                    return r
        return None

    def parole_del_giorno(d):
        testi = [t for _, t in testi_inglesi(d)]
        testi += re.findall(r'`([^`]+)`', d.get('lezione', '') + ' ' + ' '.join(d['breve']))
        return [tok.lower() for testo in testi for tok in tokens(testo) if len(tok) > 1]

    primo, visti = {}, set()                    # parola → significato già noto al primo incontro
    for g, d in giorni.items():
        for k in parole_del_giorno(d):
            if k not in visti:
                visti.add(k)
                if r := cerca(k, g, solo_parole=True):
                    primo[k] = r

    def traduzione(k):
        r = cerca(k)
        if not r or k not in primo:
            return r
        p = primo[k]
        pezzi = list(dict.fromkeys(p[0].split('; ') + r[0].split('; ')))
        return ('; '.join(pezzi), p[1], p[2])

    settimane_moduli = {m['n']: list(range(4 * m['n'] - 3, 4 * m['n'] + 1)) for m in moduli}
    ndx_moduli = []
    for m in moduli:
        gg = [d for d in giorni.values() if d['w'] in settimane_moduli[m['n']] or (m['n'] == moduli[-1]['n'] and d['g'] == 365)]
        entry = dict(m, settimane=settimane_moduli[m['n']])
        if gg:
            gl = {}
            for d in gg:
                for k in parole_del_giorno(d):
                    if k in gl:
                        continue
                    nome = re.sub(r"['’]s$", '', k)
                    if nome in NOMI and nome not in lessico and nome not in sensi and nome not in base:
                        gl[k] = ['nome proprio', '', '', 'nome']
                        continue
                    r = traduzione(k)
                    if r:
                        v = [r[0], r[1] if r[2].lower() == k else ipa.parola(k)]
                        if r[2].lower() != k:
                            v.append(r[2])
                        gl[k] = v
            nome = f'm{m["n"]:02d}.json'
            scrivi_json(nome, {'modulo': m['n'], 'gl': gl, 'giorni': [pulisci(d) for d in gg]}, a_righe='giorni')
            entry['file'] = nome
        ndx_moduli.append(entry)

    elenco = []
    for g in range(1, 366):
        d = giorni.get(g)
        x = {'g': g, 't': d['titolo'] if d else titoli.get(g, f'Giorno {g}')}
        if d:
            x['c'] = 1
            if d['parole']:
                x['p'] = len(d['parole'])
        elenco.append(x)
    settimane = [{'w': w, 't': nomi_sett.get(w, f'Settimana {w}')} for w in range(1, 53)]
    extra_d = extra(ipa)
    scrivi_json('extra.json', extra_d)
    scrivi_json('cultura.json', cultura(ipa, traduzione))
    scrivi_json('indice.json', {'moduli': ndx_moduli, 'settimane': settimane, 'giorni': elenco}, a_righe='giorni')
    ipa.salva_cache()
    if ipa.mancanti:
        avviso('', 0, f'senza pronuncia: {sorted(ipa.mancanti)[:20]}')

    for f, n, msg in avvisi:
        print(f'  {f}:{n}: {msg}' if f else f'  {msg}')
    if mancanti:
        tot = sum(len(v) for v in mancanti.values())
        print(f'Parole non ancora insegnate: {tot} in {len(mancanti)} giorni'
              + ('' if '--parole' in sys.argv else ' (--parole per l\'elenco)'))
        if '--parole' in sys.argv:
            for g, v in mancanti.items():
                print(f'  giorno {g}: ' + ', '.join(sorted({f"{w} (r.{n})" for w, n in v})))
    scritti = [d for d in giorni.values()]
    print(f'{len(scritti)} giorni scritti su 365, {sum(len(d["parole"]) for d in scritti)} parole, '
          f'{sum(len(d["frasi"]) for d in scritti)} frasi, '
          f'{sum(len(d.get("esercizi") or []) for d in scritti)} esercizi. {len(avvisi)} avvisi.')


if __name__ == '__main__':
    main()
