/**
 * PAC DIGITAL TWIN — CAD-GRADE 1:1 METRIC EQUIPMENT BUILDERS
 * Builds all 26 primary Aspen Dual-Twin assets + 16 auxiliary vendor assemblies
 * strictly from js/3d/plantSpecs.js dimensions (1 unit = 1.0 meter).
 * Supports Blender-style Wiremesh X-Ray shells revealing live internal mechanisms.
 * NO personnel and NO loading trucks.
 */

import * as THREE from 'https://esm.sh/three@0.160.0';

export function buildAllEquipment(ctx) {
  const { scene, specs, mats, batch, registerMesh, registerShell, registerAnimated, addTagLabel, addBeacon } = ctx;

  function makeGroup(tag) {
    const spec = specs[tag];
    const g = new THREE.Group();
    g.name = tag;
    g.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    scene.add(g);
    return { g, spec, area: spec.area };
  }

  function addPart(group, geoKey, geoFn, matKey, area, tag, opts = {}) {
    const geo = mats.getGeo(geoKey, geoFn);
    const mat = mats.getMat(matKey);
    const m = new THREE.Mesh(geo, mat);
    if (opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
    if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    m.castShadow = opts.castShadow !== false;
    m.receiveShadow = opts.receiveShadow !== false;
    group.add(m);
    if (tag) registerMesh(m, area, tag, mat);
    if (opts.isShell && tag) registerShell(tag, m, mat);
    return m;
  }

  function addFlangedTank(tag, opts) {
    const { g, spec, area } = makeGroup(tag);
    const r = opts.od * 0.5;
    const h = opts.cylH;
    const baseY = opts.legH || 0.0;
    const shellMat = opts.matKey || 'frpWhite';

    // Concrete ring pad
    addPart(g, `pad_${r.toFixed(2)}`, () => new THREE.CylinderGeometry(r + 0.25, r + 0.30, 0.18, 24), 'concrete', area, tag, { pos: [0, 0.09, 0], castShadow: false });

    // Optional legs
    if (baseY > 0.05) {
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        batch.addBox(spec.pos[0] + Math.cos(ang) * (r * 0.88), baseY * 0.5, spec.pos[2] + Math.sin(ang) * (r * 0.88), 0.14, baseY, 0.14, 'darkSteel', area);
      }
    }

    // Cylindrical shell (X-ray shell)
    addPart(g, `cyl_${r.toFixed(2)}_${h.toFixed(2)}`, () => new THREE.CylinderGeometry(r, r, h, 28), shellMat, area, tag, { pos: [0, baseY + h * 0.5, 0], isShell: true });

    // Band trim if specified
    if (opts.bandMat) {
      addPart(g, `band_${r.toFixed(2)}`, () => new THREE.CylinderGeometry(r + 0.015, r + 0.015, Math.min(0.42, h * 0.14), 28), opts.bandMat, area, tag, { pos: [0, baseY + h * 0.62, 0] });
    }

    // Top domed dished head
    addPart(g, `dome_${r.toFixed(2)}`, () => new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.35), shellMat, area, tag, { pos: [0, baseY + h - r * 0.42, 0], isShell: true });

    // Side bolted manway
    addPart(g, `manway_${(r * 0.22).toFixed(2)}`, () => new THREE.CylinderGeometry(0.26, 0.26, 0.22, 16), 'darkSteel', area, tag, { pos: [0, baseY + 0.72, r + 0.06], rot: [Math.PI / 2, 0, 0] });

    // Internal liquid level visible in X-ray mode
    if (opts.liquidMat) {
      const liqH = h * (opts.fillPct || 0.74);
      addPart(g, `liq_${r.toFixed(2)}_${liqH.toFixed(2)}`, () => new THREE.CylinderGeometry(r * 0.90, r * 0.90, liqH, 20), opts.liquidMat, area, tag, { pos: [0, baseY + liqH * 0.5 + 0.04, 0], castShadow: false });
    }

    // Sight glass level column
    if (opts.sightGlass) {
      addPart(g, `sg_${h.toFixed(2)}`, () => new THREE.CylinderGeometry(0.035, 0.035, h * 0.72, 8), 'windowGlass', area, tag, { pos: [r + 0.12, baseY + h * 0.48, 0.18], castShadow: false });
      batch.addBox(spec.pos[0] + r + 0.06, baseY + h * 0.84, spec.pos[2] + 0.18, 0.18, 0.05, 0.05, 'darkSteel', area);
      batch.addBox(spec.pos[0] + r + 0.06, baseY + h * 0.12, spec.pos[2] + 0.18, 0.18, 0.05, 0.05, 'darkSteel', area);
    }

    // Top circular OSHA handrail + caged ladder for tall tanks
    if (h >= 4.0) {
      batch.addCircularHandrail(spec.pos[0], baseY + h + r * 0.12, spec.pos[2], r - 0.08, area, 16);
      batch.addCagedLadder(spec.pos[0] - r - 0.18, 0.0, spec.pos[2], baseY + h + 0.35, -Math.PI / 2, area);
    }

    // Ultrasonic level transmitter on roof
    addPart(g, 'tx_head', () => new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), 'motorBlue', area, tag, { pos: [r * 0.35, baseY + h + 0.42, 0] });

    if (opts.labelY) addTagLabel(tag, spec.pos[0], opts.labelY, spec.pos[2], area, spec.isPrimaryTwin);
    if (opts.beacon) addBeacon(tag, spec.pos[0] + r * 0.75, baseY + h + 0.55, spec.pos[2]);
    return { g, spec, area };
  }

  function addDinReactor(tag, opts) {
    const { g, spec, area } = makeGroup(tag);
    const r = opts.od * 0.5;
    const vh = opts.vesselH;
    const driveH = opts.driveH;
    const legH = opts.legH || 0.55;
    const shellMat = opts.matKey || 'glassLinedBlue';

    // Support skirt / tubular legs
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      batch.addCylinder(spec.pos[0] + Math.cos(ang) * (r * 0.85), legH * 0.5 + 0.25, spec.pos[2] + Math.sin(ang) * (r * 0.85), 0.08, 0.10, legH + 0.5, 'darkSteel', area, null, 8);
    }

    // Main vessel body + torispherical top/bottom heads (X-ray shell)
    const bodyH = vh * 0.64;
    addPart(g, `rx_body_${r.toFixed(2)}_${bodyH.toFixed(2)}`, () => new THREE.CylinderGeometry(r, r, bodyH, 28), shellMat, area, tag, { pos: [0, legH + vh * 0.50, 0], isShell: true });
    addPart(g, `rx_top_${r.toFixed(2)}`, () => new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), shellMat, area, tag, { pos: [0, legH + vh * 0.82, 0], isShell: true });
    addPart(g, `rx_bot_${r.toFixed(2)}`, () => new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), shellMat, area, tag, { pos: [0, legH + vh * 0.18, 0], isShell: true });

    // Half-pipe / dimpled heating-cooling jacket band
    addPart(g, `rx_jkt_${r.toFixed(2)}_${bodyH.toFixed(2)}`, () => new THREE.CylinderGeometry(r + 0.055, r + 0.055, bodyH * 0.72, 24), 'insulationAlum', area, tag, { pos: [0, legH + vh * 0.48, 0], isShell: true });

    // Body flange ring (bolted DIN 28136 cover joint)
    addPart(g, `rx_flg_${r.toFixed(2)}`, () => new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.11, 24), 'darkSteel', area, tag, { pos: [0, legH + vh * 0.82, 0] });

    // DN500 bolted manway nozzle on top head
    addPart(g, 'dn500_mw', () => new THREE.CylinderGeometry(0.27, 0.27, 0.28, 16), 'stainless', area, tag, { pos: [r * 0.48, legH + vh * 0.96, r * 0.25] });

    // PSV / PSE rupture disc relief riser
    addPart(g, 'psv_riser', () => new THREE.CylinderGeometry(0.06, 0.06, 0.65, 10), 'safetyRed', area, tag, { pos: [-r * 0.45, legH + vh * 1.02, -r * 0.2] });

    // Top agitator stool, gearbox & TEFC drive motor
    addPart(g, 'ag_stool', () => new THREE.CylinderGeometry(0.24, 0.34, 0.42, 16), 'darkSteel', area, tag, { pos: [0, legH + vh + 0.18, 0] });
    addPart(g, 'ag_gear', () => new THREE.BoxGeometry(0.46, 0.38, 0.42), 'motorBlue', area, tag, { pos: [0, legH + vh + 0.54, 0] });
    addPart(g, 'ag_motor', () => new THREE.CylinderGeometry(0.20, 0.20, 0.64, 16), 'motorBlue', area, tag, { pos: [0, legH + vh + 0.98, 0] });

    // X-ray internal liquid & spinning impeller shaft + blades
    const liqH = bodyH * 0.80;
    addPart(g, `rx_liq_${r.toFixed(2)}`, () => new THREE.CylinderGeometry(r * 0.88, r * 0.88, liqH, 18), opts.liquidMat || 'pacLiquid', area, tag, { pos: [0, legH + vh * 0.46, 0], castShadow: false });

    const agGroup = new THREE.Group();
    agGroup.position.set(0, legH + vh * 0.46, 0);
    const shaft = new THREE.Mesh(mats.getGeo(`shaft_${vh.toFixed(2)}`, () => new THREE.CylinderGeometry(0.045, 0.045, vh * 0.82, 10)), mats.getMat('stainless'));
    shaft.position.y = vh * 0.22;
    agGroup.add(shaft);
    const bladeCount = opts.impellerType === 'turbine' ? 6 : 3;
    const bladeW = r * (opts.impellerType === 'hydrofoil' ? 1.15 : 0.95);
    for (let i = 0; i < bladeCount; i++) {
      const b = new THREE.Mesh(mats.getGeo(`blade_${bladeW.toFixed(2)}`, () => new THREE.BoxGeometry(bladeW, 0.16, 0.05)), mats.getMat('stainless'));
      b.rotation.y = (i * Math.PI) / bladeCount;
      b.rotation.z = opts.impellerType === 'hydrofoil' ? 0.32 : 0.0;
      b.position.y = -bodyH * 0.20;
      agGroup.add(b);
    }
    g.add(agGroup);
    registerAnimated(tag, 'rotY', agGroup, opts.rpm || 2.8);

    addTagLabel(tag, spec.pos[0], legH + vh + driveH + 0.55, spec.pos[2], area, spec.isPrimaryTwin);
    addBeacon(tag, spec.pos[0] + r * 0.55, legH + vh + 0.95, spec.pos[2] + r * 0.4);
  }

  function addWarmanPump(tag, isStandby = false) {
    const { g, spec, area } = makeGroup(tag);
    // Concrete pump plinth
    addPart(g, 'pump_pad', () => new THREE.BoxGeometry(1.02, 0.18, 0.68), 'concrete', area, tag, { pos: [0, 0.09, 0], castShadow: false });
    // Baseplate steel skid
    addPart(g, 'pump_skid', () => new THREE.BoxGeometry(0.88, 0.10, 0.56), 'darkSteel', area, tag, { pos: [0, 0.23, 0] });
    // Split bolted volute casing
    addPart(g, 'warman_vol', () => new THREE.CylinderGeometry(0.24, 0.24, 0.26, 16), isStandby ? 'steel' : 'safetyYellow', area, tag, { pos: [0.24, 0.46, 0], rot: [0, 0, Math.PI / 2] });
    // Bearing pedestal
    addPart(g, 'warman_ped', () => new THREE.BoxGeometry(0.42, 0.24, 0.24), 'darkSteel', area, tag, { pos: [-0.08, 0.42, 0] });
    // Overhead C-frame TEFC motor
    addPart(g, 'warman_mot', () => new THREE.CylinderGeometry(0.16, 0.16, 0.44, 14), 'motorBlue', area, tag, { pos: [-0.06, 0.72, 0], rot: [0, 0, Math.PI / 2] });
    // V-belt guard
    addPart(g, 'warman_guard', () => new THREE.BoxGeometry(0.12, 0.42, 0.16), 'safetyYellow', area, tag, { pos: [-0.31, 0.58, 0] });
    addTagLabel(tag, spec.pos[0], 1.25, spec.pos[2], area, spec.isPrimaryTwin);
    if (!isStandby) addBeacon(tag, spec.pos[0], 1.05, spec.pos[2]);
  }

  function addChemPump(tag) {
    const { g, spec, area } = makeGroup(tag);
    addPart(g, 'cp_pad', () => new THREE.BoxGeometry(0.95, 0.14, 0.58), 'concrete', area, tag, { pos: [0, 0.07, 0], castShadow: false });
    addPart(g, 'cp_skid', () => new THREE.BoxGeometry(0.84, 0.08, 0.46), 'darkSteel', area, tag, { pos: [0, 0.18, 0] });
    addPart(g, 'cp_vol', () => new THREE.CylinderGeometry(0.17, 0.17, 0.18, 14), 'reactorTeal', area, tag, { pos: [0.22, 0.38, 0], rot: [0, 0, Math.PI / 2] });
    addPart(g, 'cp_mot', () => new THREE.CylinderGeometry(0.14, 0.14, 0.38, 14), 'motorBlue', area, tag, { pos: [-0.14, 0.38, 0], rot: [0, 0, Math.PI / 2] });
    addTagLabel(tag, spec.pos[0], 1.05, spec.pos[2], area, spec.isPrimaryTwin);
    addBeacon(tag, spec.pos[0], 0.85, spec.pos[2]);
  }

  // =========================================================================
  // AREA 100 — RAW ORE FEEDING, CRUSHING, CONVEYOR & SURGE SILO
  // =========================================================================
  {
    // FD-101 Vibrating Grizzly Feeder
    const { g, spec, area } = makeGroup('FD-101');
    batch.addBox(spec.pos[0], 0.9, spec.pos[2], 2.0, 1.8, 1.15, 'darkSteel', area);
    addPart(g, 'fd_hopper', () => new THREE.CylinderGeometry(1.15, 0.65, 1.1, 4), 'steel', area, 'FD-101', { pos: [-0.25, 2.55, 0], rot: [0, Math.PI / 4, 0], isShell: true });
    addPart(g, 'fd_trough', () => new THREE.BoxGeometry(2.1, 0.36, 1.05), 'safetyYellow', area, 'FD-101', { pos: [0.05, 1.88, 0] });
    addPart(g, 'fd_mot', () => new THREE.CylinderGeometry(0.14, 0.14, 1.32, 12), 'motorBlue', area, 'FD-101', { pos: [-0.1, 1.62, 0], rot: [Math.PI / 2, 0, 0] });
    addPart(g, 'fd_ore', () => new THREE.ConeGeometry(0.75, 0.55, 8), 'oreBauxite', area, 'FD-101', { pos: [-0.25, 2.7, 0] });
    addTagLabel('FD-101', spec.pos[0], 3.7, spec.pos[2], area, true);
  }

  {
    // CR-101 PE-400x600 Jaw Crusher
    const { g, spec, area } = makeGroup('CR-101');
    addPart(g, 'cr_block', () => new THREE.BoxGeometry(2.0, 0.75, 2.0), 'concrete', area, 'CR-101', { pos: [0, 0.375, 0], castShadow: false });
    addPart(g, 'cr_body', () => new THREE.BoxGeometry(1.55, 1.35, 1.18), 'steel', area, 'CR-101', { pos: [0, 1.42, 0], isShell: true });
    addPart(g, 'cr_throat', () => new THREE.BoxGeometry(0.95, 0.42, 0.90), 'darkSteel', area, 'CR-101', { pos: [0, 2.18, 0] });
    // Oscillating swing jaw (visible inside wiremesh)
    const swingJaw = addPart(g, 'cr_jaw', () => new THREE.BoxGeometry(0.18, 1.05, 0.88), 'copperBrass', area, 'CR-101', { pos: [0.12, 1.42, 0], rot: [0, 0, 0.18] });
    registerAnimated('CR-101', 'oscZ', swingJaw, 11.0);
    // Twin Ø1.0 m spoked flywheels (animated)
    const fwGroup = new THREE.Group();
    fwGroup.position.set(0, 1.65, 0);
    for (const zOff of [-0.74, 0.74]) {
      const wheel = new THREE.Mesh(mats.getGeo('fw_1m', () => new THREE.TorusGeometry(0.46, 0.08, 10, 24)), mats.getMat('safetyYellow'));
      wheel.position.z = zOff;
      fwGroup.add(wheel);
      for (let s = 0; s < 3; s++) {
        const spk = new THREE.Mesh(mats.getGeo('fw_spk', () => new THREE.BoxGeometry(0.84, 0.09, 0.06)), mats.getMat('darkSteel'));
        spk.position.z = zOff;
        spk.rotation.z = (s * Math.PI) / 3;
        fwGroup.add(spk);
      }
    }
    g.add(fwGroup);
    registerAnimated('CR-101', 'rotZ', fwGroup, -4.5);
    // 30 kW drive motor
    addPart(g, 'cr_mot', () => new THREE.CylinderGeometry(0.24, 0.24, 0.75, 16), 'motorBlue', area, 'CR-101', { pos: [-0.62, 1.02, 0.88], rot: [0, 0, Math.PI / 2] });
    addTagLabel('CR-101', spec.pos[0], 3.15, spec.pos[2], area, true);
    addBeacon('CR-101', spec.pos[0], 2.75, spec.pos[2]);
  }

  {
    // CV-101 Troughed Incline Belt Conveyor (CR-101 -> BN-101 top)
    const { g, spec, area } = makeGroup('CV-101');
    const pStart = new THREE.Vector3(-1.8, 0.9, 0);
    const pEnd = new THREE.Vector3(2.8, 6.2, 0);
    const len = pStart.distanceTo(pEnd);
    const angle = Math.atan2(pEnd.y - pStart.y, pEnd.x - pStart.x);
    const mid = pStart.clone().add(pEnd).multiplyScalar(0.5);

    const truss = new THREE.Group();
    truss.position.copy(mid);
    truss.rotation.z = angle;
    const belt = new THREE.Mesh(mats.getGeo(`cv_belt_${len.toFixed(1)}`, () => new THREE.BoxGeometry(len, 0.14, 0.56)), mats.getMat('rubberLined'));
    truss.add(belt);
    for (const zS of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(mats.getGeo(`cv_side_${len.toFixed(1)}`, () => new THREE.BoxGeometry(len, 0.32, 0.08)), mats.getMat('galvSteel'));
      rail.position.z = zS;
      rail.position.y = -0.10;
      truss.add(rail);
    }
    g.add(truss);
    registerMesh(belt, area, 'CV-101', mats.getMat('rubberLined'));
    // Support bents
    batch.addBox(spec.pos[0] + 0.5, 1.8, spec.pos[2] - 0.35, 0.12, 3.6, 0.12, 'darkSteel', area);
    batch.addBox(spec.pos[0] + 0.5, 1.8, spec.pos[2] + 0.35, 0.12, 3.6, 0.12, 'darkSteel', area);
    // Animated ore chunks along belt
    const chunks = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(mats.getGeo('ore_chunk', () => new THREE.DodecahedronGeometry(0.16, 0)), mats.getMat('oreBauxite'));
      truss.add(c);
      chunks.push({ mesh: c, offset: i / 6, len });
    }
    registerAnimated('CV-101', 'conveyor', chunks, 0.25);
    addTagLabel('CV-101', spec.pos[0] + 0.3, 4.6, spec.pos[2], area, false);
  }

  {
    // BN-101 15 m3 Conical Surge Silo + WIC-101
    const { g, spec, area } = makeGroup('BN-101');
    const r = 1.30;
    const cylH = 3.20;
    const coneH = 1.65;
    const clrY = 2.10;
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      batch.addBox(spec.pos[0] + Math.cos(ang) * 1.15, (clrY + 1.8) * 0.5, spec.pos[2] + Math.sin(ang) * 1.15, 0.18, clrY + 1.8, 0.18, 'darkSteel', area, 0, 0, 0, { castShadow: true });
    }
    addPart(g, 'bn101_cyl', () => new THREE.CylinderGeometry(r, r, cylH, 28), 'galvSteel', area, 'BN-101', { pos: [0, clrY + coneH + cylH * 0.5, 0], isShell: true });
    addPart(g, 'bn101_cone', () => new THREE.CylinderGeometry(r, 0.28, coneH, 24), 'galvSteel', area, 'BN-101', { pos: [0, clrY + coneH * 0.5, 0], isShell: true });
    addPart(g, 'bn101_ore', () => new THREE.ConeGeometry(r * 0.86, cylH * 0.65, 16), 'oreBauxite', area, 'BN-101', { pos: [0, clrY + coneH + cylH * 0.36, 0], castShadow: false });
    addPart(g, 'bn101_vent', () => new THREE.CylinderGeometry(0.28, 0.28, 0.72, 12), 'whiteTrim', area, 'BN-101', { pos: [0.55, clrY + coneH + cylH + 0.36, 0] });
    batch.addCircularHandrail(spec.pos[0], clrY + coneH + cylH, spec.pos[2], r, area, 14);
    batch.addCagedLadder(spec.pos[0] + r + 0.18, 0, spec.pos[2], clrY + coneH + cylH + 0.2, Math.PI / 2, area);
    addTagLabel('BN-101', spec.pos[0], clrY + coneH + cylH + 1.45, spec.pos[2], area, true);
  }

  // =========================================================================
  // AREA 200 — TRUE 22m × OD 1.85m ROTARY KILN, COOLER & LPG BULLET
  // =========================================================================
  {
    const { g, spec, area } = makeGroup('RK-201');
    const L = 22.0;
    const R = 1.85 * 0.5;
    const slope = 0.025; // 2.5% slope = 1.43 deg
    const centerY = 2.90;

    // 2 heavy reinforced concrete piers at 22% from ends (X = -6.16 and +6.16 local)
    for (const px of [-6.16, 6.16]) {
      const py = centerY - px * slope;
      addPart(g, 'rk_pier', () => new THREE.BoxGeometry(1.70, py - 1.15, 3.30), 'concrete', area, 'RK-201', { pos: [px, (py - 1.15) * 0.5, 0] });
      // Twin forged trunnion rollers per pier
      for (const zS of [-1.02, 1.02]) {
        const roller = addPart(g, 'rk_trunnion', () => new THREE.CylinderGeometry(0.42, 0.42, 0.38, 18), 'machinedSteel', area, 'RK-201', { pos: [px, py - 0.96, zS], rot: [0, 0, Math.PI / 2] });
        registerAnimated('RK-201', 'rotX', roller, 3.2);
        addPart(g, 'rk_pblock', () => new THREE.BoxGeometry(0.65, 0.36, 0.28), 'motorBlue', area, 'RK-201', { pos: [px, py - 1.24, zS] });
      }
    }

    // Main rotating kiln tube group (sloped 2.5%)
    const kilnAxis = new THREE.Group();
    kilnAxis.position.set(0, centerY, 0);
    kilnAxis.rotation.z = -Math.atan(slope);
    g.add(kilnAxis);

    const drumSpin = new THREE.Group();
    kilnAxis.add(drumSpin);

    const shell = new THREE.Mesh(mats.getGeo('rk_shell_22', () => new THREE.CylinderGeometry(R, R, L, 36, 1)), mats.getMat('kilnShell'));
    shell.rotation.z = Math.PI / 2;
    shell.castShadow = true;
    shell.receiveShadow = true;
    drumSpin.add(shell);
    registerMesh(shell, area, 'RK-201', mats.getMat('kilnShell'));
    registerShell('RK-201', shell, mats.getMat('kilnShell'));

    // Forged steel riding tyres (OD 2.12m)
    for (const tx of [-6.16, 6.16]) {
      const tyre = new THREE.Mesh(mats.getGeo('rk_tyre', () => new THREE.CylinderGeometry(1.06, 1.06, 0.38, 32)), mats.getMat('machinedSteel'));
      tyre.rotation.z = Math.PI / 2;
      tyre.position.x = tx;
      drumSpin.add(tyre);
    }

    // Segmented girth gear (OD 2.25m) + ring flange
    const gear = new THREE.Mesh(mats.getGeo('rk_girth', () => new THREE.CylinderGeometry(1.125, 1.125, 0.24, 36)), mats.getMat('safetyYellow'));
    gear.rotation.z = Math.PI / 2;
    gear.position.x = -3.8;
    drumSpin.add(gear);

    registerAnimated('RK-201', 'rotX', drumSpin, 0.55);

    // X-Ray Internals: refractory lining + glowing calcine bed + flame cone
    const refLining = new THREE.Mesh(mats.getGeo('rk_ref', () => new THREE.CylinderGeometry(R - 0.12, R - 0.12, L - 0.4, 24, 1, true)), mats.getMat('refractory'));
    refLining.rotation.z = Math.PI / 2;
    kilnAxis.add(refLining);
    const calcineBed = new THREE.Mesh(mats.getGeo('rk_bed', () => new THREE.BoxGeometry(L - 1.2, 0.38, 1.10)), mats.getMat('emberGlow'));
    calcineBed.position.set(0.2, -0.45, 0);
    kilnAxis.add(calcineBed);
    const flame = new THREE.Mesh(mats.getGeo('rk_flame', () => new THREE.ConeGeometry(0.46, 5.2, 14)), mats.getMat('flameMat'));
    flame.rotation.z = Math.PI / 2;
    flame.position.set(L * 0.5 - 3.0, 0.05, 0);
    kilnAxis.add(flame);
    registerAnimated('RK-201', 'flicker', flame, 1.0);

    // Pinion, helical reducer, 30 kW main + pony drive motor on South side of girth gear
    addPart(g, 'rk_drive_pad', () => new THREE.BoxGeometry(2.6, 1.8, 1.5), 'concrete', area, 'RK-201', { pos: [-3.8, 0.9, 1.65] });
    addPart(g, 'rk_gearbox', () => new THREE.BoxGeometry(1.1, 0.85, 0.95), 'motorBlue', area, 'RK-201', { pos: [-3.8, 2.22, 1.55] });
    addPart(g, 'rk_main_mot', () => new THREE.CylinderGeometry(0.28, 0.28, 1.05, 16), 'motorBlue', area, 'RK-201', { pos: [-4.65, 2.15, 1.75], rot: [0, 0, Math.PI / 2] });
    addPart(g, 'rk_pony_mot', () => new THREE.CylinderGeometry(0.16, 0.16, 0.55, 12), 'safetyRed', area, 'RK-201', { pos: [-2.9, 2.05, 1.85], rot: [0, 0, Math.PI / 2] });

    // Feed breeching hood (X=-11.2 local) & Firing hood + burner BR-201 (X=+11.2 local)
    addPart(g, 'rk_feed_hood', () => new THREE.BoxGeometry(1.4, 2.8, 2.5), 'steel', area, 'RK-201', { pos: [-11.0, 3.18, 0], isShell: true });
    addPart(g, 'rk_feed_leg', () => new THREE.BoxGeometry(1.4, 1.8, 2.3), 'concrete', area, 'RK-201', { pos: [-11.0, 0.9, 0] });
    addPart(g, 'rk_fire_hood', () => new THREE.BoxGeometry(1.5, 2.6, 2.4), 'darkSteel', area, 'RK-201', { pos: [11.0, 2.63, 0], isShell: true });
    addPart(g, 'rk_fire_leg', () => new THREE.BoxGeometry(1.5, 1.35, 2.2), 'concrete', area, 'RK-201', { pos: [11.0, 0.675, 0] });
    addPart(g, 'br201_lance', () => new THREE.CylinderGeometry(0.14, 0.22, 1.5, 14), 'safetyYellow', area, 'RK-201', { pos: [12.0, 2.63, 0], rot: [0, 0, Math.PI / 2] });
    // Glowing viewport on firing hood
    addPart(g, 'rk_viewport', () => new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), 'emberGlow', area, 'RK-201', { pos: [11.0, 2.85, 1.22], rot: [Math.PI / 2, 0, 0], castShadow: false });

    addTagLabel('RK-201', spec.pos[0], 5.15, spec.pos[2], area, true);
    addBeacon('RK-201', spec.pos[0] + 10.6, 4.35, spec.pos[2]);
  }

  {
    // CL-201 Indirect Water-Deluge Rotary Cooler (OD 0.60 × L 4.50 m)
    const { g, spec, area } = makeGroup('CL-201');
    const L = 4.50;
    const R = 0.30;
    // Catch trough + support legs
    addPart(g, 'cl201_trough', () => new THREE.BoxGeometry(L - 0.3, 0.48, 1.25), 'stainless', area, 'CL-201', { pos: [0, 0.56, 0] });
    for (const lx of [-1.8, 1.8]) {
      batch.addBox(spec.pos[0] + lx, 0.5, spec.pos[2], 0.20, 1.0, 1.15, 'darkSteel', area);
    }
    const drum = addPart(g, 'cl201_drum', () => new THREE.CylinderGeometry(R, R, L, 20), 'stainless', area, 'CL-201', { pos: [0, 1.32, 0], rot: [0, 0, Math.PI / 2], isShell: true });
    registerAnimated('CL-201', 'rotX', drum, 1.4);
    // Overhead deluge water spray header
    addPart(g, 'cl201_hdr', () => new THREE.CylinderGeometry(0.055, 0.055, L - 0.4, 10), 'pipe_water', area, 'CL-201', { pos: [0, 1.92, 0], rot: [0, 0, Math.PI / 2] });
    for (let sx = -1.6; sx <= 1.61; sx += 0.8) {
      batch.addCylinder(spec.pos[0] + sx, 1.76, spec.pos[2], 0.025, 0.04, 0.26, 'pipe_water', area, null, 8);
    }
    // Internal hot-to-cool calcine rod
    addPart(g, 'cl201_bed', () => new THREE.CylinderGeometry(R * 0.55, R * 0.55, L - 0.3, 12), 'calcineOchre', area, 'CL-201', { pos: [0, 1.22, 0], rot: [0, 0, Math.PI / 2], castShadow: false });
    addPart(g, 'cl201_mot', () => new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), 'motorBlue', area, 'CL-201', { pos: [-1.4, 1.15, 0.62], rot: [0, 0, Math.PI / 2] });
    addTagLabel('CL-201', spec.pos[0], 2.55, spec.pos[2], area, true);
    addBeacon('CL-201', spec.pos[0], 2.20, spec.pos[2]);
  }

  {
    // TK-201 ASME LPG Bullet Tank (OD 1.6 × L 5.2 m)
    const { g, spec, area } = makeGroup('TK-201');
    for (const sx of [-1.6, 1.6]) {
      addPart(g, 'lpg_sad', () => new THREE.BoxGeometry(0.45, 0.85, 1.55), 'concrete', area, 'TK-201', { pos: [sx, 0.425, 0] });
    }
    addPart(g, 'lpg_body', () => new THREE.CylinderGeometry(0.80, 0.80, 3.80, 24), 'whiteTrim', area, 'TK-201', { pos: [0, 1.55, 0], rot: [0, 0, Math.PI / 2], isShell: true });
    for (const ex of [-1.9, 1.9]) {
      addPart(g, 'lpg_cap', () => new THREE.SphereGeometry(0.80, 18, 12), 'whiteTrim', area, 'TK-201', { pos: [ex, 1.55, 0], isShell: true });
    }
    addPart(g, 'lpg_band', () => new THREE.CylinderGeometry(0.815, 0.815, 0.35, 24), 'safetyYellow', area, 'TK-201', { pos: [0, 1.55, 0], rot: [0, 0, Math.PI / 2] });
    // Red NFPA deluge spray ring
    addPart(g, 'lpg_deluge', () => new THREE.TorusGeometry(0.92, 0.04, 8, 20), 'safetyRed', area, 'TK-201', { pos: [0, 1.55, 0], rot: [0, Math.PI / 2, 0] });
    addPart(g, 'lpg_psv', () => new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), 'safetyRed', area, 'TK-201', { pos: [0, 2.55, 0] });
    addTagLabel('TK-201', spec.pos[0], 3.35, spec.pos[2], area, false);
  }

  // =========================================================================
  // AREA 300 — FLUE GAS COOLER, STAIRMAND CYCLONE, BAGHOUSE, ID FAN, SCRUBBER, STACK
  // =========================================================================
  {
    // CL-301 Finned Flue Gas Cooler + S-3012 Condensate KO Pot
    const { g, spec, area } = makeGroup('CL-301');
    addPart(g, 'cl301_skid', () => new THREE.BoxGeometry(3.4, 0.35, 1.45), 'concrete', area, 'CL-301', { pos: [0, 0.175, 0], castShadow: false });
    addPart(g, 'cl301_box', () => new THREE.BoxGeometry(3.0, 1.65, 1.15), 'insulationAlum', area, 'CL-301', { pos: [0, 1.45, 0], isShell: true });
    // Finned tube bank visible in X-ray
    for (let z = -0.35; z <= 0.36; z += 0.35) {
      addPart(g, 'cl301_tube', () => new THREE.CylinderGeometry(0.11, 0.11, 2.6, 12), 'copperBrass', area, 'CL-301', { pos: [0, 1.45, z], rot: [0, 0, Math.PI / 2], castShadow: false });
    }
    // Condensate knockout drum S-3012
    addPart(g, 'cl301_pot', () => new THREE.CylinderGeometry(0.28, 0.28, 0.90, 16), 'pipe_effluent', area, 'CL-301', { pos: [1.1, 0.65, 0.55] });
    addTagLabel('CL-301', spec.pos[0], 2.95, spec.pos[2], area, true);
    addBeacon('CL-301', spec.pos[0], 2.55, spec.pos[2]);
  }

  {
    // CY-301 Stairmand HE-420 Cyclone (D = 0.42 m × H = 1.70 m on Y=2.8m steel frame)
    const { g, spec, area } = makeGroup('CY-301');
    batch.addMezzanineDeck(spec.pos[0], 2.8, spec.pos[2], 2.4, 2.2, area, {}, scene, null);
    batch.addCagedLadder(spec.pos[0] + 1.32, 0, spec.pos[2], 2.85, Math.PI / 2, area);
    addPart(g, 'cy_cyl', () => new THREE.CylinderGeometry(0.21, 0.21, 0.65, 20), 'stainless', area, 'CY-301', { pos: [0, 4.18, 0], isShell: true });
    addPart(g, 'cy_cone', () => new THREE.CylinderGeometry(0.21, 0.08, 1.05, 20), 'stainless', area, 'CY-301', { pos: [0, 3.33, 0], isShell: true });
    // Vortex finder outlet duct
    addPart(g, 'cy_vf', () => new THREE.CylinderGeometry(0.11, 0.11, 0.72, 16), 'darkSteel', area, 'CY-301', { pos: [0, 4.78, 0] });
    // Tangential rectangular inlet stub
    addPart(g, 'cy_in', () => new THREE.BoxGeometry(0.45, 0.22, 0.12), 'darkSteel', area, 'CY-301', { pos: [-0.28, 4.35, 0.16] });
    // Rotary airlock RL-302 & dust collection bin
    addPart(g, 'rl302', () => new THREE.CylinderGeometry(0.18, 0.18, 0.34, 14), 'safetyYellow', area, 'CY-301', { pos: [0, 2.45, 0], rot: [Math.PI / 2, 0, 0] });
    addPart(g, 'cy_drum', () => new THREE.CylinderGeometry(0.32, 0.32, 0.85, 16), 'darkSteel', area, 'CY-301', { pos: [0, 0.45, 0] });
    addTagLabel('CY-301', spec.pos[0], 5.6, spec.pos[2], area, true);
    addBeacon('CY-301', spec.pos[0] + 0.55, 4.65, spec.pos[2]);
  }

  {
    // BH-301 Compact Pulse-Jet Baghouse (1.20 × 1.20 × 2.40 m + 1.10 m hopper)
    const { g, spec, area } = makeGroup('BH-301');
    // 4 steel support legs
    for (const lx of [-0.55, 0.55]) {
      for (const lz of [-0.55, 0.55]) {
        batch.addBox(spec.pos[0] + lx, 1.0, spec.pos[2] + lz, 0.12, 2.0, 0.12, 'darkSteel', area);
      }
    }
    addPart(g, 'bh_box', () => new THREE.BoxGeometry(1.20, 2.40, 1.20), 'steel', area, 'BH-301', { pos: [0, 3.30, 0], isShell: true });
    addPart(g, 'bh_hop', () => new THREE.CylinderGeometry(0.84, 0.18, 1.10, 4), 'darkSteel', area, 'BH-301', { pos: [0, 1.55, 0], rot: [0, Math.PI / 4, 0], isShell: true });
    addPart(g, 'bh_plenum', () => new THREE.BoxGeometry(1.26, 0.52, 1.26), 'galvSteel', area, 'BH-301', { pos: [0, 4.76, 0] });
    // Compressed air header tank & 4 pulse valves (S-3015)
    addPart(g, 'bh_hdr', () => new THREE.CylinderGeometry(0.14, 0.14, 1.18, 14), 'pipe_air', area, 'BH-301', { pos: [0, 5.18, 0.58], rot: [0, 0, Math.PI / 2] });
    for (let i = -0.36; i <= 0.37; i += 0.24) {
      batch.addCylinder(spec.pos[0] + i, 5.08, spec.pos[2] + 0.35, 0.045, 0.045, 0.24, 'copperBrass', area, null, 8);
    }
    // Internal pleated filter bags (X-ray)
    for (const bx of [-0.30, 0.0, 0.30]) {
      for (const bz of [-0.30, 0.30]) {
        addPart(g, 'bh_bag', () => new THREE.CylinderGeometry(0.08, 0.08, 1.85, 10), 'whiteTrim', area, 'BH-301', { pos: [bx, 3.25, bz], castShadow: false });
      }
    }
    // RL-301 rotary airlock
    addPart(g, 'rl301', () => new THREE.CylinderGeometry(0.16, 0.16, 0.32, 12), 'safetyYellow', area, 'BH-301', { pos: [0, 0.85, 0], rot: [Math.PI / 2, 0, 0] });
    batch.addCagedLadder(spec.pos[0] + 0.72, 0, spec.pos[2], 4.75, Math.PI / 2, area);
    addTagLabel('BH-301', spec.pos[0], 5.85, spec.pos[2], area, true);
    addBeacon('BH-301', spec.pos[0] + 0.55, 5.2, spec.pos[2] - 0.55);
  }

  {
    // FN-301 ID Centrifugal Fan (Ø1.10 m scroll volute + 15 kW TEFC motor)
    const { g, spec, area } = makeGroup('FN-301');
    addPart(g, 'fn_pad', () => new THREE.BoxGeometry(1.70, 0.25, 1.35), 'concrete', area, 'FN-301', { pos: [0, 0.125, 0], castShadow: false });
    addPart(g, 'fn_scroll', () => new THREE.CylinderGeometry(0.55, 0.55, 0.52, 24), 'galvSteel', area, 'FN-301', { pos: [-0.25, 0.90, 0], rot: [Math.PI / 2, 0, 0], isShell: true });
    const imp = addPart(g, 'fn_imp', () => new THREE.CylinderGeometry(0.42, 0.42, 0.28, 8), 'safetyRed', area, 'FN-301', { pos: [-0.25, 0.90, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
    registerAnimated('FN-301', 'rotY', imp, 9.0);
    addPart(g, 'fn_mot', () => new THREE.CylinderGeometry(0.22, 0.22, 0.65, 14), 'motorBlue', area, 'FN-301', { pos: [0.48, 0.62, 0.15], rot: [0, 0, Math.PI / 2] });
    addPart(g, 'fn_guard', () => new THREE.BoxGeometry(0.85, 0.42, 0.14), 'safetyYellow', area, 'FN-301', { pos: [0.12, 0.78, -0.35] });
    addTagLabel('FN-301', spec.pos[0], 1.95, spec.pos[2], area, true);
    addBeacon('FN-301', spec.pos[0] + 0.5, 1.25, spec.pos[2]);
  }

  {
    // SC-301 Packed-Bed FRP Wet Scrubber (OD 0.65 m × H 3.80 m)
    addFlangedTank('SC-301', { od: 0.65, cylH: 3.40, matKey: 'frpWhite', bandMat: 'pipe_effluent', liquidMat: 'waterSurface', fillPct: 0.30, labelY: 4.35, beacon: true });
    // Packing rings inside X-ray
    const scGroup = scene.getObjectByName('SC-301');
    if (scGroup) {
      addPart(scGroup, 'sc_pack', () => new THREE.CylinderGeometry(0.27, 0.27, 1.45, 14), 'copperBrass', 'area300', 'SC-301', { pos: [0, 2.05, 0], castShadow: false });
      addPart(scGroup, 'sc_demist', () => new THREE.CylinderGeometry(0.28, 0.28, 0.35, 14), 'steel', 'area300', 'SC-301', { pos: [0, 3.05, 0], castShadow: false });
    }
  }

  {
    // ST-301 16.5 m EPA Emission & CEMS Stack
    const { g, spec, area } = makeGroup('ST-301');
    addPart(g, 'st_base', () => new THREE.CylinderGeometry(0.65, 0.85, 0.45, 8), 'concrete', area, 'ST-301', { pos: [0, 0.225, 0] });
    addPart(g, 'st_tube', () => new THREE.CylinderGeometry(0.17, 0.22, 16.2, 20), 'galvSteel', area, 'ST-301', { pos: [0, 8.35, 0] });
    // Red-white aviation warning stripes at top
    addPart(g, 'st_red1', () => new THREE.CylinderGeometry(0.175, 0.175, 1.4, 18), 'safetyRed', area, 'ST-301', { pos: [0, 15.6, 0] });
    addPart(g, 'st_wht', () => new THREE.CylinderGeometry(0.175, 0.175, 1.4, 18), 'whiteTrim', area, 'ST-301', { pos: [0, 14.2, 0] });
    addPart(g, 'st_red2', () => new THREE.CylinderGeometry(0.175, 0.175, 1.4, 18), 'safetyRed', area, 'ST-301', { pos: [0, 12.8, 0] });
    // Tripod guy bracing
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      batch.addStrut([spec.pos[0] + Math.cos(a) * 1.4, 0, spec.pos[2] + Math.sin(a) * 1.4], [spec.pos[0], 7.0, spec.pos[2]], 0.04, 'darkSteel', area);
    }
    // CEMS sampling platform @ Y = 9.5 m + caged ladder + aviation strobe
    addPart(g, 'st_plat', () => new THREE.CylinderGeometry(1.05, 1.05, 0.10, 16), 'darkSteel', area, 'ST-301', { pos: [0, 9.5, 0] });
    batch.addCircularHandrail(spec.pos[0], 9.55, spec.pos[2], 1.02, area, 12);
    batch.addCagedLadder(spec.pos[0] + 0.36, 0, spec.pos[2], 9.65, Math.PI / 2, area);
    const strobe = addPart(g, 'st_strobe', () => new THREE.SphereGeometry(0.11, 10, 10), 'beaconRed', area, 'ST-301', { pos: [0, 16.65, 0], castShadow: false });
    registerAnimated('ST-301', 'blink', strobe, 1.5);
    addTagLabel('ST-301', spec.pos[0], 17.4, spec.pos[2], area, false);
  }

  // =========================================================================
  // AREA 400 — DRY RARE-EARTH MAGNETIC SEPARATOR & MAGNETITE SILO
  // =========================================================================
  {
    const { g, spec, area } = makeGroup('MS-401');
    batch.addMezzanineDeck(spec.pos[0], 2.4, spec.pos[2], 2.5, 2.2, area, {}, scene, null);
    batch.addIndustrialStair(spec.pos[0] - 1.25, 0, spec.pos[2] + 0.85, 2.4, 3.0, 0.85, -Math.PI / 2, area);
    addPart(g, 'ms_box', () => new THREE.BoxGeometry(1.40, 1.65, 1.30), 'stainless', area, 'MS-401', { pos: [0, 3.25, 0], isShell: true });
    // Rotating internal rare-earth drum (Ø0.60 × 0.80 m)
    const drum = addPart(g, 'ms_drum', () => new THREE.CylinderGeometry(0.30, 0.30, 0.80, 20), 'magnetiteBlack', area, 'MS-401', { pos: [0, 3.15, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
    registerAnimated('MS-401', 'rotY', drum, 4.2);
    // Bifurcated discharge chutes
    addPart(g, 'ms_chute1', () => new THREE.BoxGeometry(0.38, 0.95, 0.42), 'calcineOchre', area, 'MS-401', { pos: [-0.32, 1.95, 0], rot: [0, 0, 0.18] });
    addPart(g, 'ms_chute2', () => new THREE.BoxGeometry(0.38, 0.95, 0.42), 'magnetiteBlack', area, 'MS-401', { pos: [0.32, 1.95, 0], rot: [0, 0, -0.18] });
    addPart(g, 'ms_mot', () => new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), 'motorBlue', area, 'MS-401', { pos: [0.85, 3.15, 0.35], rot: [0, 0, Math.PI / 2] });
    addTagLabel('MS-401', spec.pos[0], 4.65, spec.pos[2], area, true);
    addBeacon('MS-401', spec.pos[0] + 0.65, 4.25, spec.pos[2]);
  }

  {
    addFlangedTank('BN-401', { od: 1.60, cylH: 2.30, legH: 1.25, matKey: 'darkSteel', bandMat: 'magnetiteBlack', labelY: 4.15, beacon: false });
  }

  // =========================================================================
  // AREA 500 — BALL MILL, SLURRY TANK, WARMAN PUMPS & 300mm HYDROCYCLONES
  // =========================================================================
  {
    addFlangedTank('BN-501', { od: 1.80, cylH: 2.35, legH: 1.30, matKey: 'galvSteel', bandMat: 'calcineOchre', labelY: 4.35, beacon: false });
  }

  {
    // ML-501 MQG-1428 Wet Overflow Ball Mill (OD 1.56 × L 2.80 m)
    const { g, spec, area } = makeGroup('ML-501');
    const R = 0.78;
    const L = 2.80;
    // Twin concrete trunnion piers
    for (const px of [-1.75, 1.75]) {
      addPart(g, 'ml_pier', () => new THREE.BoxGeometry(0.70, 1.35, 1.65), 'concrete', area, 'ML-501', { pos: [px, 0.675, 0] });
      addPart(g, 'ml_trun_brg', () => new THREE.BoxGeometry(0.50, 0.45, 0.62), 'motorBlue', area, 'ML-501', { pos: [px, 1.58, 0] });
    }
    const millSpin = new THREE.Group();
    millSpin.position.set(0, 1.72, 0);
    g.add(millSpin);
    const body = new THREE.Mesh(mats.getGeo('ml_shell', () => new THREE.CylinderGeometry(R, R, L, 28)), mats.getMat('steel'));
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    millSpin.add(body);
    registerMesh(body, area, 'ML-501', mats.getMat('steel'));
    registerShell('ML-501', body, mats.getMat('steel'));
    // Girth gear OD 2.05 m
    const girth = new THREE.Mesh(mats.getGeo('ml_girth', () => new THREE.CylinderGeometry(1.025, 1.025, 0.24, 32)), mats.getMat('safetyYellow'));
    girth.rotation.z = Math.PI / 2;
    girth.position.x = 0.95;
    millSpin.add(girth);
    // Discharge trommel screen
    const trommel = new THREE.Mesh(mats.getGeo('ml_trom', () => new THREE.CylinderGeometry(0.42, 0.42, 0.72, 16)), mats.getMat('grating'));
    trommel.rotation.z = Math.PI / 2;
    trommel.position.x = L * 0.5 + 0.52;
    millSpin.add(trommel);
    registerAnimated('ML-501', 'rotX', millSpin, 1.85);
    // X-ray steel ball charge + slurry
    addPart(g, 'ml_slurry', () => new THREE.BoxGeometry(L - 0.35, 0.52, 0.92), 'slurryLiquid', area, 'ML-501', { pos: [0, 1.38, 0], castShadow: false });
    // 45 kW drive motor & reducer
    addPart(g, 'ml_drv_pad', () => new THREE.BoxGeometry(1.35, 1.15, 1.05), 'concrete', area, 'ML-501', { pos: [0.95, 0.575, 1.32] });
    addPart(g, 'ml_gearbox', () => new THREE.BoxGeometry(0.75, 0.62, 0.68), 'motorBlue', area, 'ML-501', { pos: [0.95, 1.45, 1.25] });
    addPart(g, 'ml_mot', () => new THREE.CylinderGeometry(0.28, 0.28, 0.95, 16), 'motorBlue', area, 'ML-501', { pos: [0.0, 1.42, 1.32], rot: [0, 0, Math.PI / 2] });
    addTagLabel('ML-501', spec.pos[0], 3.45, spec.pos[2], area, true);
    addBeacon('ML-501', spec.pos[0] + 1.0, 2.95, spec.pos[2]);
  }

  {
    addFlangedTank('TK-501', { od: 1.55, cylH: 1.90, matKey: 'rubberLined', liquidMat: 'slurryLiquid', fillPct: 0.72, labelY: 3.15, beacon: true });
    const t = scene.getObjectByName('TK-501');
    if (t) {
      addPart(t, 'tk501_bridge', () => new THREE.BoxGeometry(1.65, 0.14, 0.32), 'darkSteel', 'area500', 'TK-501', { pos: [0, 2.15, 0] });
      addPart(t, 'tk501_mot', () => new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), 'motorBlue', 'area500', 'TK-501', { pos: [0, 2.42, 0] });
    }
  }

  addWarmanPump('P-501', false);
  addWarmanPump('P-502', true);

  {
    // HC-501 Twin 300mm Weir Cavex Hydrocyclones on Y=4.0m steel tower
    const { g, spec, area } = makeGroup('HC-501');
    batch.addMezzanineDeck(spec.pos[0], 4.0, spec.pos[2], 2.6, 2.2, area, {}, scene, null);
    batch.addCagedLadder(spec.pos[0] + 1.42, 0, spec.pos[2], 4.05, Math.PI / 2, area);
    // Radial distributor manifold
    addPart(g, 'hc_dist', () => new THREE.CylinderGeometry(0.24, 0.24, 0.55, 14), 'rubberLined', area, 'HC-501', { pos: [0, 5.10, 0] });
    for (const dx of [-0.52, 0.52]) {
      addPart(g, 'hc_head', () => new THREE.CylinderGeometry(0.15, 0.15, 0.42, 16), 'safetyRed', area, 'HC-501', { pos: [dx, 4.98, 0], isShell: true });
      addPart(g, 'hc_cone', () => new THREE.CylinderGeometry(0.15, 0.045, 1.03, 16), 'safetyRed', area, 'HC-501', { pos: [dx, 4.25, 0], isShell: true });
      addPart(g, 'hc_vf', () => new THREE.CylinderGeometry(0.065, 0.065, 0.45, 12), 'darkSteel', area, 'HC-501', { pos: [dx, 5.38, 0] });
    }
    addTagLabel('HC-501', spec.pos[0], 6.05, spec.pos[2], area, true);
    addBeacon('HC-501', spec.pos[0], 5.65, spec.pos[2] + 0.55);
  }

  // =========================================================================
  // AREA 600 — DIN 28136 REACTORS, 35m³ HCl TANK, 4.8m 40-PLATE FILTER PRESS
  // =========================================================================
  // Shared elevated structural operating mezzanine over digestion train
  batch.addMezzanineDeck(-9.9, 3.60, 10.2, 11.4, 5.6, 'area600', {}, scene, null);
  batch.addIndustrialStair(-15.6, 0, 12.2, 3.60, 4.2, 0.95, -Math.PI / 2, 'area600');

  addFlangedTank('VS-601', { od: 0.60, cylH: 3.10, matKey: 'frpAcid', bandMat: 'safetyYellow', liquidMat: 'acidLiquid', fillPct: 0.25, labelY: 3.9, beacon: true });
  addDinReactor('R-601', { od: 2.36, vesselH: 3.35, driveH: 1.25, legH: 0.45, matKey: 'glassLinedBlue', liquidMat: 'acidLiquid', impellerType: 'retreat', rpm: 2.8 });
  addChemPump('P-601');
  addDinReactor('R-602', { od: 2.36, vesselH: 3.35, driveH: 1.25, legH: 0.45, matKey: 'glassLinedBlue', liquidMat: 'acidLiquid', impellerType: 'retreat', rpm: 2.6 });
  addChemPump('P-602');
  addFlangedTank('TK-601', { od: 3.10, cylH: 5.20, matKey: 'frpAcid', bandMat: 'safetyYellow', liquidMat: 'acidLiquid', fillPct: 0.78, sightGlass: true, labelY: 6.3, beacon: false });

  {
    // FP-601 800×800mm 40-Plate Recessed Membrane Filter Press on Y=2.30 m deck
    const { g, spec, area } = makeGroup('FP-601');
    // Structural steel deck + stair
    batch.addMezzanineDeck(spec.pos[0], 2.30, spec.pos[2], 5.6, 2.8, area, {}, scene, null);
    batch.addIndustrialStair(spec.pos[0] + 2.8, 0, spec.pos[2] + 0.9, 2.30, 3.0, 0.85, Math.PI / 2, area);
    // Twin tension side beams
    for (const bz of [-0.54, 0.54]) {
      addPart(g, 'fp_beam', () => new THREE.BoxGeometry(4.80, 0.24, 0.16), 'darkSteel', area, 'FP-601', { pos: [0, 0.92, bz] });
    }
    // Fixed headstand + moving follower plate + hydraulic ram & HPU
    addPart(g, 'fp_head', () => new THREE.BoxGeometry(0.45, 1.55, 1.38), 'motorBlue', area, 'FP-601', { pos: [-2.18, 0.85, 0] });
    addPart(g, 'fp_tail', () => new THREE.BoxGeometry(0.42, 1.55, 1.38), 'motorBlue', area, 'FP-601', { pos: [2.18, 0.85, 0] });
    addPart(g, 'fp_ram', () => new THREE.CylinderGeometry(0.20, 0.20, 0.85, 16), 'machinedSteel', area, 'FP-601', { pos: [1.65, 0.92, 0], rot: [0, 0, Math.PI / 2] });
    addPart(g, 'fp_hpu', () => new THREE.BoxGeometry(0.62, 0.88, 0.52), 'safetyYellow', area, 'FP-601', { pos: [2.25, 0.52, 0.92] });
    // 40 instanced polypropylene filter plates!
    for (let i = 0; i < 40; i++) {
      const px = spec.pos[0] - 1.82 + i * 0.082;
      batch.addBox(px, spec.pos[1] + 0.92, spec.pos[2], 0.056, 0.86, 0.86, i % 2 === 0 ? 'whiteTrim' : 'galvSteel', area);
    }
    // Yellow hatched lateral plate-pull clearance zone at grade
    const bay = new THREE.Mesh(mats.getGeo('fp_bay', () => new THREE.PlaneGeometry(5.2, 2.2)), mats.getMat('hatchYellow'));
    bay.rotation.x = -Math.PI / 2;
    bay.position.set(0, -spec.pos[1] + 0.04, 2.45);
    g.add(bay);
    addTagLabel('FP-601', spec.pos[0], spec.pos[1] + 2.25, spec.pos[2], area, true);
    addBeacon('FP-601', spec.pos[0] - 2.18, spec.pos[1] + 1.85, spec.pos[2]);
  }

  {
    // BN-601 Washed Silica Filter Cake Hopper (strictly under FP-601 Y=0..2.0 m)
    const { g, spec, area } = makeGroup('BN-601');
    addPart(g, 'bn601_hop', () => new THREE.BoxGeometry(3.8, 1.45, 1.55), 'darkSteel', area, 'BN-601', { pos: [0, 1.15, 0], isShell: true });
    addPart(g, 'bn601_cake', () => new THREE.BoxGeometry(3.4, 0.72, 1.25), 'silicaCake', area, 'BN-601', { pos: [0, 0.95, 0], castShadow: false });
    addTagLabel('BN-601', spec.pos[0], 0.85, spec.pos[2] + 1.35, area, false);
  }

  addFlangedTank('TK-602', { od: 1.80, cylH: 2.60, matKey: 'frpPac', bandMat: 'pipe_pac', liquidMat: 'pacLiquid', fillPct: 0.65, labelY: 3.3, beacon: false });

  // =========================================================================
  // AREA 700 — BASIFICATION, MATURATION, TEMA COOLER & 50m³ PAC TANK
  // =========================================================================
  addFlangedTank('TK-701', { od: 1.90, cylH: 3.00, matKey: 'frpPac', bandMat: 'pipe_pac', liquidMat: 'pacLiquid', fillPct: 0.70, labelY: 3.7, beacon: true });

  // Shared elevated steel mezzanine over R-701 / H-701 / R-702
  batch.addMezzanineDeck(25.8, 3.80, 11.2, 13.0, 8.2, 'area700', {}, scene, null);
  batch.addIndustrialStair(19.3, 0, 14.2, 3.80, 4.4, 0.95, -Math.PI / 2, 'area700');

  addDinReactor('R-701', { od: 2.10, vesselH: 2.95, driveH: 1.20, legH: 0.45, matKey: 'reactorTeal', liquidMat: 'pacLiquid', impellerType: 'turbine', rpm: 4.5 });

  {
    // H-701 Dry CaAl2O4 Hopper on Y=3.80 m mezzanine
    const { g, spec, area } = makeGroup('H-701');
    addPart(g, 'h701_cyl', () => new THREE.CylinderGeometry(0.75, 0.75, 1.35, 20), 'stainless', area, 'H-701', { pos: [0, 1.50, 0], isShell: true });
    addPart(g, 'h701_cone', () => new THREE.CylinderGeometry(0.75, 0.16, 0.85, 20), 'stainless', area, 'H-701', { pos: [0, 0.425, 0], isShell: true });
    addPart(g, 'fe701_scr', () => new THREE.CylinderGeometry(0.11, 0.11, 2.2, 12), 'galvSteel', area, 'H-701', { pos: [0.85, 0.25, -1.1], rot: [Math.PI / 2, 0.5, 0] });
    addTagLabel('H-701', spec.pos[0], spec.pos[1] + 2.65, spec.pos[2], area, false);
  }

  {
    // FP-701 Duplex Cartridge Polishing Filter Skid
    const { g, spec, area } = makeGroup('FP-701');
    addPart(g, 'fp701_skid', () => new THREE.BoxGeometry(1.45, 0.16, 0.85), 'darkSteel', area, 'FP-701', { pos: [0, 0.08, 0] });
    for (const dx of [-0.36, 0.36]) {
      addPart(g, 'fp701_ves', () => new THREE.CylinderGeometry(0.18, 0.18, 1.25, 18), 'frpPac', area, 'FP-701', { pos: [dx, 0.78, 0] });
    }
    addTagLabel('FP-701', spec.pos[0], 1.85, spec.pos[2], area, false);
  }

  addDinReactor('R-702', { od: 2.56, vesselH: 3.45, driveH: 1.25, legH: 0.45, matKey: 'reactorTeal', liquidMat: 'pacLiquid', impellerType: 'hydrofoil', rpm: 1.6 });

  {
    // E-701 TEMA BEM 20 m² Horizontal Shell-and-Tube Product Cooler (OD 0.38 × L 3.20 m)
    const { g, spec, area } = makeGroup('E-701');
    for (const sz of [-1.05, 1.05]) {
      addPart(g, 'e701_sad', () => new THREE.BoxGeometry(0.55, 1.15, 0.28), 'concrete', area, 'E-701', { pos: [0, 0.575, sz] });
    }
    addPart(g, 'e701_shell', () => new THREE.CylinderGeometry(0.19, 0.19, 2.75, 20), 'stainless', area, 'E-701', { pos: [0, 1.35, 0], rot: [Math.PI / 2, 0, 0], isShell: true });
    for (const ez of [-1.46, 1.46]) {
      addPart(g, 'e701_bon', () => new THREE.CylinderGeometry(0.22, 0.22, 0.28, 20), 'motorBlue', area, 'E-701', { pos: [0, 1.35, ez], rot: [Math.PI / 2, 0, 0] });
    }
    // Internal tube bundle visible in X-ray
    for (let tx = -0.07; tx <= 0.08; tx += 0.07) {
      for (let ty = -0.07; ty <= 0.08; ty += 0.07) {
        addPart(g, 'e701_tube', () => new THREE.CylinderGeometry(0.018, 0.018, 2.6, 8), 'copperBrass', area, 'E-701', { pos: [tx, 1.35 + ty, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
      }
    }
    // Yellow hatched tube-bundle pull bay South
    const bay = new THREE.Mesh(mats.getGeo('e701_bay', () => new THREE.PlaneGeometry(1.6, 3.4)), mats.getMat('hatchYellow'));
    bay.rotation.x = -Math.PI / 2;
    bay.position.set(0, 0.04, 3.4);
    g.add(bay);
    addTagLabel('E-701', spec.pos[0], 2.15, spec.pos[2], area, true);
    addBeacon('E-701', spec.pos[0], 1.85, spec.pos[2]);
  }

  addChemPump('P-702');
  addFlangedTank('TK-702', { od: 3.32, cylH: 6.25, matKey: 'frpPac', bandMat: 'pipe_pac', liquidMat: 'pacLiquid', fillPct: 0.72, sightGlass: true, labelY: 7.45, beacon: true });

  // =========================================================================
  // SITE UTILITIES & HSSE INFRASTRUCTURE (NON-OVERLAPPING)
  // =========================================================================
  {
    // CT-801 2-Cell Induced-Draft Cooling Tower
    const { g, spec, area } = makeGroup('CT-801');
    addPart(g, 'ct_basin', () => new THREE.BoxGeometry(7.2, 0.65, 4.0), 'concrete', area, 'CT-801', { pos: [0, 0.325, 0] });
    addPart(g, 'ct_body', () => new THREE.BoxGeometry(6.8, 3.1, 3.6), 'frpWhite', area, 'CT-801', { pos: [0, 2.2, 0] });
    // Instanced side air-intake louvers
    for (let ly = 0.85; ly <= 1.85; ly += 0.25) {
      batch.addBox(spec.pos[0], ly, spec.pos[2] + 1.84, 6.4, 0.06, 0.14, 'darkSteel', area, 0, 0.35, 0);
      batch.addBox(spec.pos[0], ly, spec.pos[2] - 1.84, 6.4, 0.06, 0.14, 'darkSteel', area, 0, -0.35, 0);
    }
    // 2 fan stacks + animated axial fans
    for (const fx of [-1.7, 1.7]) {
      addPart(g, 'ct_stack', () => new THREE.CylinderGeometry(1.15, 1.25, 0.95, 20), 'galvSteel', area, 'CT-801', { pos: [fx, 4.22, 0] });
      const fan = new THREE.Group();
      fan.position.set(fx, 4.35, 0);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(mats.getGeo('ct_blade', () => new THREE.BoxGeometry(1.95, 0.06, 0.24)), mats.getMat('darkSteel'));
        blade.rotation.y = (b * Math.PI) / 4;
        fan.add(blade);
      }
      g.add(fan);
      registerAnimated('CT-801', 'rotY', fan, 5.2);
    }
    addTagLabel('CT-801', spec.pos[0], 5.3, spec.pos[2], area, false);
  }

  {
    // ETP-901 Ø7.2 m Circular Clarifier
    const { g, spec, area } = makeGroup('ETP-901');
    addPart(g, 'etp_wall', () => new THREE.CylinderGeometry(3.60, 3.60, 1.85, 32, 1, true), 'concrete', area, 'ETP-901', { pos: [0, 0.925, 0] });
    addPart(g, 'etp_rim', () => new THREE.TorusGeometry(3.60, 0.14, 8, 32), 'concrete', area, 'ETP-901', { pos: [0, 1.85, 0], rot: [Math.PI / 2, 0, 0] });
    addPart(g, 'etp_water', () => new THREE.CylinderGeometry(3.46, 3.46, 0.22, 32), 'waterSurface', area, 'ETP-901', { pos: [0, 1.62, 0], castShadow: false });
    // Slowly rotating steel scraper bridge
    const bridge = new THREE.Group();
    bridge.position.set(0, 2.02, 0);
    const truss = new THREE.Mesh(mats.getGeo('etp_br', () => new THREE.BoxGeometry(7.2, 0.22, 0.72)), mats.getMat('galvSteel'));
    bridge.add(truss);
    g.add(bridge);
    registerAnimated('ETP-901', 'rotY', bridge, 0.14);
    batch.addCircularHandrail(spec.pos[0], 1.92, spec.pos[2], 3.62, area, 20);
    addTagLabel('ETP-901', spec.pos[0], 3.3, spec.pos[2], area, false);
  }

  {
    // AC-801 Instrument Air Compressor & Dryer Skid
    const { g, spec, area } = makeGroup('AC-801');
    addPart(g, 'ac_pad', () => new THREE.BoxGeometry(3.5, 0.20, 2.1), 'concrete', area, 'AC-801', { pos: [0, 0.10, 0], castShadow: false });
    addPart(g, 'ac_enc', () => new THREE.BoxGeometry(1.85, 1.45, 1.25), 'pipe_air', area, 'AC-801', { pos: [-0.65, 0.92, 0] });
    addPart(g, 'ac_rec', () => new THREE.CylinderGeometry(0.38, 0.38, 2.10, 18), 'whiteTrim', area, 'AC-801', { pos: [1.05, 1.25, 0] });
    addTagLabel('AC-801', spec.pos[0], 2.9, spec.pos[2], area, false);
  }

  {
    // TK-901 NFPA 24 Red Firewater Storage Tank (120 m³)
    addFlangedTank('TK-901', { od: 4.80, cylH: 5.20, matKey: 'safetyRed', bandMat: 'whiteTrim', liquidMat: 'waterSurface', fillPct: 0.92, labelY: 6.45, beacon: false });
  }
}
