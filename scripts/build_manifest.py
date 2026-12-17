from validate import DATA, KEYS, load, json, read


def build(groups):
    categories = {}
    rows = []
    for file, terms in enumerate(groups.values()):
        for index, t in enumerate(terms):
            refs = [[categories.setdefault((k, v), len(categories)) for v in t[k]] for k in KEYS]
            rows.append([t['en'], t['id'], file, index, *refs, t['zh'], *t.get('aliases', [])])
    rows.sort(key=lambda r: r[0].casefold())
    return dict(files=list(groups), categories=[v for k, v in categories], rows=rows)


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def offline_script(groups, manifest):
    payload = {'manifest.json': manifest}
    for name in (*KEYS, 'letters'):
        path = f'taxonomy/{name}.json'
        payload[path] = read(DATA / path)
    payload.update({path: compact(terms) for path, terms in groups.items()})
    return 'window.lexiconData=' + compact(payload) + ';\n'


if __name__ == '__main__':
    groups = load()
    data = build(groups)
    (DATA / 'manifest.json').write_text(compact(data), 'utf8')
    (DATA / 'offline.js').write_text(offline_script(groups, data), 'utf8')
    print(len(data['rows']), 'indexed')
