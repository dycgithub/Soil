from validate import load, taxonomy
from collections import Counter

if __name__ == '__main__':
    domains = taxonomy()['domains']
    counts = Counter()
    terms = [t for group in load().values() for t in group]
    for t in terms:
        counts.update({key for d in t['domains'] for key in (*domains[d][1], d)})
    print(f'# 领域覆盖统计\n\n独立词条 {len(terms)}，直接领域引用 {sum(len(t["domains"]) for t in terms)}。父级按 ID 去重。\n')
    print('| 领域 ID | 名称 | 词条 |\n|---|---|---:|')
    for key, (name, parents) in domains.items():
        print(f'| {key} | {name} | {counts[key]} |')
