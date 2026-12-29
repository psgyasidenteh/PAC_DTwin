/**
 * PAC DIGITAL TWIN — INSTANCED HARDWARE & STRUCTURAL STEEL BATCH MANAGER
 * Batches repetitive CAD details (pipe rack I-beams, OSHA 1910.29 handrails/toeboards,
 * industrial stair treads, caged ladders, raised-face pipe flanges, bollards, filter
 * press plates, trees, road markings) into minimal THREE.InstancedMesh draw calls.
 */

import * as THREE from 'https://esm.sh/three@0.160.0';

const _dummy = new THREE.Object3D();
const _up = new THREE.Vector3(0, 1, 0);
const _tmpQuat = new THREE.Quaternion();
const _tmpVec = new THREE.Vector3();

export class InstancedBatchManager {
  constructor(matLib) {
    this.matLib = matLib;
    this.buckets = new Map(); // key => { geoKey, geoFactory, matKey, areaKey, isHsse, castShadow, transforms: Matrix4[] }
  }

  _push(geoKey, geoFactory, matKey, areaKey, matrix, opts = {}) {
    const isHsse = Boolean(opts.isHsse);
    const castShadow = Boolean(opts.castShadow);
    const bucketKey = `${geoKey}|${matKey}|${areaKey}|${isHsse ? 'H' : 'P'}|${castShadow ? 'S' : 'N'}`;
    let b = this.buckets.get(bucketKey);
    if (!b) {
      b = { geoKey, geoFactory, matKey, areaKey, isHsse, castShadow, transforms: [] };
      this.buckets.set(bucketKey, b);
    }
    b.transforms.push(matrix.clone());
  }

  addBox(x, y, z, sx, sy, sz, matKey, areaKey = 'site', rotY = 0, rotX = 0, rotZ = 0, opts = {}) {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(rotX, rotY, rotZ);
    _dummy.scale.set(sx, sy, sz);
    _dummy.updateMatrix();
    this._push('unitBox', () => new THREE.BoxGeometry(1, 1, 1), matKey, areaKey, _dummy.matrix, opts);
  }

  addCylinder(x, y, z, rTop, rBot, h, matKey, areaKey = 'site', quat = null, segs = 12, opts = {}) {
    _dummy.position.set(x, y, z);
    if (quat) _dummy.quaternion.copy(quat);
    else _dummy.quaternion.identity();
    const key = rTop === rBot ? `unitCyl_${segs}` : `cyl_${rTop.toFixed(3)}_${rBot.toFixed(3)}_${segs}`;
    if (rTop === rBot) {
      _dummy.scale.set(rTop, h, rTop);
      _dummy.updateMatrix();
      this._push(key, () => new THREE.CylinderGeometry(1, 1, 1, segs), matKey, areaKey, _dummy.matrix, opts);
    } else {
      _dummy.scale.set(1, h, 1);
      _dummy.updateMatrix();
      this._push(key, () => new THREE.CylinderGeometry(rTop, rBot, 1, segs), matKey, areaKey, _dummy.matrix, opts);
    }
  }

  /**
   * Aligns a unit cylinder between two arbitrary 3D points.
   */
  addStrut(p1, p2, radius, matKey, areaKey = 'site', opts = {}) {
    const a = p1 instanceof THREE.Vector3 ? p1 : new THREE.Vector3(...p1);
    const b = p2 instanceof THREE.Vector3 ? p2 : new THREE.Vector3(...p2);
    const dir = _tmpVec.subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return;
    _tmpQuat.setFromUnitVectors(_up, dir.normalize());
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    this.addCylinder(midX, midY, midZ, radius, radius, len, matKey, areaKey, _tmpQuat, 8, opts);
  }

  /**
   * Raised-face ASME B16.5 bolted pipe flange (ring + 4 bolt studs batched).
   */
  addPipeFlange(pos, dir, pipeRadius, matKey = 'darkSteel', areaKey = 'site') {
    const d = dir.clone().normalize();
    _tmpQuat.setFromUnitVectors(_up, d);
    const flangeR = pipeRadius * 1.55;
    const thick = Math.max(0.04, pipeRadius * 0.35);
    this.addCylinder(pos.x, pos.y, pos.z, flangeR, flangeR, thick, matKey, areaKey, _tmpQuat, 12);

    // 4 subtle bolt heads on flange rim
    const ortho1 = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? _up : new THREE.Vector3(1, 0, 0)).normalize();
    const ortho2 = new THREE.Vector3().crossVectors(d, ortho1).normalize();
    const boltRing = pipeRadius * 1.28;
    const boltR = Math.max(0.014, pipeRadius * 0.11);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const bx = pos.x + (ortho1.x * Math.cos(ang) + ortho2.x * Math.sin(ang)) * boltRing;
      const by = pos.y + (ortho1.y * Math.cos(ang) + ortho2.y * Math.sin(ang)) * boltRing;
      const bz = pos.z + (ortho1.z * Math.cos(ang) + ortho2.z * Math.sin(ang)) * boltRing;
      this.addCylinder(bx, by, bz, boltR, boltR, thick * 1.6, 'machinedSteel', areaKey, _tmpQuat, 6);
    }
  }

  /**
   * Exact OSHA 1910.29 guardrail run:
   * - Top rail: 1.10 m, Mid rail: 0.55 m, Toeboard: 0.15 m, Stanchions <= 1.5 m spacing
   */
  addHandrailRun(p1, p2, areaKey = 'site', includeToeboard = true) {
    const a = new THREE.Vector3(...p1);
    const b = new THREE.Vector3(...p2);
    const len = a.distanceTo(b);
    if (len < 0.25) return;

    const topA = a.clone().add(new THREE.Vector3(0, 1.10, 0));
    const topB = b.clone().add(new THREE.Vector3(0, 1.10, 0));
    const midA = a.clone().add(new THREE.Vector3(0, 0.55, 0));
    const midB = b.clone().add(new THREE.Vector3(0, 0.55, 0));
    this.addStrut(topA, topB, 0.025, 'safetyYellow', areaKey);
    this.addStrut(midA, midB, 0.020, 'safetyYellow', areaKey);

    if (includeToeboard) {
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5 + 0.075;
      const mz = (a.z + b.z) * 0.5;
      const angle = Math.atan2(b.x - a.x, b.z - a.z);
      this.addBox(mx, my, mz, 0.025, 0.15, len, 'safetyYellow', areaKey, angle);
    }

    const posts = Math.max(1, Math.ceil(len / 1.5));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t + 0.55;
      const pz = a.z + (b.z - a.z) * t;
      this.addCylinder(px, py, pz, 0.024, 0.024, 1.10, 'safetyYellow', areaKey, null, 6);
    }
  }

  addCircularHandrail(cx, y, cz, radius, areaKey = 'site', segs = 16) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * radius;
      const z0 = cz + Math.sin(a0) * radius;
      const x1 = cx + Math.cos(a1) * radius;
      const z1 = cz + Math.sin(a1) * radius;
      this.addStrut([x0, y + 1.10, z0], [x1, y + 1.10, z1], 0.024, 'safetyYellow', areaKey);
      this.addStrut([x0, y + 0.55, z0], [x1, y + 0.55, z1], 0.019, 'safetyYellow', areaKey);
      if (i % 2 === 0) {
        this.addCylinder(x0, y + 0.55, z0, 0.022, 0.022, 1.10, 'safetyYellow', areaKey, null, 6);
      }
    }
  }

  /**
   * 35-deg industrial steel stair flight with anti-slip treads & dual safety handrails.
   */
  addIndustrialStair(x, yBot, z, rise, run, width = 0.95, facingAngle = 0, areaKey = 'site') {
    const cos = Math.cos(facingAngle);
    const sin = Math.sin(facingAngle);
    const toWorld = (lx, ly, lz) => [
      x + lx * cos + lz * sin,
      yBot + ly,
      z - lx * sin + lz * cos,
    ];

    const halfW = width * 0.5;
    // Left and right stringers
    this.addStrut(toWorld(-halfW, 0, 0), toWorld(-halfW, rise, run), 0.055, 'darkSteel', areaKey);
    this.addStrut(toWorld(halfW, 0, 0), toWorld(halfW, rise, run), 0.055, 'darkSteel', areaKey);

    // Treads
    const steps = Math.max(4, Math.round(rise / 0.22));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const p = toWorld(0, rise * t, run * t);
      this.addBox(p[0], p[1], p[2], width - 0.06, 0.04, 0.26, 'galvSteel', areaKey, facingAngle);
    }

    // Dual handrails
    this.addHandrailRun(toWorld(-halfW, 0, 0), toWorld(-halfW, rise, run), areaKey, false);
    this.addHandrailRun(toWorld(halfW, 0, 0), toWorld(halfW, rise, run), areaKey, false);
  }

  /**
   * OSHA 1910.23 vertical caged ladder with safety hoops starting at +2.2 m.
   */
  addCagedLadder(x, yBot, z, height, facingAngle = 0, areaKey = 'site') {
    const cos = Math.cos(facingAngle);
    const sin = Math.sin(facingAngle);
    const toWorld = (lx, ly, lz) => [
      x + lx * cos + lz * sin,
      yBot + ly,
      z - lx * sin + lz * cos,
    ];

    const railHalf = 0.22;
    this.addCylinder(...toWorld(-railHalf, height * 0.5, 0), 0.022, 0.022, height, 'safetyYellow', areaKey, null, 6);
    this.addCylinder(...toWorld(railHalf, height * 0.5, 0), 0.022, 0.022, height, 'safetyYellow', areaKey, null, 6);

    const rungs = Math.max(3, Math.floor(height / 0.30));
    for (let i = 1; i <= rungs; i++) {
      const ry = i * 0.30;
      if (ry > height) break;
      this.addStrut(toWorld(-railHalf, ry, 0), toWorld(railHalf, ry, 0), 0.015, 'safetyYellow', areaKey);
    }

    // Safety cage hoops above 2.2 m
    if (height > 2.6) {
      for (let hy = 2.2; hy <= height + 0.5; hy += 0.90) {
        const segs = 8;
        for (let s = 0; s < segs; s++) {
          const a0 = -Math.PI * 0.15 + (s / segs) * Math.PI * 1.3;
          const a1 = -Math.PI * 0.15 + ((s + 1) / segs) * Math.PI * 1.3;
          const r = 0.42;
          this.addStrut(
            toWorld(Math.cos(a0) * r, hy, Math.sin(a0) * r - 0.30),
            toWorld(Math.cos(a1) * r, hy, Math.sin(a1) * r - 0.30),
            0.014,
            'safetyYellow',
            areaKey
          );
        }
      }
    }
  }

  /**
   * Elevated steel mezzanine deck with H-beam framing, columns to grade,
   * bar-grating surface, and OSHA handrails on non-open sides.
   */
  addMezzanineDeck(x, y, z, w, d, areaKey, openSides = {}, sceneRef = null, areaRegistry = null) {
    // Structural steel perimeter girders
    this.addBox(x, y - 0.15, z - d * 0.5, w, 0.28, 0.18, 'darkSteel', areaKey, 0, 0, 0, { castShadow: true });
    this.addBox(x, y - 0.15, z + d * 0.5, w, 0.28, 0.18, 'darkSteel', areaKey, 0, 0, 0, { castShadow: true });
    this.addBox(x - w * 0.5, y - 0.15, z, 0.18, 0.28, d, 'darkSteel', areaKey);
    this.addBox(x + w * 0.5, y - 0.15, z, 0.18, 0.28, d, 'darkSteel', areaKey);

    // Support columns spaced <= 5.5 m
    const colsX = Math.max(2, Math.ceil(w / 5.0) + 1);
    const colsZ = Math.max(2, Math.ceil(d / 5.0) + 1);
    for (let ix = 0; ix < colsX; ix++) {
      const cx = x - w * 0.5 + (w * ix) / (colsX - 1);
      for (let iz = 0; iz < colsZ; iz++) {
        if (ix > 0 && ix < colsX - 1 && iz > 0 && iz < colsZ - 1) continue;
        const cz = z - d * 0.5 + (d * iz) / (colsZ - 1);
        this.addBox(cx, y * 0.5, cz, 0.22, y, 0.22, 'darkSteel', areaKey, 0, 0, 0, { castShadow: true });
        this.addBox(cx, 0.06, cz, 0.44, 0.12, 0.44, 'concrete', areaKey);
      }
    }

    // Translucent steel bar-grating surface (single plane mesh for crisp tiling)
    if (sceneRef) {
      const geo = this.matLib.getGeo(`grate_${w}_${d}`, () => {
        const g = new THREE.PlaneGeometry(w, d);
        g.rotateX(-Math.PI / 2);
        return g;
      });
      const deck = new THREE.Mesh(geo, this.matLib.getMat('grating'));
      deck.position.set(x, y, z);
      deck.receiveShadow = true;
      sceneRef.add(deck);
      if (areaRegistry) {
        areaRegistry.push({ mesh: deck, areaKey, solidMat: this.matLib.getMat('grating'), tag: null });
      }
    }

    // Guardrails
    if (!openSides.north) this.addHandrailRun([x - w * 0.5, y, z - d * 0.5], [x + w * 0.5, y, z - d * 0.5], areaKey);
    if (!openSides.south) this.addHandrailRun([x - w * 0.5, y, z + d * 0.5], [x + w * 0.5, y, z + d * 0.5], areaKey);
    if (!openSides.west) this.addHandrailRun([x - w * 0.5, y, z - d * 0.5], [x - w * 0.5, y, z + d * 0.5], areaKey);
    if (!openSides.east) this.addHandrailRun([x + w * 0.5, y, z - d * 0.5], [x + w * 0.5, y, z + d * 0.5], areaKey);
  }

  /**
   * Flushes all buffered transforms into minimal THREE.InstancedMesh objects.
   */
  flush(scene, hsseGroup, areaRegistry) {
    let created = 0;
    this.buckets.forEach((b) => {
      const count = b.transforms.length;
      if (count === 0) return;
      const geo = this.matLib.getGeo(b.geoKey, b.geoFactory);
      const mat = this.matLib.getMat(b.matKey);
      const inst = new THREE.InstancedMesh(geo, mat, count);
      inst.castShadow = b.castShadow;
      inst.receiveShadow = true;
      for (let i = 0; i < count; i++) {
        inst.setMatrixAt(i, b.transforms[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      if (b.isHsse && hsseGroup) hsseGroup.add(inst);
      else scene.add(inst);

      if (areaRegistry) {
        areaRegistry.push({ mesh: inst, areaKey: b.areaKey, solidMat: mat, tag: null });
      }
      created++;
    });
    this.buckets.clear();
    return created;
  }
}
