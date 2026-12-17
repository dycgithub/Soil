# -*- coding: utf-8 -*-
import json, re, unicodedata
from pathlib import Path
from collections import defaultdict

NEW = Path(r"E:\对话Prompt\Soil-new")
SRC = NEW / "data" / "maintenance" / "source"

def read(p):
    return json.loads(Path(p).read_text("utf-8-sig"))

def write(p, obj):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", "utf-8")

ROOTS = [
    ("math", "数学与统计"),
    ("science", "基础科学与交叉学科"),
    ("econ", "经济、金融与决策"),
    ("cs", "计算机科学"),
    ("software", "程序设计与软件工程"),
    ("ai", "人工智能与数据科学"),
    ("engine", "游戏引擎与实时技术"),
    ("graphics", "计算机图形学与渲染"),
    ("gamedesign", "游戏设计"),
    ("visual", "视觉艺术与美术设计"),
    ("animation", "动画、运动与视觉特效"),
    ("audio", "音乐、声音与影视"),
    ("psych", "心理、认知与人类行为"),
    ("humanities", "人文、社会与内容创作"),
    ("industry", "游戏产业与制作体系"),
    ("descriptors", "创作描述与灵感词库"),
]

ROOT_MAP = {
    "01": "humanities", "02": "humanities", "03": "visual", "04": "visual",
    "05": "audio", "06": "graphics", "07": "animation", "08": "audio",
    "09": "gamedesign", "10": "gamedesign", "11": "gamedesign", "12": "gamedesign",
    "13": "gamedesign", "14": "software", "15": "industry", "16": "industry",
    "17": "descriptors", "18": "cs", "19": "engine", "20": "econ",
    "21": "ai", "22": "engine", "23": "psych", "24": "ai",
    "25": "graphics", "26": "ai",
}

OVERRIDE = {
    "01心理学": "psych", "01认知科学": "psych", "01视觉感知": "psych",
    "01设计学": "visual", "01设计理论": "visual", "01设计原则": "visual", "01设计方法": "visual",
    "01创意思维": "descriptors", "01创作方法": "descriptors", "01联想": "descriptors",
    "01想象力": "descriptors", "01抽象": "descriptors",
    "05游戏摄影机": "gamedesign", "05摄影机控制": "gamedesign", "05摄影机跟随": "gamedesign",
    "05摄影机约束": "gamedesign", "05自动构图": "gamedesign",
    "06技术美术": "engine",
    "13数学模型": "math", "13概率设计": "math", "13概率分布": "math", "13随机机制": "math",
    "14数据结构与算法": "cs", "14数据结构": "cs", "14算法设计": "cs", "14排序与查找": "cs",
    "14图算法": "cs", "14字符串算法": "cs", "14随机算法": "cs",
    "14数值算法": "math", "14计算几何": "graphics", "14图像与渲染算法": "graphics",
    "14物理引擎": "engine", "14物理系统": "engine", "14碰撞检测": "engine",
    "14操作系统": "cs", "14数据库": "cs", "14数据建模": "cs", "14SQL 与查询": "cs",
    "14索引与存储": "cs", "14事务与并发控制": "cs", "14分布式数据库": "cs",
    "14游戏 AI": "ai", "14NPC AI": "ai", "14行为树": "ai", "14GOAP": "ai",
    "14游戏引擎": "engine", "14可视化脚本": "engine", "14资源管理": "engine",
    "14资源加载": "engine", "14程序化生成": "engine",
    "18程序设计": "software", "18C": "software", "18C++": "software", "18C#": "software",
    "18Rust": "software", "18Lua": "software", "18Python": "software", "18JavaScript": "software",
    "18类型系统": "software", "18编程范式": "software", "18内存管理": "software",
    "18软件架构": "software", "18设计模式": "software", "18反模式": "software",
    "18软件工程": "software", "18调试与诊断": "software", "18性能优化": "software",
    "24数学基础": "math", "24线性代数": "math", "24概率论": "math", "24数理统计": "math",
    "24最优化理论": "math",
}

old_domains = read(SRC / "domains.json")
used = set(r[0] for r in ROOTS)
new_roots = {rid: {"id": rid, "name": name, "children": []} for rid, name in ROOTS}
id_map = {}

def slug(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "node"
    cand = base
    i = 2
    while cand in used:
        cand = f"{base}-{i}"
        i += 1
    used.add(cand)
    return cand

def place_under(node, tgt):
    if node["id"] in OVERRIDE:
        tgt = OVERRIDE[node["id"]]
    nid = slug(f"{tgt}-{node['name']}")
    id_map[node["id"]] = nid
    out = {"id": nid, "name": node["name"]}
    kids = []
    for ch in node.get("children") or []:
        child_tgt = OVERRIDE.get(ch["id"], tgt)
        if child_tgt == tgt:
            kids.append(place_under(ch, tgt))
        else:
            place(ch, None)
    if kids:
        out["children"] = kids
    return out

def place(node, inherited):
    if node["id"] in OVERRIDE:
        tgt = OVERRIDE[node["id"]]
    elif inherited:
        tgt = inherited
    else:
        tgt = ROOT_MAP.get(node["id"], "humanities")
    nid = slug(f"{tgt}-{node['name']}")
    id_map[node["id"]] = nid
    out = {"id": nid, "name": node["name"]}
    kids = []
    moved = []
    for ch in node.get("children") or []:
        child_tgt = OVERRIDE.get(ch["id"], tgt)
        if child_tgt == tgt:
            kids.append(place_under(ch, tgt))
        else:
            moved.append(ch)
    if kids:
        out["children"] = kids
    new_roots[tgt]["children"].append(out)
    for ch in moved:
        place(ch, None)

for root in old_domains:
    place(root, None)

extras = {
    "math": [("ito-calculus", "随机分析"), ("stochastic-processes", "随机过程"), ("topology-math", "拓扑学")],
    "science": [("cybernetics", "控制论"), ("information-theory", "信息论"), ("neuroscience", "神经科学"), ("logic-foundations", "逻辑学")],
    "econ": [("financial-mathematics", "金融数学")],
    "engine": [("asset-pipeline", "资源管线")],
    "cs": [("cryptography", "密码学")],
}
for rid, items in extras.items():
    for eid, name in items:
        if eid not in used:
            used.add(eid)
            new_roots[rid]["children"].append({"id": eid, "name": name})

domains = [new_roots[rid] for rid, _ in ROOTS]
write(NEW / "data/taxonomy/domains.json", domains)

old_types = read(SRC / "types.json")
type_by_id = {t["id"]: t for t in old_types}
groups = [
    ("basics", "基础知识", ["concept", "theory", "principle", "law", "model"]),
    ("math-types", "数学", ["function", "mathematical-model", "parameter"]),
    ("computing", "计算技术", ["algorithm", "technology"]),
    ("software-types", "软件开发", ["framework", "pattern", "anti-pattern", "component", "tool"]),
    ("game-types", "游戏设计", ["genre", "game-tag", "mechanic", "system"]),
    ("art-types", "艺术", ["style", "art-movement", "technique", "material", "asset"]),
    ("anim-types", "动画与特效", ["action", "visual-effect", "animation-effect", "audio-effect"]),
    ("production-types", "制作与产业", ["method", "business-model"]),
    ("data-types", "数据", ["metric"]),
    ("descriptor-types", "创作描述", ["descriptor", "emotion", "atmosphere", "archetype", "trope", "setting"]),
]
placed = set()
types = []
for gid, gname, members in groups:
    children = []
    for mid in members:
        if mid in type_by_id:
            children.append({"id": mid, "name": type_by_id[mid]["name"]})
            placed.add(mid)
    types.append({"id": gid, "name": gname, "children": children})
leftover = [t for t in old_types if t["id"] not in placed]
if leftover:
    types.append({"id": "other-types", "name": "其他", "children": [{"id": t["id"], "name": t["name"]} for t in leftover]})
write(NEW / "data/taxonomy/types.json", types)

terms = []
for pth in sorted((SRC / "terms").rglob("*.json")):
    terms.extend(read(pth))

KEEP_REPEAT = re.compile(r"(?i)\b(\w+)[-\s]+(?:to|versus|within|for|on|the|reverse)[-\s]+\1\b")

def repair(t):
    en = t["en"]
    zh = t["zh"]
    return en, zh, False
    if KEEP_REPEAT.search(en):
        return en, zh, False
    words = en.split()
    if len(words) < 3:
        return en, zh, False
    for k in range(1, 3):
        if len(words) <= k + 1:
            continue
        tail = words[-k:]
        head = words[:k]
        if [w.casefold() for w in tail] == [w.casefold() for w in head]:
            new_en = " ".join(words[:-k])
            frag = " ".join(tail)
            new_zh = zh
            if re.match(r"^[A-Za-z]", zh) and not zh.casefold().startswith(frag.casefold()):
                new_zh = frag + zh
            return new_en, new_zh, True
    return en, zh, False

def norm(s):
    return re.sub(r"[\W_]", "", s.casefold())

repaired = []
built = []
skipped = 0
for t in terms:
    en, zh, changed = repair(t)
    if changed:
        repaired.append((t["en"], t["zh"], en, zh))
    domains_new = []
    for d in t["domains"]:
        nd = id_map.get(d)
        if nd and nd not in domains_new:
            domains_new.append(nd)
    if not domains_new:
        skipped += 1
        continue
    item = {
        "en": en,
        "zh": zh,
        "domains": domains_new,
        "technologies": list(t.get("technologies") or []),
        "types": list(t.get("types") or []),
    }
    if t.get("aliases"):
        item["aliases"] = list(t["aliases"])
    if t.get("sources"):
        item["sources"] = list(t["sources"])
    built.append(item)

merged = {}
order = []
for item in built:
    key = (norm(item["en"]), item["zh"])
    if key in merged:
        cur = merged[key]
        for field in ("domains", "technologies", "types", "aliases", "sources"):
            for v in item.get(field, []):
                cur.setdefault(field, [])
                if v not in cur[field]:
                    cur[field].append(v)
    else:
        merged[key] = item
        order.append(key)

final = [merged[k] for k in order]

adds = [
    ("Ito's Lemma", "伊藤引理", ["ito-calculus"], ["concept"]),
    ("Kelly Criterion", "凯利公式", ["financial-mathematics"], ["concept"]),
    ("Cybernetics", "控制论", ["cybernetics"], ["theory"]),
    ("Information Theory", "信息论", ["information-theory"], ["theory"]),
    ("Neuroscience", "神经科学", ["neuroscience"], ["concept"]),
    ("YooAsset", "YooAsset 资源管理", ["asset-pipeline"], ["tool"]),
    ("Cryptography", "密码学", ["cryptography"], ["concept"]),
    ("Logic", "逻辑学", ["logic-foundations"], ["concept"]),
    ("Attention Mechanism", "注意力机制", ["ai"], ["method"]),
    ("Student's t-Distribution", "学生 t 分布", ["math"], ["concept"]),
    ("Stationary Time Series", "平稳时间序列", ["stochastic-processes"], ["concept"]),
    ("DOTS", "DOTS 面向数据技术栈", ["engine"], ["technology"]),
    ("Topology", "拓扑学", ["topology-math"], ["concept"]),
]
existing_en = {norm(t["en"]) for t in final}
existing_zh = {t["zh"] for t in final}
added = []
for en, zh, doms, types_ in adds:
    if norm(en) in existing_en or zh in existing_zh:
        continue
    final.append({"en": en, "zh": zh, "domains": doms, "technologies": [], "types": types_})
    added.append(en)

used_ids = set()
def make_id(name):
    text = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "term"
    cand = base
    i = 2
    while cand in used_ids:
        cand = f"{base}-{i}"
        i += 1
    used_ids.add(cand)
    return cand

for t in final:
    t["id"] = make_id(t["en"])

parent = {}
def walk(nodes, root):
    for n in nodes:
        parent[n["id"]] = root
        walk(n.get("children") or [], root)
for r in domains:
    parent[r["id"]] = r["id"]
    walk(r.get("children") or [], r["id"])

groups_out = defaultdict(list)
for t in final:
    root = parent.get(t["domains"][0], "humanities")
    groups_out[root].append(t)

terms_root = NEW / "data/terms"
if terms_root.exists():
    for fp in terms_root.rglob("*.json"):
        fp.unlink()

for root, items in groups_out.items():
    folder = terms_root / root
    folder.mkdir(parents=True, exist_ok=True)
    size = 80
    for i in range(0, len(items), size):
        write(folder / f"batch-{i//size+1:03d}.json", items[i:i+size])

report = {
    "source_terms": len(terms),
    "output_terms": len(final),
    "repaired": len(repaired),
    "skipped_unmapped": skipped,
    "added": added,
    "mapped_domains": len(id_map),
    "repairs": [{"old_en": a, "old_zh": b, "new_en": c, "new_zh": d} for a, b, c, d in repaired],
}
write(NEW / "data/maintenance/rebuild-report.json", report)
print(json.dumps({k: v for k, v in report.items() if k != "repairs"}, ensure_ascii=False, indent=2))
print("--- repairs ---")
for row in repaired:
    print(" | ".join(row))
