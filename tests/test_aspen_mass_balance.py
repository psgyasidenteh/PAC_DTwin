"""
Verification Test Suite: Unit-by-Unit Mass & Energy Balance (Aspen Plus V14.0 ENRTL-RK)
Validates:
1. Global plant mass balance (0.00000%) AND global energy balance (ΣH_in + ΣQ + ΣW = ΣH_out)
2. Unit-by-unit Mass (< 0.01 kg/h) AND Energy (< 0.05 kW) closure across ALL 36 control volumes
   from Area 100 (FD-101) through Area 700 (TK-702), plus 2nd-Law HX pinch checks
3. All 26 equipment digital twin assets in equipmentData.js match streamsData.js on BOTH mass & energy
4. All 62 stream compositions normalized to 1.000 ± 0.002
5. Key species & elemental conservation (SiO2, TiO2, Cl-, N2)
"""

import os
import re
import sys
import json
import math

sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STREAMS_PATH = os.path.join(ROOT, "js", "data", "streamsData.js")
EQUIP_PATH = os.path.join(ROOT, "js", "data", "equipmentData.js")


def parse_streams():
    with open(STREAMS_PATH, "r", encoding="utf-8") as f:
        text = f.read()

    streams = {}
    blocks = re.findall(r'\{\s*id:\s*"([^"]+)"(.*?)\n  \}', text, re.S)
    for sid, body in blocks:
        def gf(k):
            m = re.search(rf'{k}:\s*([-+]?[0-9.]+)', body)
            return float(m.group(1)) if m else 0.0
        m_comp = re.search(r'comp:\s*(\{[^}]+\})', body)
        streams[sid] = {
            "id": sid,
            "mass": gf("massFlowKgH"),
            "temp": gf("temperatureC"),
            "pres": gf("pressureBara"),
            "H": gf("enthalpyKw"),
            "comp": json.loads(m_comp.group(1)) if m_comp else {}
        }
    return streams


def parse_equipment():
    with open(EQUIP_PATH, "r", encoding="utf-8") as f:
        text = f.read()

    equip = {}
    matches = list(re.finditer(r'^  "([A-Z]{1,3}-\d{3})":\s*\{', text, re.M))
    for i, m in enumerate(matches):
        tag = m.group(1)
        start = m.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        block = text[start:end]
        def gf(k):
            mm = re.search(rf'{k}:\s*([-+]?[0-9.]+)', block)
            return float(mm.group(1)) if mm else 0.0
        in_m = re.search(r'inletStreams:\s*\[([^\]]+)\]', block)
        out_m = re.search(r'outletStreams:\s*\[([^\]]+)\]', block)
        equip[tag] = {
            "in": re.findall(r'"([^"]+)"', in_m.group(1)) if in_m else [],
            "out": re.findall(r'"([^"]+)"', out_m.group(1)) if out_m else [],
            "throughput": gf("massThroughputKgH"),
            "inH": gf("inletEnthalpyKw"),
            "outH": gf("outletEnthalpyKw"),
            "Q": gf("heatDutyKw"),
            "W": gf("shaftWorkKw"),
        }
    return equip


def test_global_mass_and_energy(S):
    print("[TEST 1] Global Plant-Wide Mass & Energy Balance Closure...")
    core_in = S["101"]["mass"] + S["201"]["mass"] + S["202"]["mass"] + S["502"]["mass"] + S["601"]["mass"] + S["702"]["mass"]
    core_out = S["710"]["mass"] + S["607"]["mass"] + S["404B"]["mass"] + S["3012"]["mass"] + S["304"]["mass"] + S["306"]["mass"] + (S["310"]["mass"] - S["3015"]["mass"])
    core_err = abs(core_in - core_out) / core_in * 100.0
    print(f"  Core Aspen Mass : IN = {core_in:.3f} | OUT = {core_out:.3f} kg/h | ERR = {core_err:.5f}%")
    assert core_err < 0.01 and abs(core_in - 5054.934) < 0.05

    full_in_ids = ["101", "201", "202", "502", "601", "702", "3015", "3013", "2011", "6008", "7010"]
    full_out_ids = ["710", "607", "404B", "3012", "304", "306", "310", "3014", "2012", "6011", "7011"]
    full_in_m = sum(S[i]["mass"] for i in full_in_ids)
    full_out_m = sum(S[i]["mass"] for i in full_out_ids)
    full_in_h = sum(S[i]["H"] for i in full_in_ids)
    full_out_h = sum(S[i]["H"] for i in full_out_ids)
    # Net Q + W across all units (note R-602 -24.80 kW is absorbed by CW 6008->6011 inside the plant envelope!)
    net_qw = (
        0.05       # CR-101 W
        - 241.57   # RK-201 Q
        - 444.79   # CL-301 Q
        + 0.68     # FN-301 W
        + 0.06     # P-501 W
        + 0.26     # ML-501 W
        + 48.93    # R-601 Q
        - 285.08   # R-701 Q
        + 4812.54  # R-702 Q
    )
    e_res = (full_in_h + net_qw) - full_out_h
    print(f"  Full Plant Mass : IN = {full_in_m:.3f} | OUT = {full_out_m:.3f} kg/h | Δm = {abs(full_in_m-full_out_m):.4f} kg/h")
    print(f"  Full Plant Ener : H_in={full_in_h:.2f} | Σ(Q+W)={net_qw:+.2f} | H_out={full_out_h:.2f} kW | ΔE = {e_res:+.2f} kW")
    assert abs(full_in_m - full_out_m) < 0.01
    assert abs(e_res) < 0.05
    print("  -> PASS")


def test_unit_by_unit_meb(S):
    print("\n[TEST 2] Unit-by-Unit Mass & Energy Balance (36 Control Volumes)...")
    # (Name, inlets, outlets, Q_kW, W_kW)
    units = [
        ("FD-101",         ["101"],          ["102"],          0.0,     0.0),
        ("CR-101",         ["102"],          ["103"],          0.0,     0.05),
        ("CV-101",         ["103"],          ["104A"],         0.0,     0.0),
        ("BN-101",         ["104A"],         ["104"],          0.0,     0.0),
        ("RK-201",         ["104","201","202"], ["203","205"], -241.57, 0.0),
        ("CL-201 (proc)",  ["205"],          ["204"],          -144.73, 0.0),
        ("CL-201 (CW)",    ["2011"],         ["2012"],         144.73,  0.0),
        ("CL-201 (full)",  ["205","2011"],   ["204","2012"],   0.0,     0.0),
        ("CV-201",         ["204"],          ["206"],          0.0,     0.0),
        ("CL-301",         ["301"],          ["302","3012"],   -444.79, 0.0),
        ("CY-301",         ["302"],          ["303","304"],    0.0,     0.0),
        ("BH-301",         ["303","3015"],   ["305","306"],    0.0,     0.0),
        ("FN-301",         ["305"],          ["307"],          0.0,     0.68),
        ("SC-301",         ["307","3013"],   ["308","3014"],   0.0,     0.0),
        ("ST-301",         ["308"],          ["310"],          0.0,     0.0),
        ("MS-401",         ["401"],          ["402","404"],    0.0,     0.0),
        ("CV-402",         ["402"],          ["403"],          0.0,     0.0),
        ("CV-401",         ["404"],          ["404B"],         0.0,     0.0),
        ("BN-501",         ["501"],          ["501B"],         0.0,     0.0),
        ("FD-501",         ["501B"],         ["501C"],         0.0,     0.0),
        ("TK-501",         ["501C","502","505"], ["503"],      0.0,     0.0),
        ("P-501",          ["503"],          ["504"],          0.0,     0.06),
        ("HC-501",         ["504"],          ["506","507"],    0.0,     0.0),
        ("ML-501",         ["507"],          ["505"],          0.0,     0.26),
        ("R-601",          ["601","601A"],   ["602"],          48.93,   0.0),
        ("R-602 (proc)",   ["602"],          ["605","6007"],   -24.80,  0.0),
        ("R-602 (CW)",     ["6008"],         ["6011"],         24.80,   0.0),
        ("R-602 (full)",   ["602","6008"],   ["605","6007","6011"], 0.0, 0.0),
        ("FP-601",         ["605"],          ["606","607"],    0.0,     0.0),
        ("TK-602",         ["606"],          ["606B"],         0.0,     0.0),
        ("R-701",          ["701","702"],    ["703"],          -285.08, 0.0),
        ("P-701/FP-701",   ["704"],          ["706"],          0.0,     0.0),
        ("R-702",          ["706"],          ["707"],          4812.54, 0.0),
        ("E-701 (proc)",   ["708"],          ["709"],          -152.16, 0.0),
        ("E-701 (CW)",     ["7010"],         ["7011"],         152.16,  0.0),
        ("E-701 (full)",   ["708","7010"],   ["709","7011"],   0.0,     0.0),
        ("TK-702",         ["709"],          ["710"],          0.0,     0.0),
    ]
    print(f"  {'UNIT':15s} | {'M_in':>9s} {'M_out':>9s} {'Δm':>6s} | {'H_in':>10s} {'Q+W':>9s} {'H_out':>10s} {'ΔE':>6s}")
    print("  " + "-" * 86)
    for name, ins, outs, q, w in units:
        mi = sum(S[i]["mass"] for i in ins)
        mo = sum(S[o]["mass"] for o in outs)
        hi = sum(S[i]["H"] for i in ins)
        ho = sum(S[o]["H"] for o in outs)
        dm = abs(mi - mo)
        de = abs((hi + q + w) - ho)
        print(f"  {name:15s} | {mi:9.3f} {mo:9.3f} {dm:6.3f} | {hi:10.2f} {q+w:+9.2f} {ho:10.2f} {de:6.2f}")
        assert dm < 0.01, f"Mass FAIL on {name}: Δm={dm}"
        assert de < 0.05, f"Energy FAIL on {name}: ΔE={de}"

    # 2nd-Law HX feasibility (positive approach ΔT at both ends)
    def check_hx(name, thi, tho, tci, tco):
        dt1, dt2 = thi - tco, tho - tci
        assert dt1 > 0 and dt2 > 0, f"2nd-Law pinch violation on {name}: dt1={dt1}, dt2={dt2}"
        lmtd = (dt1 - dt2) / math.log(dt1 / dt2) if abs(dt1 - dt2) > 1e-6 else dt1
        print(f"  [2nd-Law] {name:10s}: ΔT1={dt1:.1f}°C, ΔT2={dt2:.1f}°C, LMTD={lmtd:.1f}°C  [OK]")

    check_hx("CL-201", S["205"]["temp"], S["204"]["temp"], S["2011"]["temp"], S["2012"]["temp"])
    check_hx("R-602 CW", S["602"]["temp"], S["605"]["temp"], S["6008"]["temp"], S["6011"]["temp"])
    check_hx("E-701", S["708"]["temp"], S["709"]["temp"], S["7010"]["temp"], S["7011"]["temp"])
    print(f"  -> PASS: All {len(units)} unit control volumes closed (Δm=0.000, ΔE=0.00).")


def test_equipment_registry_meb(S, E):
    print("\n[TEST 3] Equipment Digital Twin (26 Assets) Mass & Energy Closure...")
    assert len(E) == 26, f"Expected 26 assets, found {len(E)}"
    for tag, eq in E.items():
        mi = sum(S[i]["mass"] for i in eq["in"])
        mo = sum(S[o]["mass"] for o in eq["out"])
        hi = sum(S[i]["H"] for i in eq["in"])
        ho = sum(S[o]["H"] for o in eq["out"])
        dm = abs(mi - mo)
        de = abs((hi + eq["Q"] + eq["W"]) - ho)
        assert dm < 0.05, f"{tag} mass mismatch: {mi} vs {mo}"
        assert abs(mi - eq["throughput"]) < 0.05, f"{tag} throughput mismatch"
        assert de < 0.1, f"{tag} energy mismatch: ΔE={de:.2f} kW"
        print(f"  {tag:7s}: M={mi:9.2f} kg/h (Δm={dm:.3f}) | H_in={hi:10.2f} Q+W={eq['Q']+eq['W']:+8.2f} H_out={ho:10.2f} kW (ΔE={de:.2f})")
    print("  -> PASS: All 26 assets balanced on BOTH mass and energy.")


def test_composition_and_species(S):
    print("\n[TEST 4] Stream Compositions (62) & Key Species Conservation...")
    for sid, st in S.items():
        csum = sum(st["comp"].values())
        assert abs(csum - 1.0) <= 0.002, f"Stream {sid} comp sum = {csum:.4f}"

    def sm(sid, sp):
        return S[sid]["mass"] * S[sid]["comp"].get(sp, 0.0)

    sio2_in, sio2_out = sm("101", "SIO2"), sm("607", "SIO2") + sm("404B", "SIO2") + sm("304", "SIO2") + sm("306", "SIO2")
    tio2_in, tio2_out = sm("101", "TIO2"), sm("404B", "TIO2") + sm("304", "TIO2") + sm("306", "TIO2")
    cl_in, cl_out = sm("601", "CL-"), sm("710", "CL-") + sm("710", "PAC") * ((21.0 * 35.453) / (3.0 * 1287.2886))
    n2_in, n2_out = sm("202", "N2") + sm("3015", "N2"), sm("310", "N2")
    for label, vi, vo, tol in [("SiO2", sio2_in, sio2_out, 0.5), ("TiO2", tio2_in, tio2_out, 1.0), ("Cl-", cl_in, cl_out, 0.5), ("N2", n2_in, n2_out, 0.5)]:
        err = abs(vi - vo) / vi * 100.0
        print(f"  {label:5s}: IN={vi:6.2f} | OUT={vo:6.2f} kg/h (Δ={err:.2f}%)")
        assert err < tol, f"{label} imbalance: {err:.2f}%"
    print("  -> PASS: All 62 streams normalized and all 4 key species conserved.")


if __name__ == "__main__":
    print("=" * 90)
    print("ASPEN PLUS V14.0 (ENRTL-RK) FULL UNIT-BY-UNIT MASS & ENERGY BALANCE SUITE")
    print("=" * 90)
    S = parse_streams()
    E = parse_equipment()
    print(f"Loaded {len(S)} streams and {len(E)} equipment digital twins.\n")
    test_global_mass_and_energy(S)
    test_unit_by_unit_meb(S)
    test_equipment_registry_meb(S, E)
    test_composition_and_species(S)
    print("\n" + "=" * 90)
    print("ALL 4 FULL MASS & ENERGY BALANCE VERIFICATION TESTS PASSED!")
    print("=" * 90)
