/**
 * PAC DIGITAL TWIN — 3D INDUSTRIAL PLANT RENDERER (1:1 METRIC ORCHESTRATOR)
 * Modular architecture:
 *   - js/3d/plantSpecs.js       (1:1 vendor dimensions, non-overlapping coords, PIPE_ROUTES)
 *   - js/3d/materialLibrary.js  (cached procedural PBR textures, shared geometries/shaders)
 *   - js/3d/instancedBuilder.js (THREE.InstancedMesh batching for structural steel & hardware)
 *   - js/3d/equipmentBuilders.js (all 26 primary + 16 auxiliary CAD-grade assemblies)
 */

import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'https://esm.sh/three@0.160.0/examples/jsm/renderers/CSS2DRenderer.js';

import {
  SITE_CONFIG,
  CAMERA_PRESETS,
  EQUIPMENT_SPECS,
  PIPE_ROUTES,
} from '../3d/plantSpecs.js?v=4.0.0';
import { MaterialLibrary } from '../3d/materialLibrary.js?v=4.0.0';
import { InstancedBatchManager } from '../3d/instancedBuilder.js?v=4.0.0';
import { buildAllEquipment } from '../3d/equipmentBuilders.js?v=4.0.0';

function yieldFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

export class Plant3dRenderer {
  constructor(containerId, engine, onSelectStream, onSelectEquipment) {
    this.container = document.getElementById(containerId);
    this.engine = engine;
    this.onSelectStream = onSelectStream;
    this.onSelectEquipment = onSelectEquipment;

    this.shellEntries = {};     // tag => [{ mesh, solidMat }]
    this.unitWireState = {};    // tag => boolean
    this.globalWiremesh = false;
    this.labelsVisible = true;
    this.hsseVisible = true;
    this.isolateMode = true;
    this.focusedArea = 'overview';
    this.skyMode = 'daylight';
    this.qualityMode = 'balanced';

    this.areaMeshEntries = [];  // [{ mesh, areaKey, solidMat, tag }]
    this.areaLabelEntries = []; // [{ el, labelObj, areaKey }]
    this.clickableMeshes = [];
    this.animations = [];       // [{ tag, kind, target, speed }]
    this.statusBeacons = {};    // tag => Mesh
    this.plumes = [];           // { sprite, bx, by, bz, phase, maxH, maxScale }
    this.windsock = null;

    this.hsseGroup = new THREE.Group();
    this.plumeGroup = new THREE.Group();
    this.landscapeGroup = new THREE.Group();

    this.clock = new THREE.Clock();
    this.camTransition = null;
    this.rafId = null;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._fpsValue = 60;
    this._isDisposed = false;
    this.instancedBatches = 0;
  }

  async initAsync(onProgress = () => {}, onReady = () => {}) {
    onProgress(12, 'Initializing WebGL2 engine & PBR materials…');
    this._initScene();
    this.mats = new MaterialLibrary();
    this.batch = new InstancedBatchManager(this.mats);
    this._buildSkyDome();
    this._updateEnvironment('daylight');
    this.setQuality(this.qualityMode);
    await yieldFrame();

    onProgress(35, 'Building 1:1 site, roads, PIP STC01015 pipe rack & utilities…');
    this._buildSiteLayout();
    this._buildPipeRack();
    this._buildBuildings();
    this.scene.add(this.landscapeGroup);
    this._buildPerimeterTrees();
    await yieldFrame();

    onProgress(65, 'Assembling 42 vendor-sized CAD equipment twins…');
    buildAllEquipment({
      scene: this.scene,
      specs: EQUIPMENT_SPECS,
      mats: this.mats,
      batch: this.batch,
      registerMesh: (m, area, tag, solidMat) => this._registerMesh(m, area, tag, solidMat),
      registerShell: (tag, m, solidMat) => this._registerShell(tag, m, solidMat),
      registerAnimated: (tag, kind, target, speed) => this.animations.push({ tag, kind, target, speed }),
      addTagLabel: (tag, x, y, z, area, isPrimary) => this._addTagLabel(tag, x, y, z, area, isPrimary),
      addBeacon: (tag, x, y, z) => this._addBeacon(tag, x, y, z),
    });
    await yieldFrame();

    onProgress(85, 'Routing ASME B31.3 piping, valves & HSSE containment…');
    this._buildAllPiping();
    this._buildHsseInfrastructure();
    this._buildPlumes();
    this.scene.add(this.hsseGroup);
    this.scene.add(this.plumeGroup);
    await yieldFrame();

    onProgress(96, 'Flushing InstancedMesh batches & shaders…');
    this.instancedBatches = this.batch.flush(this.scene, this.hsseGroup, this.areaMeshEntries);
    this._setupInteractions();
    this._animate();
    onProgress(100, 'Ready');
    onReady();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdbeafe);
    this.scene.fog = new THREE.FogExp2(0xe2ecf7, 0.0042);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.25, 420);
    const p = CAMERA_PRESETS.overview;
    this.camera.position.set(...p.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // CSS2DRenderer for crisp industrial tags (pointer-events: none!)
    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.labelRenderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 190;
    this.controls.target.set(...p.target);
    this.controls.update();

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x9ca3af, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.sunLight.position.set(58, 72, 46);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    this.fillLight.position.set(-48, 30, -35);
    this.scene.add(this.fillLight);

    this._onResize = () => {
      if (this._isDisposed) return;
      const nw = this.container.clientWidth || window.innerWidth;
      const nh = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
      this.labelRenderer.setSize(nw, nh);
    };
    window.addEventListener('resize', this._onResize);
  }

  _buildSkyDome() {
    const skyGeo = this.mats.getGeo('sky_dome', () => new THREE.SphereGeometry(260, 24, 12));
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x6ea8e0) },
        bottomColor: { value: new THREE.Color(0xeef4fb) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.65)), 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));
  }

  _updateEnvironment(mode) {
    if (mode === 'golden') {
      this.skyMat.uniforms.topColor.value.set(0x4b6a9b);
      this.skyMat.uniforms.bottomColor.value.set(0xfde6c4);
      this.scene.fog.color.set(0xf5dfc8);
      this.sunLight.position.set(78, 28, 32);
      this.sunLight.color.set(0xffd2a0);
      this.sunLight.intensity = 1.65;
      this.hemiLight.intensity = 0.65;
    } else {
      this.skyMat.uniforms.topColor.value.set(0x6ea8e0);
      this.skyMat.uniforms.bottomColor.value.set(0xeef4fb);
      this.scene.fog.color.set(0xe2ecf7);
      this.sunLight.position.set(58, 72, 46);
      this.sunLight.color.set(0xfffbeb);
      this.sunLight.intensity = 1.55;
      this.hemiLight.intensity = 0.85;
    }
  }

  _registerMesh(mesh, areaKey, tag, solidMat) {
    this.areaMeshEntries.push({ mesh, areaKey, solidMat, tag });
    if (tag) {
      mesh.userData = { type: 'equipment', tag };
      this.clickableMeshes.push(mesh);
    }
  }

  _registerShell(tag, mesh, solidMat) {
    if (!this.shellEntries[tag]) this.shellEntries[tag] = [];
    this.shellEntries[tag].push({ mesh, solidMat });
  }

  _addTagLabel(tag, x, y, z, areaKey, isPrimary = true) {
    const el = document.createElement('div');
    el.className = 'tag-label-3d';
    el.textContent = tag;
    if (!isPrimary) {
      el.style.opacity = '0.82';
      el.style.fontSize = '10px';
    }
    const obj = new CSS2DObject(el);
    obj.position.set(x, y, z);
    this.scene.add(obj);
    this.areaLabelEntries.push({ el, labelObj: obj, areaKey });
  }

  _addZoneLabel(text, x, y, z, areaKey) {
    const el = document.createElement('div');
    el.className = 'zone-label-3d';
    el.textContent = text;
    const obj = new CSS2DObject(el);
    obj.position.set(x, y, z);
    this.scene.add(obj);
    this.areaLabelEntries.push({ el, labelObj: obj, areaKey });
  }

  _addBeacon(tag, x, y, z) {
    const m = new THREE.Mesh(
      this.mats.getGeo('beacon_sphere', () => new THREE.SphereGeometry(0.11, 8, 8)),
      this.mats.getMat('beaconGreen')
    );
    m.position.set(x, y, z);
    this.scene.add(m);
    this.statusBeacons[tag] = m;
  }

  _buildSiteLayout() {
    // Surrounding tropical terrain
    const outer = new THREE.Mesh(
      this.mats.getGeo('outer_ground', () => new THREE.PlaneGeometry(340, 280)),
      this.mats.getMat('groundGrass')
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.06;
    outer.receiveShadow = true;
    this.scene.add(outer);

    // Plant graded laterite/concrete compound slab
    const yard = new THREE.Mesh(
      this.mats.getGeo('yard_slab', () => new THREE.PlaneGeometry(118, 76)),
      this.mats.getMat('concrete')
    );
    yard.rotation.x = -Math.PI / 2;
    yard.position.y = -0.01;
    yard.receiveShadow = true;
    this.scene.add(yard);

    // Perimeter 6.0 m asphalt fire-truck loop road
    const r = SITE_CONFIG.roads;
    const addRoad = (x, z, w, d) => {
      const m = new THREE.Mesh(
        this.mats.getGeo(`road_${w}_${d}`, () => new THREE.BoxGeometry(w, 0.04, d)),
        this.mats.getMat('asphalt')
      );
      m.position.set(x, 0.01, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    addRoad(-1, r.northZ, 106, r.width);
    addRoad(-1, r.southZ, 106, r.width);
    addRoad(r.westX, -0.5, r.width, 63);
    addRoad(r.eastX, -0.5, r.width, 63);

    // Batched road centerline dashes
    for (let x = -48; x <= 46; x += 6) {
      this.batch.addBox(x, 0.036, r.northZ, 2.4, 0.01, 0.14, 'whiteTrim', 'site');
      this.batch.addBox(x, 0.036, r.southZ, 2.4, 0.01, 0.14, 'whiteTrim', 'site');
    }
    for (let z = -26; z <= 25; z += 6) {
      this.batch.addBox(r.westX, 0.036, z, 0.14, 0.01, 2.4, 'whiteTrim', 'site');
      this.batch.addBox(r.eastX, 0.036, z, 0.14, 0.01, 2.4, 'whiteTrim', 'site');
    }

    // Zone floor labels
    this._addZoneLabel('AREA 100 · ORE CRUSHING', -35.5, 0.25, -16.0, 'area100');
    this._addZoneLabel('AREA 200 · ROTARY KILN (22m)', -15.5, 0.25, -16.5, 'area200');
    this._addZoneLabel('AREA 300 · FLUE GAS & STACK', 15.5, 0.25, -21.0, 'area300');
    this._addZoneLabel('AREA 400 · MAG SEP', 10.0, 0.25, -5.0, 'area400');
    this._addZoneLabel('AREA 500 · WET GRINDING', -33.0, 0.25, 19.2, 'area500');
    this._addZoneLabel('AREA 600 · HCl LEACH & PRESS', -2.5, 0.25, 22.8, 'area600');
    this._addZoneLabel('AREA 700 · PAC & DISPATCH', 27.5, 0.25, 22.8, 'area700');
  }

  _buildPipeRack() {
    const pr = SITE_CONFIG.pipeRack;
    const hw = pr.width * 0.5;
    for (let x = pr.startX; x <= pr.endX + 0.01; x += pr.baySpacing) {
      // H-beam columns
      this.batch.addBox(x, pr.tier2Y * 0.5, -hw, 0.22, pr.tier2Y, 0.22, 'galvSteel', 'site', 0, 0, 0, { castShadow: true });
      this.batch.addBox(x, pr.tier2Y * 0.5, hw, 0.22, pr.tier2Y, 0.22, 'galvSteel', 'site', 0, 0, 0, { castShadow: true });
      // Concrete pedestal footings
      this.batch.addBox(x, 0.22, -hw, 0.48, 0.44, 0.48, 'concrete', 'site');
      this.batch.addBox(x, 0.22, hw, 0.48, 0.44, 0.48, 'concrete', 'site');
      // Tier 1 & Tier 2 transverse beams
      this.batch.addBox(x, pr.tier1Y - 0.14, 0, 0.20, 0.24, pr.width + 0.4, 'galvSteel', 'site');
      this.batch.addBox(x, pr.tier2Y - 0.14, 0, 0.20, 0.24, pr.width + 0.4, 'galvSteel', 'site');

      // Longitudinal stringers & diagonal wind bracing every 3rd bay
      if (x + pr.baySpacing <= pr.endX + 0.01) {
        const mx = x + pr.baySpacing * 0.5;
        this.batch.addBox(mx, pr.tier1Y - 0.14, -hw, pr.baySpacing, 0.16, 0.14, 'galvSteel', 'site');
        this.batch.addBox(mx, pr.tier1Y - 0.14, hw, pr.baySpacing, 0.16, 0.14, 'galvSteel', 'site');
        this.batch.addBox(mx, pr.tier2Y - 0.14, -hw, pr.baySpacing, 0.16, 0.14, 'galvSteel', 'site');
        this.batch.addBox(mx, pr.tier2Y - 0.14, hw, pr.baySpacing, 0.16, 0.14, 'galvSteel', 'site');
        if (Math.round((x - pr.startX) / pr.baySpacing) % 3 === 0) {
          this.batch.addStrut([x, 0.4, -hw], [x + pr.baySpacing, pr.tier1Y, -hw], 0.045, 'galvSteel', 'site');
          this.batch.addStrut([x, 0.4, hw], [x + pr.baySpacing, pr.tier1Y, hw], 0.045, 'galvSteel', 'site');
        }
      }
    }
    // Overhead cable tray
    this.batch.addBox((pr.startX + pr.endX) * 0.5, pr.tier2Y + 0.12, hw - 0.35, pr.endX - pr.startX, 0.08, 0.55, 'darkSteel', 'site');
  }

  _buildBuildings() {
    const b = SITE_CONFIG.buildings;
    const makeBldg = (cfg, label, wallMat = 'cladding', roofMat = 'darkSteel') => {
      const m = new THREE.Mesh(
        this.mats.getGeo(`bldg_${cfg.w}_${cfg.h}_${cfg.d}`, () => new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d)),
        this.mats.getMat(wallMat)
      );
      m.position.set(cfg.x, cfg.h * 0.5, cfg.z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);

      const roof = new THREE.Mesh(
        this.mats.getGeo(`roof_${cfg.w}_${cfg.d}`, () => new THREE.BoxGeometry(cfg.w + 0.45, 0.25, cfg.d + 0.45)),
        this.mats.getMat(roofMat)
      );
      roof.position.set(cfg.x, cfg.h + 0.12, cfg.z);
      this.scene.add(roof);

      this._addZoneLabel(label, cfg.x, cfg.h + 1.0, cfg.z, 'site');
    };

    makeBldg(b.ccr, 'CCR & QUALITY LAB');
    makeBldg(b.mcc, 'MCC SUBSTATION');
    makeBldg(b.firePumpHouse, 'FIRE PUMP HOUSE', 'safetyRed', 'whiteTrim');
    makeBldg(b.gatehouse, 'SECURITY GATEHOUSE');

    // Control room observation window strip
    const win = new THREE.Mesh(this.mats.getGeo('ccr_win', () => new THREE.BoxGeometry(7.2, 1.4, 0.12)), this.mats.getMat('windowGlass'));
    win.position.set(b.ccr.x, 2.2, b.ccr.z - b.ccr.d * 0.5 - 0.02);
    this.scene.add(win);

    // Outdoor pad-mounted transformer beside MCC
    this.batch.addBox(b.mcc.x + 6.5, 1.1, b.mcc.z, 2.2, 2.2, 1.8, 'darkSteel', 'site');
    this.batch.addBox(b.mcc.x + 6.5, 2.4, b.mcc.z, 0.2, 0.5, 0.2, 'whiteTrim', 'site');

    // Covered Bauxite Stockpile Canopy (Area 100)
    const sp = b.stockpile;
    for (const sx of [-sp.w * 0.46, sp.w * 0.46]) {
      for (const sz of [-sp.d * 0.46, sp.d * 0.46]) {
        this.batch.addBox(sp.x + sx, sp.h * 0.5, sp.z + sz, 0.24, sp.h, 0.24, 'darkSteel', 'area100');
      }
    }
    this.batch.addBox(sp.x, sp.h, sp.z, sp.w + 0.8, 0.22, sp.d + 0.8, 'cladding', 'area100', 0, 0, 0, { castShadow: true });
    // Raw red-brown bauxite ore mound
    const mound = new THREE.Mesh(this.mats.getGeo('ore_mound', () => new THREE.ConeGeometry(3.2, 2.8, 12)), this.mats.getMat('oreBauxite'));
    mound.position.set(sp.x, 1.4, sp.z);
    mound.castShadow = true;
    this.scene.add(mound);
    this._addZoneLabel('BAUXITE STOCKPILE', sp.x, sp.h + 0.9, sp.z, 'area100');

    // Cantilevered Steel PAC Loading Gantry (NO truck, NO people!)
    const lg = b.loadingGantry;
    for (const lx of [-1.6, 1.6]) {
      this.batch.addBox(lg.x + lx, lg.h * 0.5, lg.z + 2.1, 0.24, lg.h, 0.24, 'darkSteel', 'area700');
      this.batch.addBox(lg.x + lx, lg.h * 0.5, lg.z - 2.1, 0.24, lg.h, 0.24, 'darkSteel', 'area700');
    }
    this.batch.addBox(lg.x, lg.h, lg.z, lg.w, 0.20, lg.d, 'reactorTeal', 'area700', 0, 0, 0, { castShadow: true });
    // Articulated stainless loading arm hanging cleanly beneath canopy
    this.batch.addCylinder(lg.x, lg.h - 1.25, lg.z, 0.08, 0.08, 2.1, 'stainless', 'area700');
    this.batch.addBox(lg.x, 0.04, lg.z, 3.8, 0.04, 5.0, 'hazardChevron', 'area700');
    this._addZoneLabel('PAC LOADING GANTRY', lg.x, lg.h + 0.85, lg.z, 'area700');
  }

  _buildAllPiping() {
    const _up = new THREE.Vector3(0, 1, 0);
    for (const route of PIPE_ROUTES) {
      const pipeMat = this.mats.getMat(`pipe_${route.service}`);
      const flowMat = this.mats.getFlowMat(route.service);
      const r = route.d * 0.5;
      const pts = route.points.map((p) => new THREE.Vector3(...p));

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dir = new THREE.Vector3().subVectors(b, a);
        const len = dir.length();
        if (len < 0.05) continue;

        const mid = a.clone().add(b).multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(_up, dir.clone().normalize());

        const geo = this.mats.getGeo(`seg_${r.toFixed(3)}`, () => new THREE.CylinderGeometry(r, r, 1, 10));
        const mesh = new THREE.Mesh(geo, pipeMat);
        mesh.position.copy(mid);
        mesh.quaternion.copy(quat);
        mesh.scale.set(1, len, 1);
        mesh.castShadow = r >= 0.08;
        mesh.receiveShadow = true;
        mesh.userData = { type: 'stream', streamId: route.streamId };
        this.scene.add(mesh);
        this.clickableMeshes.push(mesh);
        this.areaMeshEntries.push({ mesh, areaKey: route.area, solidMat: pipeMat, tag: null });

        // Directional flow pulse sheath (shared shader program per service!)
        const fGeo = this.mats.getGeo(`fseg_${r.toFixed(3)}`, () => new THREE.CylinderGeometry(r * 1.14, r * 1.14, 1, 8, 1, true));
        const fMesh = new THREE.Mesh(fGeo, flowMat);
        fMesh.position.copy(mid);
        fMesh.quaternion.copy(quat);
        fMesh.scale.set(1, len * 0.96, 1);
        this.scene.add(fMesh);

        // Raised-face bolted flanges batched at segment junctions
        if (i === 0) this.batch.addPipeFlange(a, dir, r, 'darkSteel', route.area);
        if (len > 1.8) this.batch.addPipeFlange(mid, dir, r, 'darkSteel', route.area);

        // Elbow sphere
        if (i < pts.length - 2) {
          const elbow = new THREE.Mesh(this.mats.getGeo(`elb_${r.toFixed(3)}`, () => new THREE.SphereGeometry(r * 1.06, 10, 8)), pipeMat);
          elbow.position.copy(b);
          this.scene.add(elbow);
          this.areaMeshEntries.push({ mesh: elbow, areaKey: route.area, solidMat: pipeMat, tag: null });
        }

        // Valves specified on route
        if (route.valves) {
          for (const v of route.valves) {
            if (v.idx === i) {
              this.batch.addCylinder(mid.x, mid.y, mid.z, r * 1.8, r * 1.8, 0.24, 'darkSteel', route.area, quat, 10);
              if (v.type === 'control') {
                this.batch.addCylinder(mid.x, mid.y + r + 0.28, mid.z, 0.04, 0.04, 0.35, 'darkSteel', route.area, null, 6);
                this.batch.addCylinder(mid.x, mid.y + r + 0.50, mid.z, 0.19, 0.16, 0.14, 'safetyGreen', route.area, null, 10);
              } else {
                this.batch.addCylinder(mid.x, mid.y + r + 0.22, mid.z, 0.16, 0.16, 0.04, 'safetyRed', route.area, null, 10);
              }
            }
          }
        }
      }
    }
  }

  _buildHsseInfrastructure() {
    // 1. 110% Secondary Containment Concrete Bunds
    Object.entries(SITE_CONFIG.bunds).forEach(([key, b]) => {
      const mat = key === 'hcl' || key === 'digestion' ? 'acidBrick' : 'concrete';
      const hw = b.w * 0.5;
      const hd = b.d * 0.5;
      this.batch.addBox(b.x, b.wallH * 0.5, b.z - hd, b.w, b.wallH, b.wallT, mat, 'site', 0, 0, 0, { isHsse: true });
      this.batch.addBox(b.x, b.wallH * 0.5, b.z + hd, b.w, b.wallH, b.wallT, mat, 'site', 0, 0, 0, { isHsse: true });
      this.batch.addBox(b.x - hw, b.wallH * 0.5, b.z, b.wallT, b.wallH, b.d, mat, 'site', 0, 0, 0, { isHsse: true });
      this.batch.addBox(b.x + hw, b.wallH * 0.5, b.z, b.wallT, b.wallH, b.d, mat, 'site', 0, 0, 0, { isHsse: true });
      this.batch.addBox(b.x, b.wallH + 0.02, b.z - hd, b.w, 0.05, b.wallT + 0.04, 'safetyYellow', 'site', 0, 0, 0, { isHsse: true });
      this.batch.addBox(b.x, b.wallH + 0.02, b.z + hd, b.w, 0.05, b.wallT + 0.04, 'safetyYellow', 'site', 0, 0, 0, { isHsse: true });
    });

    // 2. NFPA 24 Dedicated Red Firewater Ring Main + Hydrants
    const fy = 0.22;
    const fPts = [[-47, -25], [45, -25], [45, 24], [-47, 24]];
    for (let i = 0; i < 4; i++) {
      const a = fPts[i];
      const b = fPts[(i + 1) % 4];
      this.batch.addStrut([a[0], fy, a[1]], [b[0], fy, b[1]], 0.11, 'safetyRed', 'site', { isHsse: true });
    }
    const hydrants = [
      [-45, -25], [-20, -25], [8, -25], [38, -25],
      [45, 10], [22, 24], [-8, 24], [-34, 24],
    ];
    for (const [hx, hz] of hydrants) {
      this.batch.addCylinder(hx, 0.52, hz, 0.14, 0.14, 1.04, 'safetyRed', 'site', null, 10, { isHsse: true });
      this.batch.addBox(hx, 0.90, hz, 0.42, 0.12, 0.14, 'safetyRed', 'site', 0, 0, 0, { isHsse: true });
    }

    // 3. ANSI/ISEA Z358.1 Safety Showers & Eyewashes (Safety Green)
    const showers = [
      [-17.2, 16.5], [-4.8, 16.5], [14.2, 14.5], [27.0, 17.5], [25.0, -13.5], [-24.0, 14.5],
    ];
    for (const [sx, sz] of showers) {
      this.batch.addCylinder(sx, 1.25, sz, 0.055, 0.055, 2.50, 'safetyGreen', 'site', null, 8, { isHsse: true });
      this.batch.addCylinder(sx + 0.25, 2.38, sz, 0.18, 0.04, 0.18, 'safetyGreen', 'site', null, 10, { isHsse: true });
      this.batch.addCylinder(sx, 1.05, sz + 0.22, 0.22, 0.16, 0.08, 'safetyYellow', 'site', null, 10, { isHsse: true });
    }

    // 4. Safety Yellow Crash Bollards
    const bollards = [
      [-16.8, 16.2], [-16.8, 23.4], [-9.2, 23.4],
      [35.6, 15.6], [43.4, 15.6], [43.4, 22.8],
      [-42.0, -2.4], [-42.0, 2.4], [36.0, -2.4], [36.0, 2.4],
      [-23.5, -20.5], [-16.5, -20.5],
    ];
    for (const [bx, bz] of bollards) {
      this.batch.addCylinder(bx, 0.55, bz, 0.09, 0.09, 1.10, 'safetyYellow', 'site', null, 8, { isHsse: true });
      this.batch.addCylinder(bx, 0.85, bz, 0.095, 0.095, 0.14, 'darkSteel', 'site', null, 8, { isHsse: true });
    }

    // 5. Perimeter Security Fence
    const f = SITE_CONFIG.fence;
    for (let x = f.minX; x <= f.maxX; x += 6) {
      this.batch.addCylinder(x, f.height * 0.5, f.minZ, 0.05, 0.05, f.height, 'darkSteel', 'site', null, 6, { isHsse: true });
      if (Math.abs(x - 12.0) > 4.5) {
        this.batch.addCylinder(x, f.height * 0.5, f.maxZ, 0.05, 0.05, f.height, 'darkSteel', 'site', null, 6, { isHsse: true });
      }
    }
    for (let z = f.minZ; z <= f.maxZ; z += 6) {
      this.batch.addCylinder(f.minX, f.height * 0.5, z, 0.05, 0.05, f.height, 'darkSteel', 'site', null, 6, { isHsse: true });
      this.batch.addCylinder(f.maxX, f.height * 0.5, z, 0.05, 0.05, f.height, 'darkSteel', 'site', null, 6, { isHsse: true });
    }
    this.batch.addStrut([f.minX, f.height - 0.1, f.minZ], [f.maxX, f.height - 0.1, f.minZ], 0.035, 'darkSteel', 'site', { isHsse: true });
    this.batch.addStrut([f.minX, f.height - 0.1, f.minZ], [f.minX, f.height - 0.1, f.maxZ], 0.035, 'darkSteel', 'site', { isHsse: true });
    this.batch.addStrut([f.maxX, f.height - 0.1, f.minZ], [f.maxX, f.height - 0.1, f.maxZ], 0.035, 'darkSteel', 'site', { isHsse: true });
    this.batch.addStrut([f.minX, f.height - 0.1, f.maxZ], [7.5, f.height - 0.1, f.maxZ], 0.035, 'darkSteel', 'site', { isHsse: true });
    this.batch.addStrut([16.5, f.height - 0.1, f.maxZ], [f.maxX, f.height - 0.1, f.maxZ], 0.035, 'darkSteel', 'site', { isHsse: true });

    // Gate Boom Barrier (South entrance)
    this.batch.addBox(12.0, 1.05, 36.8, 7.6, 0.12, 0.12, 'safetyRed', 'site', 0, 0, 0, { isHsse: true });

    // 6. Animated Windsock
    const pole = new THREE.Mesh(this.mats.getGeo('ws_pole', () => new THREE.CylinderGeometry(0.05, 0.07, 7.2, 8)), this.mats.getMat('galvSteel'));
    pole.position.set(-22.0, 3.6, 20.5);
    this.hsseGroup.add(pole);
    this.windsock = new THREE.Mesh(this.mats.getGeo('ws_sock', () => new THREE.ConeGeometry(0.32, 1.8, 10, 1, true)), this.mats.getMat('safetyRed'));
    this.windsock.position.set(-21.1, 7.0, 20.5);
    this.windsock.rotation.z = -Math.PI * 0.46;
    this.hsseGroup.add(this.windsock);
  }

  _buildPerimeterTrees() {
    const spots = [];
    for (let x = -66; x <= 66; x += 14) {
      spots.push([x, -45]);
      if (Math.abs(x - 12) > 12) spots.push([x, 45]);
    }
    for (let z = -34; z <= 34; z += 14) {
      spots.push([-67, z]);
      spots.push([67, z]);
    }
    for (const [tx, tz] of spots) {
      this.batch.addCylinder(tx, 1.6, tz, 0.22, 0.34, 3.2, 'treeTrunk', 'site', null, 7);
      this.batch.addCylinder(tx, 4.4, tz, 0.4, 2.2, 3.6, 'treeFoliage', 'site', null, 8);
    }
  }

  _buildPlumes() {
    const steamMat = new THREE.SpriteMaterial({
      map: this.mats.textures.steam,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const emit = (x, y, z, count, maxH, maxScale) => {
      for (let i = 0; i < count; i++) {
        const s = new THREE.Sprite(steamMat);
        s.position.set(x, y, z);
        this.plumeGroup.add(s);
        this.plumes.push({ sprite: s, bx: x, by: y, bz: z, phase: i / count, maxH, maxScale });
      }
    };
    emit(23.2, 16.7, -18.5, 6, 8.5, 4.2);
    emit(29.8, 4.9, -15.5, 5, 5.5, 3.8);
    emit(33.2, 4.9, -15.5, 5, 5.5, 3.8);
  }

  _setupInteractions() {
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, this.camera);
      const hits = raycaster.intersectObjects(this.clickableMeshes, false);
      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.type === 'equipment' && this.onSelectEquipment) this.onSelectEquipment(ud.tag);
        else if (ud.type === 'stream' && this.onSelectStream) this.onSelectStream(ud.streamId);
      }
    });
  }

  setCameraPreset(presetName) {
    const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.overview;
    this.focusedArea = presetName;
    this.camTransition = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...preset.pos),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...preset.target),
      t: 0,
    };
    this._applyIsolationState();
  }

  setIsolateMode(on) {
    this.isolateMode = Boolean(on);
    this._applyIsolationState();
    return this.isolateMode;
  }

  _applyIsolationState() {
    const isolate = this.isolateMode && this.focusedArea !== 'overview';
    const ghostMat = this.mats.getMat('ghostArea');
    const wireMat = this.mats.getMat('wireframeXray');

    for (const entry of this.areaMeshEntries) {
      const isWire = entry.tag && (this.globalWiremesh || this.unitWireState[entry.tag]);
      const isShell = entry.tag && (this.shellEntries[entry.tag] || []).some((s) => s.mesh === entry.mesh);
      if (isolate && entry.areaKey !== this.focusedArea && entry.areaKey !== 'site') {
        entry.mesh.material = ghostMat;
      } else if (isWire && isShell) {
        entry.mesh.material = wireMat;
      } else {
        entry.mesh.material = entry.solidMat;
      }
    }

    for (const lbl of this.areaLabelEntries) {
      const show = this.labelsVisible && (!isolate || lbl.areaKey === this.focusedArea || lbl.areaKey === 'site');
      lbl.labelObj.visible = show;
      lbl.el.style.display = show ? '' : 'none';
    }
  }

  setGlobalWiremesh(on) {
    this.globalWiremesh = Boolean(on);
    this._applyIsolationState();
  }

  toggleUnitWiremesh(tag) {
    this.unitWireState[tag] = !this.unitWireState[tag];
    this._applyIsolationState();
    return this.unitWireState[tag];
  }

  setLabelsVisible(visible) {
    this.labelsVisible = Boolean(visible);
    if (this.labelRenderer) {
      this.labelRenderer.domElement.style.display = this.labelsVisible ? '' : 'none';
    }
    this._applyIsolationState();
  }

  setHsseVisible(visible) {
    this.hsseVisible = Boolean(visible);
    this.hsseGroup.visible = this.hsseVisible;
  }

  setSkyMode(mode) {
    this.skyMode = mode === 'golden' ? 'golden' : 'daylight';
    this._updateEnvironment(this.skyMode);
  }

  setQuality(mode) {
    this.qualityMode = mode;
    if (mode === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      if (this.sunLight.shadow.map) { this.sunLight.shadow.map.dispose(); this.sunLight.shadow.map = null; }
      this.plumeGroup.visible = true;
    } else if (mode === 'fast') {
      this.renderer.setPixelRatio(1.0);
      this.renderer.shadowMap.enabled = false;
      this.plumeGroup.visible = false;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      if (this.sunLight.shadow.map) { this.sunLight.shadow.map.dispose(); this.sunLight.shadow.map = null; }
      this.plumeGroup.visible = true;
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  getPerfStats() {
    return {
      fps: Math.round(this._fpsValue),
      calls: this.renderer ? this.renderer.info.render.calls : 0,
      triangles: this.renderer ? this.renderer.info.render.triangles : 0,
      instancedBatches: this.instancedBatches,
    };
  }

  update() {
    if (!this.engine) return;
    Object.entries(this.statusBeacons).forEach(([tag, mesh]) => {
      const eq = this.engine.equipment?.[tag];
      const st = eq?.edt?.fsmState || eq?.edt?.status || 'RUNNING';
      if (st === 'TRIPPED' || st === 'FAULT') mesh.material = this.mats.getMat('beaconRed');
      else if (st === 'STOPPED' || st === 'IDLE') mesh.material = this.mats.getMat('beaconAmber');
      else mesh.material = this.mats.getMat('beaconGreen');
    });
  }

  _animate() {
    if (this._isDisposed) return;
    this.rafId = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.08);
    const t = this.clock.elapsedTime;
    this._fpsFrames++;
    this._fpsAccum += dt;
    if (this._fpsAccum >= 0.5) {
      this._fpsValue = this._fpsFrames / this._fpsAccum;
      this._fpsFrames = 0;
      this._fpsAccum = 0;
    }

    this.mats.flowUniforms.uTime.value = t;

    if (this.camTransition) {
      this.camTransition.t += dt * 1.45;
      const k = 1 - Math.pow(1 - Math.min(this.camTransition.t, 1), 3);
      this.camera.position.lerpVectors(this.camTransition.startPos, this.camTransition.endPos, k);
      this.controls.target.lerpVectors(this.camTransition.startTarget, this.camTransition.endTarget, k);
      if (this.camTransition.t >= 1) this.camTransition = null;
    }

    if (this.engine?.isRunning) {
      for (const a of this.animations) {
        if (a.kind === 'rotX') a.target.rotation.x += dt * a.speed;
        else if (a.kind === 'rotY') a.target.rotation.y += dt * a.speed;
        else if (a.kind === 'rotZ') a.target.rotation.z += dt * a.speed;
        else if (a.kind === 'oscZ') a.target.rotation.z = 0.14 + Math.sin(t * a.speed) * 0.06;
        else if (a.kind === 'flicker') a.target.scale.set(1, 0.92 + Math.sin(t * 14) * 0.08, 1);
        else if (a.kind === 'blink') a.target.visible = Math.sin(t * a.speed * Math.PI) > 0;
        else if (a.kind === 'conveyor') {
          for (const c of a.target) {
            const p = (c.offset + t * a.speed) % 1;
            c.mesh.position.set((p - 0.5) * c.len, 0.22, 0);
          }
        }
      }
      if (this.windsock) {
        this.windsock.rotation.y = Math.sin(t * 2.2) * 0.16;
      }
    }

    if (this.plumeGroup.visible) {
      for (const p of this.plumes) {
        const u = (p.phase + t * 0.18) % 1;
        p.sprite.position.set(p.bx + u * 2.4, p.by + u * p.maxH, p.bz + Math.sin(t + p.phase * 6) * 0.35);
        const s = 0.8 + u * p.maxScale;
        p.sprite.scale.set(s, s, 1);
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (this.labelsVisible) {
      this.labelRenderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this._isDisposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    if (this.controls) this.controls.dispose();
    if (this.mats) this.mats.dispose();
    if (this.renderer) this.renderer.dispose();
  }
}
