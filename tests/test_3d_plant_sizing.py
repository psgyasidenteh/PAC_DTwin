"""
Automated verification suite for the 1:1 Metric 3D Industrial Plant Digital Twin.
Validates:
1. All 26 primary Aspen Dual-Twin assets from equipmentData.js exist in plantSpecs.js and equipmentBuilders.js
2. Real vendor engineering dimensions (1 Three.js unit = 1.0 m)
3. Zero 3D AABB collisions across all placed equipment footprints (excluding bridge conveyors)
4. All PIPE_ROUTES streamId references exist in streamsData.js
5. Runtime hygiene: .tick() (zero .step()), InstancedMesh usage, balanced JS brackets, valid ES imports,
   zero stale ?v=2.x imports, and zero personnel/truck builders.
"""

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def load_equipment_specs():
    text = (ROOT / 'js/3d/plantSpecs.js').read_text(encoding='utf-8')
    m = re.search(r'export const EQUIPMENT_SPECS = \{(.*?)\n\};', text, re.S)
    assert m, 'EQUIPMENT_SPECS block not found in plantSpecs.js'
    body = m.group(1)

    specs = {}
    # Extract each top-level entry "TAG": { ... }
    pattern = re.compile(r'  "([A-Z0-9-]+)":\s*\{(.*?)\n  \},', re.S)
    for tag, block in pattern.findall(body):
        pos_m = re.search(r'"pos":\s*\[([^\]]+)\]', block)
        fp_m = re.search(r'"footprint":\s*\[([^\]]+)\]', block)
        assert pos_m and fp_m, f'Missing pos/footprint for {tag}'
        pos = [float(x.strip()) for x in pos_m.group(1).split(',')]
        fp = [float(x.strip()) for x in fp_m.group(1).split(',')]
        bridge = bool(re.search(r'"allowBridgeOverlap":\s*true', block))
        dims_m = re.search(r'"dims":\s*(\{[^}]+\})', block)
        dims = json.loads(dims_m.group(1)) if dims_m else {}
        specs[tag] = {'pos': pos, 'footprint': fp, 'allowBridgeOverlap': bridge, 'dims': dims}
    assert len(specs) >= 40, f'Expected >= 40 equipment specs, got {len(specs)}'
    return specs


def strip_js_comments_and_strings(src):
    """Lightweight tokenizer stripping comments and strings for bracket-balance checking."""
    out = []
    i = 0
    n = len(src)
    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ''
        if ch == '/' and nxt == '/':
            i += 2
            while i < n and src[i] != '\n':
                i += 1
        elif ch == '/' and nxt == '*':
            i += 2
            while i + 1 < n and not (src[i] == '*' and src[i + 1] == '/'):
                i += 1
            i += 2
        elif ch in ('"', "'", '`'):
            quote = ch
            i += 1
            while i < n:
                if src[i] == '\\':
                    i += 2
                    continue
                if src[i] == quote:
                    i += 1
                    break
                i += 1
        else:
            out.append(ch)
            i += 1
    return ''.join(out)


def check_balanced(path):
    src = path.read_text(encoding='utf-8')
    cleaned = strip_js_comments_and_strings(src)
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in cleaned:
        if ch in '([{':
            stack.append(ch)
        elif ch in ')]}':
            assert stack and stack[-1] == pairs[ch], f'Unbalanced bracket {ch!r} in {path}'
            stack.pop()
    assert not stack, f'Unclosed brackets {stack} in {path}'


def test_primary_twin_coverage():
    eq_text = (ROOT / 'js/data/equipmentData.js').read_text(encoding='utf-8')
    primary_tags = re.findall(r'^\s*["\']([A-Z]+-\d+)["\']:\s*\{', eq_text, re.M)
    assert len(primary_tags) == 26, f'Expected 26 primary tags, got {len(primary_tags)}'

    specs = load_equipment_specs()
    builders = (ROOT / 'js/3d/equipmentBuilders.js').read_text(encoding='utf-8')
    for tag in primary_tags:
        assert tag in specs, f'Primary twin {tag} missing from plantSpecs.js'
        assert f"'{tag}'" in builders or f'"{tag}"' in builders, f'Primary twin {tag} missing builder in equipmentBuilders.js'
    print(f'[PASS] Test 1: All {len(primary_tags)} primary twins present in specs & builders ({len(specs)} total 3D assets)')


def test_vendor_engineering_dimensions():
    specs = load_equipment_specs()
    checks = [
        ('RK-201', 'length', 22.0, 22.0),
        ('RK-201', 'od', 1.80, 1.90),
        ('CL-201', 'length', 4.4, 4.6),
        ('CL-201', 'od', 0.58, 0.62),
        ('CR-101', 'width', 1.55, 1.65),
        ('CR-101', 'height', 1.60, 1.75),
        ('CY-301', 'diameter', 0.38, 0.45),
        ('BH-301', 'width', 1.15, 1.25),
        ('SC-301', 'od', 0.60, 0.70),
        ('SC-301', 'height', 3.6, 4.0),
        ('ST-301', 'height', 16.0, 18.0),
        ('ML-501', 'od', 1.50, 1.62),
        ('ML-501', 'length', 2.75, 2.85),
        ('HC-501', 'diameter', 0.28, 0.32),
        ('R-601', 'od', 2.30, 2.42),
        ('R-602', 'od', 2.30, 2.42),
        ('FP-601', 'length', 4.70, 4.90),
        ('FP-601', 'plates', 40, 40),
        ('TK-601', 'od', 3.00, 3.20),
        ('TK-601', 'cylH', 5.00, 5.40),
        ('R-701', 'od', 2.05, 2.15),
        ('R-702', 'od', 2.50, 2.62),
        ('E-701', 'od', 0.35, 0.42),
        ('E-701', 'length', 3.10, 3.30),
        ('TK-702', 'od', 3.25, 3.40),
        ('TK-702', 'cylH', 6.10, 6.40),
    ]
    for tag, key, lo, hi in checks:
        val = specs[tag]['dims'][key]
        assert lo <= val <= hi, f'{tag}.dims.{key}={val} outside vendor range [{lo}, {hi}]'
    print(f'[PASS] Test 2: All {len(checks)} vendor 1:1 metric dimension checks passed')


def test_zero_3d_aabb_collisions():
    specs = load_equipment_specs()
    items = [(t, s) for t, s in specs.items() if not s['allowBridgeOverlap']]
    collisions = []
    for i in range(len(items)):
        t1, s1 = items[i]
        x1, y1, z1 = s1['pos']
        w1, h1, d1 = s1['footprint']
        a_min = (x1 - w1 / 2, y1, z1 - d1 / 2)
        a_max = (x1 + w1 / 2, y1 + h1, z1 + d1 / 2)
        for j in range(i + 1, len(items)):
            t2, s2 = items[j]
            x2, y2, z2 = s2['pos']
            w2, h2, d2 = s2['footprint']
            b_min = (x2 - w2 / 2, y2, z2 - d2 / 2)
            b_max = (x2 + w2 / 2, y2 + h2, z2 + d2 / 2)
            ox = a_min[0] < b_max[0] and a_max[0] > b_min[0]
            oy = a_min[1] < b_max[1] and a_max[1] > b_min[1]
            oz = a_min[2] < b_max[2] and a_max[2] > b_min[2]
            if ox and oy and oz:
                collisions.append((t1, t2))
    assert not collisions, f'3D AABB collisions detected: {collisions}'
    print(f'[PASS] Test 3: Zero 3D AABB collisions across {len(items)} equipment bounding boxes')


def test_pipe_stream_integrity():
    st_text = (ROOT / 'js/data/streamsData.js').read_text(encoding='utf-8')
    valid_ids = set(re.findall(r'id:\s*["\']([^"\']+)["\']', st_text))
    ps_text = (ROOT / 'js/3d/plantSpecs.js').read_text(encoding='utf-8')
    route_ids = re.findall(r"streamId:\s*'([^']+)'", ps_text)
    assert len(route_ids) >= 35, f'Expected >= 35 pipe routes, got {len(route_ids)}'
    missing = [sid for sid in route_ids if sid not in valid_ids]
    assert not missing, f'PIPE_ROUTES references unknown stream IDs: {missing}'
    print(f'[PASS] Test 4: All {len(route_ids)} PIPE_ROUTES stream IDs verified in streamsData.js')


def test_runtime_hygiene_and_syntax():
    main_js = (ROOT / 'js/plant3dMain.js').read_text(encoding='utf-8')
    assert '.tick(' in main_js, 'plant3dMain.js must call engine.tick()'
    assert '.step(' not in main_js, 'plant3dMain.js still contains broken .step() call!'
    assert '?v=2.' not in main_js, 'plant3dMain.js contains stale ?v=2.x import'

    inst_js = (ROOT / 'js/3d/instancedBuilder.js').read_text(encoding='utf-8')
    assert 'THREE.InstancedMesh' in inst_js, 'instancedBuilder.js must use THREE.InstancedMesh'

    rend_js = (ROOT / 'js/ui/plant3dRenderer.js').read_text(encoding='utf-8')
    assert 'InstancedBatchManager' in rend_js and 'batch.flush(' in rend_js, 'plant3dRenderer.js must flush InstancedBatchManager'

    html = (ROOT / 'plant3d.html').read_text(encoding='utf-8')
    assert 'plant3dMain.js?v=4.0.0' in html, 'plant3d.html must load plant3dMain.js?v=4.0.0'
    assert '3,580.3' in html, 'plant3d.html must display updated Aspen PAC output default'

    files = [
        ROOT / 'js/3d/plantSpecs.js',
        ROOT / 'js/3d/materialLibrary.js',
        ROOT / 'js/3d/instancedBuilder.js',
        ROOT / 'js/3d/equipmentBuilders.js',
        ROOT / 'js/ui/plant3dRenderer.js',
        ROOT / 'js/plant3dMain.js',
    ]
    for f in files:
        check_balanced(f)
        src = f.read_text(encoding='utf-8')
        assert '?v=2.' not in src, f'Stale ?v=2.x import in {f.name}'
        # Ensure relative ES imports resolve to real files
        for imp in re.findall(r"from\s+['\"](\.[^'\"]+)['\"]", src):
            clean = imp.split('?')[0]
            target = (f.parent / clean).resolve()
            assert target.exists(), f'Broken import {imp} in {f.name}'
        # Ensure no personnel/people or loading trucks were re-added
        lower = src.lower()
        assert 'addperson' not in lower and 'hard_hat' not in lower and 'loadingtruck' not in lower and 'tankertruck' not in lower, f'Forbidden people/truck geometry in {f.name}'

    print(f'[PASS] Test 5: Syntax, ES imports, .tick() fix, InstancedMesh, and constraints verified across {len(files)} modules')


if __name__ == '__main__':
    try:
        test_primary_twin_coverage()
        test_vendor_engineering_dimensions()
        test_zero_3d_aabb_collisions()
        test_pipe_stream_integrity()
        test_runtime_hygiene_and_syntax()
        print('\nALL 5 3D PLANT SIZING & HYGIENE TESTS PASSED!')
    except AssertionError as e:
        print(f'[FAIL] {e}')
        sys.exit(1)
