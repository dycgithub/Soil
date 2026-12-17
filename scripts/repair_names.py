# -*- coding: utf-8 -*-
import json
from pathlib import Path

NEW = Path(r"E:\对话Prompt\Soil-new")
TERMS = NEW / "data" / "terms"

def read(p):
    return json.loads(Path(p).read_text("utf-8-sig"))

def write(p, obj):
    Path(p).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", "utf-8")

FIX = {
    ("Final Qualifier Final", "限定符"): ("Final Qualifier", "限定符"),
    ("Python C Extension Python", "C扩展"): ("Python C Extension", "Python C扩展"),
    ("Cochran Q Test Cochran", "Q检验"): ("Cochran Q Test", "Cochran Q检验"),
    ("Hotelling T Squared Test Hotelling", "T平方检验"): ("Hotelling T Squared Test", "Hotelling T平方检验"),
    ("Hotelling T Squared Hotelling", "T平方"): ("Hotelling T Squared", "Hotelling T平方"),
    ("SSA Phi Function SSA", "Phi函数"): ("SSA Phi Function", "SSA Phi函数"),
    ("Erlang C Formula Erlang", "C公式"): ("Erlang C Formula", "Erlang C公式"),
    ("Erlang B Formula Erlang", "B公式"): ("Erlang B Formula", "Erlang B公式"),
    ("CIE xyY CIE", "xyY空间"): ("CIE xyY", "CIE xyY空间"),
    ("CIE LCh CIE", "LCh空间"): ("CIE LCh", "CIE LCh空间"),
    ("CIE UVW CIE", "UVW空间"): ("CIE UVW", "CIE UVW空间"),
    ("von Kries adaptation von", "Kries适应"): ("von Kries adaptation", "von Kries适应"),
    ("Delta E 76 Delta E", "76色差"): ("Delta E 76", "Delta E 76色差"),
    ("Delta E 94 Delta E", "94色差"): ("Delta E 94", "Delta E 94色差"),
    ("Delta E 2000 Delta E", "2000色差"): ("Delta E 2000", "Delta E 2000色差"),
    ("MSL simdgroup MSL", "SIMD组"): ("MSL simdgroup", "MSL SIMD组"),
    ("WebGL alpha premultiplication WebGL", "Alpha预乘"): ("WebGL alpha premultiplication", "WebGL Alpha预乘"),
    ("Wide and deep model Wide and", "Deep模型"): ("Wide and deep model", "Wide and Deep模型"),
    ("So What Chord So", "What和弦"): ("So What Chord", "So What和弦"),
    ("Kenny Barron Voicing Kenny", "Barron和弦排列"): ("Kenny Barron Voicing", "Kenny Barron和弦排列"),
    ("McCoy Tyner Voicing McCoy", "Tyner和弦排列"): ("McCoy Tyner Voicing", "McCoy Tyner和弦排列"),
    ("Burst AOT Settings Burst", "AOT设置"): ("Burst AOT Settings", "Burst AOT设置"),
    ("Godot PCK Pack Godot", "PCK打包"): ("Godot PCK Pack", "Godot PCK打包"),
    ("Godot ZIP Pack Godot", "ZIP打包"): ("Godot ZIP Pack", "Godot ZIP打包"),
    ("Godot GPU Particles Debug Godot", "GPU粒子调试"): ("Godot GPU Particles Debug", "Godot GPU粒子调试"),
    ("Godot ENetMultiplayerPeer Godot", "ENet多人对等体"): ("Godot ENetMultiplayerPeer", "Godot ENet多人对等体"),
    ("Godot WebSocketPeer Godot", "WebSocket对等体"): ("Godot WebSocketPeer", "Godot WebSocket对等体"),
    ("Cocos Spine Skeleton Cocos", "Spine骨骼"): ("Cocos Spine Skeleton", "Cocos Spine骨骼"),
    ("Blender Python API Blender", "Python接口"): ("Blender Python API", "Blender Python接口"),
    ("Blender UV Editor Blender", "UV编辑器"): ("Blender UV Editor", "Blender UV编辑器"),
    ("Blender Alembic Cache Blender", "Alembic缓存"): ("Blender Alembic Cache", "Blender Alembic缓存"),
    ("Blender USD Import Blender", "USD导入"): ("Blender USD Import", "Blender USD导入"),
    ("Blender USD Export Blender", "USD导出"): ("Blender USD Export", "Blender USD导出"),
    ("Blender FBX Export Blender", "FBX导出"): ("Blender FBX Export", "Blender FBX导出"),
    ("Blender GLTF Export Blender", "glTF导出"): ("Blender GLTF Export", "Blender glTF导出"),
    ("Godot XRServer Godot", "XR服务器"): ("Godot XRServer", "Godot XR服务器"),
    ("Godot ENetConnection Godot", "ENet连接"): ("Godot ENetConnection", "Godot ENet连接"),
    ("Godot JSON Godot", "JSON工具"): ("Godot JSON", "Godot JSON工具"),
    ("Godot XMLParser Godot", "XML解析器"): ("Godot XMLParser", "Godot XML解析器"),
    ("Godot HTTPRequest Godot", "HTTP请求"): ("Godot HTTPRequest", "Godot HTTP请求"),
    ("Chaos Niagara Interface Chaos", "Niagara接口"): ("Chaos Niagara Interface", "Chaos Niagara接口"),
    ("RBD Bullet Solver RBD", "Bullet求解器"): ("RBD Bullet Solver", "RBD Bullet求解器"),
    ("CryEngine C++ Component CryEngine", "C++组件"): ("CryEngine C++ Component", "CryEngine C++组件"),
    ("O3DE Atom Renderer O3DE", "Atom渲染器"): ("O3DE Atom Renderer", "O3DE Atom渲染器"),
    ("O3DE PhysX Gem O3DE", "PhysX功能宝石"): ("O3DE PhysX Gem", "O3DE PhysX功能宝石"),
    ("Game Show Game", "游戏节目游戏"): ("Game Show", "游戏节目"),
    ("JPEG 2000 JPEG", "2000编码标准"): ("JPEG 2000", "JPEG 2000编码标准"),
    ("Kino Flo Light Kino", "Flo灯"): ("Kino Flo Light", "Kino Flo灯"),
}

MERGE = {
    ("CIE XYZ CIE", "XYZ空间"): ("CIE XYZ", "CIE三刺激值色彩空间"),
    ("CIE Luv CIE", "Luv空间"): ("CIELUV", "CIE均匀色度空间"),
    ("CIE Lab CIE", "Lab空间"): ("CIELAB", "CIE明度红绿黄蓝色彩空间"),
    ("van der Corput sequence van der", "Corput序列"): ("Van der Corput Sequence", "范德科普特序列"),
    ("Policy gradient policy", "策略梯度策略"): ("Policy Gradient", "策略梯度"),
    ("Niagara GPU Simulation Niagara", "GPU模拟"): ("Niagara GPU Simulation", "Niagara GPU 模拟"),
    ("Niagara CPU Simulation Niagara", "CPU模拟"): ("Niagara CPU Simulation", "Niagara CPU 模拟"),
    ("Fast R-CNN Fast", "R-CNN模型"): ("Fast R-CNN", "Fast R-CNN 目标检测器"),
    ("OpenCV CUDA Module OpenCV", "CUDA模块"): ("OpenCV CUDA Module", "OpenCV CUDA 模块"),
    ("Mann Whitney U Test MannWhitney", "U检验"): ("Mann-Whitney U Test", "曼–惠特尼 U 检验"),
}

files = sorted(TERMS.rglob("*.json"))
groups = {fp: read(fp) for fp in files}
index = {}
for fp, items in groups.items():
    for t in items:
        index.setdefault((t["en"], t["zh"]), []).append(t)

fixed = []
missing = []
for key, repl in FIX.items():
    hits = index.get(key, [])
    if len(hits) != 1:
        missing.append((key, len(hits)))
        continue
    hits[0]["en"], hits[0]["zh"] = repl
    fixed.append(repl)

merged = []
drop = set()
for bad, good in MERGE.items():
    bads = index.get(bad, [])
    goods = index.get(good, [])
    if len(bads) != 1 or len(goods) != 1:
        missing.append((bad, len(bads), good, len(goods)))
        continue
    src, dst = bads[0], goods[0]
    for field in ("domains", "technologies", "types", "aliases", "sources"):
        for v in src.get(field, []):
            dst.setdefault(field, [])
            if v not in dst[field]:
                dst[field].append(v)
    drop.add(id(src))
    merged.append((bad[0], good[0]))

for fp, items in groups.items():
    kept = [t for t in items if id(t) not in drop]
    if kept:
        write(fp, kept)
    else:
        fp.unlink()

print("fixed", len(fixed))
print("merged", len(merged))
print("missing", missing)
