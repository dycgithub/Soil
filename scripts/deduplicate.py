from collections import defaultdict
import re
from validate import read, files


def candidates():
    seen = defaultdict(dict)
    for p in files():
        for i, t in enumerate(read(p)):
            for name in [t['en'], t['zh'], *t.get('aliases', [])]:
                key = re.sub(r'[\W_]', '', name.casefold())
                key = re.sub(r'(?<!s)s$', '', key)
                if key:
                    seen[key][p, i] = t
    return {k: list(v.values()) for k, v in seen.items() if len(v) > 1}


if __name__ == '__main__':
    for k, group in candidates().items():
        print(k, ' | '.join(t['en'] + '/' + t['zh'] for t in group))
