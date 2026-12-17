import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
KEYS = ('domains', 'technologies', 'types')


def read(path):
    return json.loads(path.read_text('utf-8-sig'))


def flatten(nodes, parent=()):
    for node in nodes:
        key = node['id']
        if not key or not node['name'].strip():
            raise ValueError(node)
        yield key, (node['name'], parent)
        yield from flatten(node.get('children', []), parent + (key,))


def taxonomy():
    result = {}
    for key in (*KEYS, 'letters'):
        pairs = list(flatten(read(DATA / 'taxonomy' / (key + '.json'))))
        result[key] = dict(pairs)
        if not pairs or len(result[key]) != len(pairs):
            raise ValueError(key)
    return result


def check(t, tax):
    required = {'id', 'en', 'zh', *KEYS}
    if required - t.keys() or t.keys() - required - {'aliases', 'sources'}:
        raise ValueError('fields')
    for k, pattern in [('id', r'^[a-z0-9]+(?:-[a-z0-9]+)*$'), ('en', '[a-zA-Z]'), ('zh', '[一-鿿]')]:
        v = t[k]
        if not re.search(pattern, v) or v != v.strip() or re.search(r'[\r\n。]| {2}', v) or len(v) > 120:
            raise ValueError(k)
    for k in (*KEYS, 'aliases', 'sources'):
        values = t.get(k, [])
        if not isinstance(values, list) or len(set(values)) != len(values) or any(not v.strip() for v in values):
            raise ValueError(k)
        if k in KEYS and (set(values) - tax[k].keys() or not values and k != 'technologies'):
            raise ValueError((k, values))


def files():
    return sorted((DATA / 'terms').rglob('*.json'))


def load():
    tax = taxonomy()
    ids, names, errors, groups = set(), set(), [], {}
    for path in files():
        terms = read(path)
        if not terms or not isinstance(terms, list):
            raise ValueError(path)
        groups[path.relative_to(DATA).as_posix()] = terms
        for i, t in enumerate(terms):
            try:
                check(t, tax)
                pair = (t['en'].casefold(), t['zh'])
                if t['id'] in ids or pair in names:
                    raise ValueError('duplicate')
                names.add(pair)
                ids.add(t['id'])
            except (ValueError, KeyError, TypeError, AttributeError) as e:
                errors.append(f'{path.name}:{i} {t} {e}')
    if errors or not ids:
        raise ValueError('\n'.join(errors) or 'no data')
    return groups


if __name__ == '__main__':
    print(sum(map(len, load().values())), 'valid')
