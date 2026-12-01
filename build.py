"""Kelime Kartları derleyici.
Kullanım (repo kökünden):  python3 src/build.py
src/words.csv + src/data/red_batch*.json + src/template.html  ->  docs/index.html
"""
import csv, json, re, glob, os, sys, tempfile, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
# Iki depo yapisi desteklenir: src/ + docs/ (klasorlu) ya da hepsi kok dizinde (duz)
FLAT = os.path.basename(HERE) != 'src'
ROOTDIR = HERE if FLAT else os.path.join(HERE, '..')
OUT = ROOTDIR if FLAT else os.path.join(HERE, '..', 'docs')
CATS = {'gundem', 'siyaset', 'ekonomi', 'bilim', 'teknoloji', 'sanat', 'gezi', 'spor', 'saglik', 'doga', 'tarih', 'gunluk'}


class BuildError(Exception):
    pass


def fail(msg):
    raise BuildError(msg)


def rel(p):
    return os.path.relpath(p, ROOTDIR)


def read_text(p):
    try:
        with open(p, encoding='utf-8') as fh:
            return fh.read()
    except OSError as e:
        fail(f'{rel(p)} okunamadi: {e.strerror}')
    except UnicodeDecodeError as e:
        fail(f'{rel(p)} UTF-8 degil: {e}')


def read_json(p):
    try:
        return json.loads(read_text(p))
    except json.JSONDecodeError as e:
        fail(f'{rel(p)} bozuk JSON (satir {e.lineno}, sutun {e.colno}): {e.msg}')


def read_csv(p):
    try:
        with open(p, encoding='utf-8-sig', newline='') as fh:
            return list(csv.DictReader(fh))
    except OSError as e:
        fail(f'{rel(p)} okunamadi: {e.strerror}')
    except UnicodeDecodeError as e:
        fail(f'{rel(p)} UTF-8 degil: {e}')


def files(pattern):
    # Deterministik: yalnizca dosya adina gore sirala (platformdan bagimsiz)
    if FLAT:
        pattern = {'data/red_batch*.json': 'red_batch*.json', 'data/texts/*.json': 'texts_*.json'}.get(pattern, pattern)
    return sorted(glob.glob(os.path.join(HERE, *pattern.split('/'))), key=lambda p: os.path.basename(p))


def embed(obj):
    # <script> icine guvenli gomme: '</script>' ve '<!--' kapanislarini engelle
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('<!--', '<\\!--').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def write_atomic(path, content):
    d = os.path.dirname(path)
    os.makedirs(d, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=d, prefix='.' + os.path.basename(path) + '.', suffix='.tmp')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(content)
        os.chmod(tmp, 0o644)  # mkstemp 0600 olusturur
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


SW_RE = re.compile(r"const C='kelime-[^'\\]*';")


ICONS = ('icon.svg', 'icon-large.svg', 'icon-192.png', 'icon-512.png')

def make_icons():
    # icon-large.svg -> icon-192/512.png; yalnizca SVG daha yeniyse ve rsvg-convert varsa (CI'da sessizce atlanir)
    import shutil, subprocess
    src = os.path.join(OUT, 'icon-large.svg')
    tool = shutil.which('rsvg-convert')
    if not (tool and os.path.exists(src)):
        return 'atlandi'
    done = []
    for s in (192, 512):
        png = os.path.join(OUT, f'icon-{s}.png')
        if os.path.exists(png) and os.path.getmtime(png) >= os.path.getmtime(src):
            continue
        subprocess.run([tool, '-w', str(s), '-h', str(s), src, '-o', png], check=True)
        done.append(s)
    return ('uretildi ' + ','.join(map(str, done))) if done else 'guncel'

def bump_sw(html):
    # Onbellek surumu = kabuk icerigi (index.html + manifest.json + ikonlar) hash'i: icerik ayniysa ayni kalir
    h = hashlib.sha256(html.encode('utf-8'))
    for name in ('manifest.json',) + ICONS:
        f = os.path.join(OUT, name)
        if os.path.exists(f):
            with open(f, 'rb') as fh:
                h.update(b'\0' + fh.read())
    ver = 'kelime-' + h.hexdigest()[:10]
    p = os.path.join(OUT, 'sw.js')
    sw = read_text(p)
    if len(SW_RE.findall(sw)) != 1:
        fail("docs/sw.js icinde tek bir const C='kelime-...'; satiri bulunamadi")
    new = SW_RE.sub(lambda _: f"const C='{ver}';", sw)
    if new != sw:
        write_atomic(p, new)
    return ver


def pat(w):
    return r'(^|[^A-Za-z])' + re.sub(r'\\\((.*?)\\\)', r'(?:\1)?', re.escape(w)) + r'(?![A-Za-z])'


def main():
    rows = read_csv(os.path.join(HERE, 'words.csv'))
    if not rows or 'word' not in rows[0]:
        fail('words.csv bos ya da "word" sutunu yok')
    listed = {r['word'] for r in rows}
    data = {}
    batches = files('data/red_batch*.json')
    if not batches:
        fail('src/data/red_batch*.json bulunamadi')
    for f in batches:
        arr = read_json(f)
        if not isinstance(arr, list):
            fail(f'{rel(f)}: dizi bekleniyordu')
        for n, x in enumerate(arr):
            if not isinstance(x, dict) or not isinstance(x.get('word'), str):
                fail(f'{rel(f)}: {n}. kayitta "word" yok')
            data[x['word']] = x
    missing = [w for w in data if w not in listed]
    if missing:
        fail(f'words.csv icinde olmayan kelimeler: {missing}')

    words, ids = [], set()
    for r in rows:
        w = r['word']; i = w.lower()
        if i in ids:
            fail(f'yinelenen kelime: {w}')
        ids.add(i)
        d = data.get(w, {})
        words.append({'id': i, 'word': w, 'pos': d.get('partOfSpeech', ''), 'tr': d.get('meaningTr', ''),
                      'en': d.get('sentenceEn', ''), 'entr': d.get('sentenceTr', ''),
                      'ipa': d.get('phonetic', ''), 'tip': d.get('memoryTip', '')})
    bad = [w['word'] for w in words if w['tr'] and not re.search(pat(w['word']), w['en'], re.I)]
    chk = [w['word'] for w in words if 'CHECK' in json.dumps(w, ensure_ascii=False)]
    print('hazir:', sum(1 for w in words if w['tr']), '/', len(words), '| cumle-eslesmeyen:', bad, '| CHECK:', chk)
    if bad:
        fail(f'sentenceEn kelimeyi icermiyor: {bad}')

    texts = []
    for f in files('data/texts/*.json'):
        arr = read_json(f)
        if not isinstance(arr, list):
            fail(f'{rel(f)}: dizi bekleniyordu')
        texts += arr
    tids = [x.get('id') for x in texts]
    if len(tids) != len(set(tids)):
        fail('yinelenen metin id')
    for x in texts:
        xid = str(x.get('id'))
        if not (x.get('title') and x.get('paragraphs') and all(isinstance(p, str) for p in x['paragraphs'])):
            fail(f'{xid}: title/paragraphs eksik')
        if x.get('cat') not in CATS:
            fail(f'{xid}: cat')
        if x.get('tr') and len(x['tr']) != len(x['paragraphs']):
            fail(f'{xid}: tr/paragraf sayisi')
    texts.sort(key=lambda x: x.get('date', ''), reverse=True)
    print('metin:', len(texts))

    t = read_text(os.path.join(HERE, 'template.html'))
    for ph in ('/*WORDS_JSON*/', '/*TEXTS_JSON*/'):
        if ph not in t:
            fail(f'template.html icinde {ph} yok')
    out = t.replace('/*WORDS_JSON*/', embed(words)).replace('/*TEXTS_JSON*/', embed(texts))
    write_atomic(os.path.join(OUT, 'index.html'), out)
    print(rel(os.path.join(OUT, 'index.html')), 'yazildi')
    print('ikon:', make_icons())
    print(rel(os.path.join(OUT, 'sw.js')), 'onbellek:', bump_sw(out))


if __name__ == '__main__':
    try:
        main()
    except BuildError as e:
        print('HATA:', e, file=sys.stderr)
        sys.exit(1)
