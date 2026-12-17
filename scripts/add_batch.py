"""Read grouped bilingual terms from UTF-8 stdin and create one new JSON file."""
import re
import sys
import unicodedata
from validate import DATA, check, files, json, read, taxonomy


def key(s):
    return re.sub(r'[\W_]', '', s.casefold().replace('+', 'plus').replace('#', 'sharp'))


def make_id(name):
    text = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode()
    return re.sub('[^a-z0-9]+', '-', text.lower()).strip('-')


def main():
    folder, batch = sys.argv[1:]
    if not all(re.fullmatch('[a-z0-9-]+', x) for x in (folder, batch)):
        raise ValueError('Invalid filename')
    target = DATA / 'terms' / folder / (batch + '.json')
    tax = taxonomy()
    names, ids = set(), set()
    for path in files():
        try:
            group = read(path)
        except json.JSONDecodeError:
            print('Pending validation:', path.name)
            continue
        for t in group:
            names.update(key(v) for v in [t['en'],t['zh'],*t.get('aliases',[])])
            ids.add(t['id'])
    group = []
    skipped = 0
    for line in sys.stdin.buffer.read().decode('utf-8-sig').splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith('@'):
            domain, kind, *tech = line[1:].split('|')
            continue
        for item in line.split('|'):
            if not item.strip():
                continue
            en, zh = item.strip().rsplit(' ', 1)
            ident = make_id(en)
            if not ident or ident in ids or key(en) in names or key(zh) in names:
                skipped += 1
                continue
            t = dict(id=ident,en=en,zh=zh,domains=domain.split(','),types=kind.split(','),technologies=tech)
            check(t, tax)
            group.append(t)
            names.update((key(en),key(zh)))
            ids.add(ident)
    if group:
        target.parent.mkdir(exist_ok=True)
        with target.open('x', encoding='utf8') as f:
            f.write('[\n'+',\n'.join(json.dumps(t,ensure_ascii=False) for t in group)+'\n]\n')
    print(batch,len(group),'added,',skipped,'skipped')


if __name__ == '__main__':
    main()
