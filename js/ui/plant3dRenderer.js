/**
 * INTERACTIVE 3D INDUSTRIAL PLANT DIGITAL TWIN RENDERER (Three.js)
 * AutoCAD Plant 3D & HSSE Compliant Engineering Fidelity:
 * - ASME A13.1 Color Coding (Red = Firewater ONLY; Yellow = Corrosive HCl & LPG; Green = Water/Safety)
 * - 110% Secondary Containment Bunds (TK-601 HCl, R-601/R-602 Digestion, TK-702 PAC)
 * - NFPA 24 Firewater Ring Main, Fire Hydrants & Monitors
 * - ANSI/ISEA Z358.1 Safety Showers & Eyewashes + OSHA Guardrails & Crash Bollards
 * - Enforced Spacing & Maintenance Pull Zones (FP-601 plate bay, E-701 bundle pull)
 * - Perimeter Security Fence, Gate Boom Barriers, Pedestrian Walkways, & Windsock
 * - Light Mode Daylight Layout (Documentations/layout_16.07.26.pdf) + Blender Wiremesh Toggle
 */

import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'https://esm.sh/three@0.160.0/examples/jsm/renderers/CSS2DRenderer.js';

// ASME A13.1 / ISO 14726 Compliant Pipe & Service Color Coding
const SERVICE_COLORS = {
  firewater: 0xdc2626, // Safety Red — strictly Fire Protection ONLY
  acid: 0xeab308,      // Safety Yellow — Corrosive 32% HCl & LPG Fuel Gas
  water: 0x16a34a,     // Safety Green — Process & Cooling Water
  effluent: 0x0284c7,  // Industrial Blue/Cyan — Scrubber Effluent to ETP
  bauxite: 0xb45309,   // Amber/Brown — Slurries & Ore
  calcine: 0xd97706,   // Ochre — Calcined Solids
  gas: 0x64748b,       // Slate Grey — Flue Gas
  pac: 0x0d9488,       // Process Teal — PAC Liquor & Product
};

const CAMERA_PRESETS = {
  overview: { pos: [0, 34, 46], target: [1, 1.5, 0] },
  area100: { pos: [-14, 8.5, 4.5], target: [-13.5, 1.8, -5.2] },
  area200: { pos: [-4.5, 8.5, 6.0], target: [-4.5, 2.0, -5.2] },
  area300: { pos: [4.5, 11.0, 5.5], target: [4.5, 3.8, -5.2] },
  area400: { pos: [11.5, 7.5, 4.0], target: [11.5, 1.5, -5.2] },
  area500: { pos: [-14.5, 8.5, 15.0], target: [-14.5, 1.8, 5.2] },
  area600: { pos: [-1.5, 9.5, 16.0], target: [-1.5, 2.0, 5.2] },
  area700: { pos: [13.5, 10.5, 17.0], target: [13.5, 2.0, 5.2] },
};

const UNIT_AREA_MAP = {
  'CR-101': 'area100', 'BN-101': 'area100',
  'RK-201': 'area200',
  'CY-301': 'area300', 'BH-301': 'area300', 'SC-301': 'area300',
  'MS-401': 'area400',
  'BN-501': 'area500', 'TK-501': 'area500', 'P-501': 'area500', 'P-502': 'area500', 'HC-501': 'area500', 'ML-501': 'area500',
  'R-601': 'area600', 'R-602': 'area600', 'FP-601': 'area600', 'BN-601': 'area600', 'TK-601': 'area600',
  'H-701': 'area700', 'R-701': 'area700', 'R-702': 'area700', 'E-701': 'area700', 'TK-702': 'area700',
};

function getStreamArea(streamId) {
  const s = String(streamId);
  if (s.startsWith('1')) return 'area100';
  if (s.startsWith('2')) return 'area200';
  if (s.startsWith('3')) return 'area300';
  if (s.startsWith('4')) return 'area400';
  if (s.startsWith('5')) return 'area500';
  if (s.startsWith('6')) return 'area600';
  if (s.startsWith('7')) return 'area700';
  return 'site';
}

export class Plant3dRenderer {
  constructor(containerId, engine, onSelectStream, onSelectEquipment) {
    this.container = document.getElementById(containerId);
    this.engine = engine;
    this.onSelectStream = onSelectStream;
    this.onSelectEquipment = onSelectEquipment;

    this.shellEntries = {};
    this.pipeShellEntries = [];
    this.unitWireState = {};
    this.globalWiremesh = false;
    this.labelsVisible = true;
    this.hsseVisible = true;
    this.isolateMode = true;
    this.focusedArea = 'overview';

    this.areaMeshEntries = []; // [{ mesh, areaKey, solidMat, tag }]
    this.areaLabelEntries = []; // [{ el, labelObj, areaKey }]

    this.animatedParts = {};
    this.statusBeacons = {};
    this.flowShaders = [];
    this.sightWheels = [];
    this.conveyorChunks = [];
    this.stackPlume = null;
    this.steamPlumes = [];
    this.coolingFans = [];
    this.etpBridge = null;
    this.floodLights = [];
    this.kilnGlowLight = null;
    this.windsock = null;
    this.skyMode = 'daylight';

    this.clickableMeshes = [];
    this.camTransition = null;
    this.clock = new THREE.Clock();

    this.hsseGroup = new THREE.Group();

    this.initScene();
    this.initPbrTextures();
    this.initMaterials();
    this.buildSkyDome();
    this.updateEnvironmentMap('daylight');
    this.buildSiteLayout();
    this.buildPipeRacks();
    this.buildAllEquipment();
    this.buildAllConveyorsAndPiping();
    this.buildValvesAndInstrumentation();
    this.buildHsseInfrastructure();
    this.scene.add(this.hsseGroup);

    this.setupInteractions();
    this.animate();
  }

  initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdbeafe);
    this.scene.fog = new THREE.FogExp2(0xdbeafe, 0.0036);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 380);
    this.camera.position.set(...CAMERA_PRESETS.overview.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.labelRenderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 128;
    this.controls.target.set(...CAMERA_PRESETS.overview.target);

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x94a3b8, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 2.1);
    this.sunLight.position.set(34, 48, 30);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 155;
    this.sunLight.shadow.camera.left = -48;
    this.sunLight.shadow.camera.right = 48;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -36;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    this.fillLight.position.set(-28, 22, -24);
    this.scene.add(this.fillLight);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
  }

  makeCanvasTexture(size, drawFn, { repeat = [1, 1], colorSpace = THREE.NoColorSpace } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = colorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  initPbrTextures() {
    const stainlessRough = this.makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#555555';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2) {
        const v = 68 + Math.floor(Math.random() * 44);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, s, 1 + (Math.random() > 0.7 ? 1 : 0));
      }
    }, { repeat: [2, 2] });

    const concreteMap = this.makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2400; i++) {
        const v = 205 + Math.floor(Math.random() * 38);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, s - 2, s - 2);
      ctx.beginPath();
      ctx.moveTo(s / 2, 0);
      ctx.lineTo(s / 2, s);
      ctx.moveTo(0, s / 2);
      ctx.lineTo(s, s / 2);
      ctx.stroke();
    }, { repeat: [4, 4], colorSpace: THREE.SRGBColorSpace });

    const asphaltMap = this.makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3600; i++) {
        const v = 54 + Math.floor(Math.random() * 36);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
    }, { repeat: [6, 6], colorSpace: THREE.SRGBColorSpace });

    const claddingBump = this.makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 16) {
        ctx.fillStyle = '#d4d4d4';
        ctx.fillRect(x, 0, 7, s);
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(x + 8, 0, 7, s);
      }
    }, { repeat: [4, 1] });

    const hazardMap = this.makeCanvasTexture(128, (ctx, s) => {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#1e293b';
      for (let i = -s; i < s * 2; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i + 16 - s, s);
        ctx.lineTo(i - s, s);
        ctx.closePath();
        ctx.fill();
      }
    }, { repeat: [4, 1], colorSpace: THREE.SRGBColorSpace });

    const steamSprite = this.makeCanvasTexture(128, (ctx, s) => {
      const grad = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      grad.addColorStop(0.45, 'rgba(241, 245, 249, 0.45)');
      grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
    }, { repeat: [1, 1], colorSpace: THREE.SRGBColorSpace });

    this.textures = { stainlessRough, concreteMap, asphaltMap, claddingBump, hazardMap, steamSprite };
  }

  initMaterials() {
    this.mats = {
      ss316: new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.86,
        roughness: 0.28,
        roughnessMap: this.textures.stainlessRough,
        bumpMap: this.textures.stainlessRough,
        bumpScale: 0.008,
      }),
      csDark: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.58, roughness: 0.46 }),
      csBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.42, roughness: 0.38 }),
      csTeal: new THREE.MeshStandardMaterial({ color: 0x0d9488, metalness: 0.38, roughness: 0.4 }),
      csAmber: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.42, roughness: 0.42 }),
      csWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.18, roughness: 0.48 }),
      kilnShell: new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.68,
        roughness: 0.48,
        roughnessMap: this.textures.stainlessRough,
        bumpMap: this.textures.stainlessRough,
        bumpScale: 0.012,
      }),
      concrete: new THREE.MeshStandardMaterial({
        map: this.textures.concreteMap,
        bumpMap: this.textures.concreteMap,
        bumpScale: 0.015,
        metalness: 0.04,
        roughness: 0.88,
      }),
      bundConcrete: new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        bumpMap: this.textures.concreteMap,
        bumpScale: 0.018,
        metalness: 0.06,
        roughness: 0.85,
      }),
      padBorder: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.12, roughness: 0.78 }),
      grass: new THREE.MeshStandardMaterial({ color: 0xa7c08c, metalness: 0.0, roughness: 0.96 }),
      hillForest: new THREE.MeshStandardMaterial({ color: 0x84a973, metalness: 0.0, roughness: 0.95 }),
      asphalt: new THREE.MeshStandardMaterial({
        map: this.textures.asphaltMap,
        bumpMap: this.textures.asphaltMap,
        bumpScale: 0.01,
        metalness: 0.04,
        roughness: 0.9,
      }),
      building: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        bumpMap: this.textures.claddingBump,
        bumpScale: 0.025,
        metalness: 0.12,
        roughness: 0.62,
      }),
      roof: new THREE.MeshStandardMaterial({
        color: 0x64748b,
        bumpMap: this.textures.claddingBump,
        bumpScale: 0.02,
        metalness: 0.35,
        roughness: 0.55,
      }),
      windowGlass: new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.75,
        roughness: 0.12,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.0,
      }),
      lampLens: new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfef08a,
        emissiveIntensity: 0.25,
      }),
      hazardStripe: new THREE.MeshStandardMaterial({ map: this.textures.hazardMap, roughness: 0.5 }),
      etpWater: new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.72,
        roughness: 0.08,
        metalness: 0.15,
      }),
      motor: new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.52, roughness: 0.36 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.22 }),
      rubberBelt: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.05, roughness: 0.88 }),
      // Strict ASME / OSHA / NFPA Safety Colors
      safetyRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.38, roughness: 0.36 }),
      safetyYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.3, roughness: 0.4 }),
      safetyGreen: new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.32, roughness: 0.4 }),
      safetyOrange: new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.32, roughness: 0.42 }),
      whiteStripe: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }),
      fenceMesh: new THREE.MeshBasicMaterial({ color: 0x64748b, wireframe: true, transparent: true, opacity: 0.42 }),
      gaugeFace: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
      sightGlass: new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.52,
        roughness: 0.06,
        metalness: 0.08,
      }),
      wireShell: new THREE.MeshBasicMaterial({
        color: 0x0284c7,
        wireframe: true,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
      wirePipe: new THREE.MeshBasicMaterial({
        color: 0x475569,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
      ghost: new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        roughness: 0.85,
      }),
    };
  }

  buildSkyDome() {
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x3b82f6) },
      uHorizonColor: { value: new THREE.Color(0xe0f2fe) },
      uGroundColor: { value: new THREE.Color(0xbcd1ab) },
      uSunDir: { value: new THREE.Vector3(34, 48, 30).normalize() },
      uSunColor: { value: new THREE.Color(0xfffbeb) },
    };
    const skyGeo = new THREE.SphereGeometry(175, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHorizonColor, uGroundColor, pow(clamp(-h * 3.0, 0.0, 1.0), 0.6));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 220.0) * 1.4;
          col += uSunColor * pow(sunDot, 16.0) * 0.28;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);
  }

  updateEnvironmentMap(mode) {
    const envScene = new THREE.Scene();
    const envDome = new THREE.Mesh(
      new THREE.SphereGeometry(30, 16, 12),
      this.skyDome.material
    );
    envScene.add(envDome);
    if (this.envRenderTarget) this.envRenderTarget.dispose();
    this.envRenderTarget = this.pmremGenerator.fromScene(envScene, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = mode === 'golden' ? 0.78 : 0.88;
  }

  setSkyMode(mode) {
    this.skyMode = mode === 'golden' ? 'golden' : 'daylight';
    if (this.skyMode === 'golden') {
      this.skyUniforms.uTopColor.value.setHex(0x1e3a5f);
      this.skyUniforms.uHorizonColor.value.setHex(0xfdba74);
      this.skyUniforms.uGroundColor.value.setHex(0x64748b);
      this.skyUniforms.uSunDir.value.set(-44, 14, 24).normalize();
      this.skyUniforms.uSunColor.value.setHex(0xffedd5);
      this.sunLight.position.set(-44, 15, 24);
      this.sunLight.color.setHex(0xfdba74);
      this.sunLight.intensity = 1.95;
      this.hemiLight.color.setHex(0xfed7aa);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 0.75;
      this.fillLight.intensity = 0.35;
      this.scene.fog.color.setHex(0xfed7aa);
      this.scene.fog.density = 0.0042;
      this.mats.windowGlass.emissiveIntensity = 0.85;
      this.mats.lampLens.emissiveIntensity = 1.4;
      for (const fl of this.floodLights) fl.intensity = 2.6;
    } else {
      this.skyUniforms.uTopColor.value.setHex(0x3b82f6);
      this.skyUniforms.uHorizonColor.value.setHex(0xe0f2fe);
      this.skyUniforms.uGroundColor.value.setHex(0xbcd1ab);
      this.skyUniforms.uSunDir.value.set(34, 48, 30).normalize();
      this.skyUniforms.uSunColor.value.setHex(0xfffbeb);
      this.sunLight.position.set(34, 48, 30);
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 2.1;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x94a3b8);
      this.hemiLight.intensity = 0.95;
      this.fillLight.intensity = 0.55;
      this.scene.fog.color.setHex(0xdbeafe);
      this.scene.fog.density = 0.0036;
      this.mats.windowGlass.emissiveIntensity = 0.0;
      this.mats.lampLens.emissiveIntensity = 0.25;
      for (const fl of this.floodLights) fl.intensity = 0;
    }
    this.updateEnvironmentMap(this.skyMode);
  }

  registerAreaGroup(areaKey, rootObj, tag = null) {
    rootObj.traverse((obj) => {
      if (obj.isMesh && !obj.userData?.ignoreGhost) {
        this.areaMeshEntries.push({
          mesh: obj,
          areaKey,
          solidMat: obj.material,
          tag,
        });
      }
    });
  }

  addZoneLabel(text, x, y, z, parent = this.scene, areaKey = 'site') {
    const div = document.createElement('div');
    div.className = 'zone-label-3d';
    div.textContent = text;
    const label = new CSS2DObject(div);
    label.position.set(x, y, z);
    parent.add(label);
    this.areaLabelEntries.push({ el: div, labelObj: label, areaKey });
  }

  addBuilding(name, x, z, w, h, d, roofMat = this.mats.roof, areaKey = 'site', opts = {}) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.16, d + 0.35), this.mats.concrete);
    plinth.position.y = 0.08;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mats.building);
    body.position.y = 0.16 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.18, d + 0.24), roofMat);
    cap.position.y = 0.16 + h + 0.09;
    cap.castShadow = true;
    g.add(cap);

    // Glazed curtain window bands on front & back
    if (opts.hasWindows !== false && w >= 4.0) {
      const winW = w * 0.68;
      const winH = Math.min(0.75, h * 0.32);
      const win = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, d + 0.04), this.mats.windowGlass);
      win.position.y = 0.16 + h * 0.56;
      g.add(win);
    }

    // Industrial roll-up bay door or canopy entrance
    if (opts.bayDoor) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(Math.min(2.2, w * 0.35), h * 0.65, 0.08), this.mats.csDark);
      door.position.set(0, 0.16 + (h * 0.65) / 2, d / 2 + 0.02);
      g.add(door);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(Math.min(2.4, w * 0.38), 0.12, 0.14), this.mats.hazardStripe);
      trim.position.set(0, 0.16 + h * 0.65 + 0.06, d / 2 + 0.03);
      g.add(trim);
    }

    // Rooftop HVAC condensers & vents
    if (w >= 4.0) {
      for (let rx = -w * 0.22; rx <= w * 0.22; rx += w * 0.44) {
        const unit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.65), this.mats.ss316);
        unit.position.set(rx, 0.16 + h + 0.39, 0);
        unit.castShadow = true;
        g.add(unit);
      }
    }

    this.scene.add(g);
    this.registerAreaGroup(areaKey, g);
    this.addZoneLabel(name, x, h + 1.05, z, this.scene, areaKey);
  }

  buildStaircase(x, y0, y1, zStart, zEnd, width = 1.05, areaKey = 'area300') {
    const g = new THREE.Group();
    const dy = y1 - y0;
    const dz = zEnd - zStart;
    const len = Math.hypot(dy, dz);
    const angle = Math.atan2(dy, dz);
    const steps = Math.max(6, Math.round(dy * 4.5));

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, Math.abs(dz) / steps + 0.04), this.mats.ss316);
      tread.position.set(x, y0 + dy * t, zStart + dz * t);
      tread.castShadow = true;
      g.add(tread);
    }
    for (const sx of [x - width / 2, x + width / 2]) {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, len), this.mats.csDark);
      stringer.position.set(sx, (y0 + y1) / 2, (zStart + zEnd) / 2);
      stringer.rotation.x = -angle;
      g.add(stringer);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, len), this.mats.safetyYellow);
      rail.position.set(sx, (y0 + y1) / 2 + 0.92, (zStart + zEnd) / 2);
      rail.rotation.x = -angle;
      g.add(rail);

      for (const t of [0.05, 0.5, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 6), this.mats.safetyYellow);
        post.position.set(sx, y0 + dy * t + 0.47, zStart + dz * t);
        g.add(post);
      }
    }
    this.scene.add(g);
    this.registerAreaGroup(areaKey, g);
  }

  buildAccessLadder(parent, x, y0, y1, z, facing = 0) {
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    g.rotation.y = facing;
    const h = y1 - y0;
    for (const rx of [-0.2, 0.2]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, h, 8), this.mats.safetyYellow);
      rail.position.set(rx, h / 2, 0);
      g.add(rail);
    }
    for (let ry = 0.3; ry < h; ry += 0.34) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 6), this.mats.safetyYellow);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, ry, 0);
      g.add(rung);
    }
    if (h > 2.2) {
      for (let cy = 2.0; cy <= h; cy += 0.65) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 6, 14, Math.PI * 1.4), this.mats.safetyYellow);
        hoop.rotation.x = Math.PI / 2;
        hoop.rotation.z = -Math.PI * 0.2;
        hoop.position.set(0, cy, 0.26);
        g.add(hoop);
      }
    }
    parent.add(g);
  }

  buildSubstationYard(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    const yardPad = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.14, 4.2), this.mats.concrete);
    yardPad.position.set(6.2, 0.07, 0);
    yardPad.receiveShadow = true;
    g.add(yardPad);

    for (const tz of [-1.05, 1.05]) {
      const tx = 6.2;
      const tank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.45, 1.15), this.mats.csDark);
      tank.position.set(tx, 0.86, tz);
      tank.castShadow = true;
      g.add(tank);
      // Cooling radiator fins
      for (let fx = -0.65; fx <= 0.65; fx += 0.22) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 1.42), this.mats.ss316);
        fin.position.set(tx + fx, 0.85, tz);
        g.add(fin);
      }
      // 3 HV porcelain bushings + conservator drum
      for (let bx = -0.45; bx <= 0.45; bx += 0.45) {
        const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.65, 10), this.mats.csAmber);
        bush.position.set(tx + bx, 1.9, tz);
        g.add(bush);
      }
      const conservator = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 12), this.mats.csDark);
      conservator.rotation.z = Math.PI / 2;
      conservator.position.set(tx - 0.1, 1.85, tz + 0.35);
      g.add(conservator);
    }
    this.scene.add(g);
    this.registerAreaGroup('site', g);
  }

  buildCoolingTower(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);

    // Concrete Cold Basin + Steel Louver Frame
    const basin = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.45, 4.4), this.mats.concrete);
    basin.position.y = 0.225;
    basin.receiveShadow = true;
    g.add(basin);

    const body = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.35, 3.8), this.mats.csWhite);
    body.position.y = 1.62;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Horizontal intake louver slats
    for (const ly of [0.85, 1.25, 1.65]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 3.92), this.mats.csDark);
      slat.position.y = ly;
      g.add(slat);
    }

    // 2x FRP Cylindrical Fan Shrouds + Spinning Axial Fans + Rising Steam Clouds
    for (const fx of [-2.1, 2.1]) {
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.35, 0.95, 22, 1, true), this.mats.ss316);
      shroud.material = this.mats.ss316.clone();
      shroud.material.side = THREE.DoubleSide;
      shroud.position.set(fx, 3.25, 0);
      shroud.castShadow = true;
      g.add(shroud);

      const fanGroup = new THREE.Group();
      fanGroup.position.set(fx, 3.1, 0);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), this.mats.csDark);
      fanGroup.add(hub);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.24), this.mats.safetyYellow);
        blade.rotation.y = (b * Math.PI) / 4;
        blade.rotation.x = 0.25;
        fanGroup.add(blade);
      }
      g.add(fanGroup);
      this.coolingFans.push(fanGroup);

      const plume = this.createSteamCloud(36, 0.72, 2.2, 0.75);
      plume.position.set(fx, 3.65, 0);
      g.add(plume);
      this.steamPlumes.push({ points: plume, maxH: 2.2, speed: 0.75 });
    }

    this.scene.add(g);
    this.registerAreaGroup('site', g);
    this.addZoneLabel('Cooling Tower & Boiler House', cx, 4.4, cz, this.scene, 'site');
  }

  buildEtpClarifier(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);

    // Adjacent circular ETP Clarifier Basin (x - 4.8 from control house center)
    const tankR = 2.6;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(tankR, tankR, 1.25, 28, 1, true), this.mats.concrete);
    wall.material = this.mats.concrete.clone();
    wall.material.side = THREE.DoubleSide;
    wall.position.set(-6.0, 0.625, 0);
    wall.castShadow = true;
    g.add(wall);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(tankR, 0.1, 8, 28), this.mats.concrete);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-6.0, 1.25, 0);
    g.add(rim);

    const water = new THREE.Mesh(new THREE.CylinderGeometry(tankR - 0.1, tankR - 0.1, 0.95, 28), this.mats.etpWater);
    water.position.set(-6.0, 0.55, 0);
    g.add(water);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(-6.0, 1.32, 0);
    const truss = new THREE.Mesh(new THREE.BoxGeometry(tankR * 2.05, 0.14, 0.45), this.mats.ss316);
    bridgeGroup.add(truss);
    const centerWell = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 14), this.mats.csTeal);
    centerWell.position.y = -0.15;
    bridgeGroup.add(centerWell);
    g.add(bridgeGroup);
    this.etpBridge = bridgeGroup;

    this.scene.add(g);
    this.registerAreaGroup('site', g);
  }

  buildPacLoadingGantry(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0.12, cz);

    // Stainless Spill Containment Catch Basin
    const pan = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 4.4), this.mats.ss316);
    pan.position.y = 0.05;
    pan.receiveShadow = true;
    g.add(pan);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.18), this.mats.hazardStripe);
    bumper.position.set(0, 0.12, 2.2);
    g.add(bumper);

    // Operator Access Platform & Yellow Safety Cage (no truck)
    const plat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 2.2), this.mats.csDark);
    plat.position.set(-0.7, 2.4, 0);
    plat.castShadow = true;
    g.add(plat);

    for (const pz of [-0.95, 0.95]) {
      for (const px of [-1.25, -0.15]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), this.mats.csDark);
        col.position.set(px, 1.2, pz);
        col.castShadow = true;
        g.add(col);
      }
    }
    // Safety yellow top guardrail
    for (const ry of [2.9, 3.35]) {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.04), this.mats.safetyYellow);
      r1.position.set(-0.7, ry, -1.05);
      g.add(r1);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.04), this.mats.safetyYellow);
      r2.position.set(-0.7, ry, 1.05);
      g.add(r2);
      const r3 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.15), this.mats.safetyYellow);
      r3.position.set(-1.3, ry, 0);
      g.add(r3);
    }

    // Articulated SS316 Top-Loading Pantograph Arm with Swivel Joints
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.9, 12), this.mats.ss316);
    riser.position.set(-0.2, 1.45, 0);
    g.add(riser);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 12), this.mats.ss316);
    boom.rotation.z = Math.PI / 2;
    boom.position.set(0.55, 2.85, 0);
    g.add(boom);
    const swivel = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), this.mats.brass);
    swivel.position.set(1.25, 2.85, 0);
    g.add(swivel);
    const dropPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 10), this.mats.csTeal);
    dropPipe.position.set(1.25, 2.25, 0);
    g.add(dropPipe);

    this.buildAccessLadder(g, -1.32, 0, 2.45, 0, -Math.PI / 2);

    this.scene.add(g);
    this.registerAreaGroup('area700', g);
    this.addZoneLabel('PAC Loading Gantry & Dispatch', cx, 3.9, cz, this.scene, 'area700');
  }

  buildHighMastLight(x, z, aimX = 0, aimZ = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 9.2, 10), this.mats.ss316);
    pole.position.y = 4.6;
    pole.castShadow = true;
    g.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.35), this.mats.csDark);
    head.position.set(0, 9.25, 0);
    head.lookAt(aimX, 9.25, aimZ);
    g.add(head);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.25), this.mats.lampLens);
    lens.position.set(0, -0.06, 0);
    head.add(lens);

    const pt = new THREE.PointLight(0xfef3c7, 0, 26, 1.6);
    pt.position.set(x, 8.8, z);
    this.scene.add(pt);
    this.floodLights.push(pt);
    this.scene.add(g);
  }

  buildPerimeterLandscape() {
    // Grounded outer site apron + subtle Awaso horizon rolling hills + perimeter tropical trees (outside plant fence)
    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(240, 190), this.mats.grass);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(1, -0.22, 0);
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Distant rolling hillside ridge silhouettes beyond plant perimeter
    const hills = [
      [-65, -48, 28, 8], [0, -56, 36, 11], [62, -46, 30, 9],
      [-74, 34, 26, 7], [76, 36, 28, 8], [10, 58, 40, 9],
    ];
    for (const [hx, hz, r, hh] of hills) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.mats.hillForest);
      hill.scale.set(1.4, hh / r, 0.9);
      hill.position.set(hx, -0.3, hz);
      this.scene.add(hill);
    }

    // Perimeter tropical foliage strictly outside the fence (|x|>39 or |z|>23)
    const treePositions = [
      [-41, -18], [-42, -9], [-41, 8], [-42, 18],
      [41, -17], [42, -8], [41, 9], [42, 18],
      [-26, -24], [-12, -24], [6, -24], [24, -24],
      [-24, 24], [-6, 24], [14, 24], [29, 24],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.85 });
    for (let i = 0; i < treePositions.length; i++) {
      const [tx, tz] = treePositions[i];
      const s = 0.85 + (i % 3) * 0.25;
      const tree = new THREE.Group();
      tree.position.set(tx, -0.1, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.25 * s, 2.2 * s, 7), trunkMat);
      trunk.position.y = 1.1 * s;
      trunk.castShadow = true;
      tree.add(trunk);
      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * s, 1), leafMat);
      crown1.position.y = 2.8 * s;
      crown1.castShadow = true;
      tree.add(crown1);
      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * s, 1), leafMat);
      crown2.position.set(0.45 * s, 3.6 * s, -0.25 * s);
      crown2.castShadow = true;
      tree.add(crown2);
      this.scene.add(tree);
    }
  }

  createSteamCloud(count, size, maxH, spread) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      positions[i * 3] = (Math.random() - 0.5) * spread * (0.3 + t);
      positions[i * 3 + 1] = t * maxH;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread * (0.3 + t);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: this.textures.steamSprite,
        color: 0xffffff,
        size,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
  }

  buildSiteLayout() {
    this.buildPerimeterLandscape();

    // 1. Site Pad Apron (84m x 46m)
    const ground = new THREE.Mesh(new THREE.BoxGeometry(84, 0.2, 46), this.mats.grass);
    ground.position.set(1, -0.12, 0);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. Asphalt Perimeter Loop Road (3.0m wide for fire truck turning) + Central Spine
    const roadSegments = [
      [1.0, -10.4, 54, 2.8],    // North loop road
      [1.0, 10.4, 54, 2.8],     // South loop road
      [-24.6, 0, 2.8, 23.6],    // West loop road
      [26.6, 0, 2.8, 23.6],     // East loop road
      [1.0, 0, 50, 2.0],        // Central access road (separates fired N row from S acid/PAC row)
      [-31.5, 0, 14, 2.8],      // Main Gate West approach
      [33.5, 0, 14, 2.8],       // Clearance Gate East exit
    ];
    for (const [rx, rz, rw, rd] of roadSegments) {
      const road = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.04, rd), this.mats.asphalt);
      road.position.set(rx, 0.01, rz);
      road.receiveShadow = true;
      this.scene.add(road);
    }

    // Road center dashed lane stripes along North & South loops
    for (let sx = -23.0; sx <= 25.0; sx += 2.6) {
      for (const sz of [-10.4, 10.4]) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.015, 0.11), this.mats.safetyYellow);
        dash.position.set(sx, 0.036, sz);
        this.scene.add(dash);
      }
    }

    // 3. Process Area Concrete Pads + Beveled Chamfer Curbs
    const pads = [
      [-20.0, -5.2, 5.0, 5.4],  // Covered Bauxite Storage
      [-13.5, -5.2, 6.2, 5.4],  // Area 100
      [-4.5, -5.2, 10.4, 5.4],  // Area 200 (Kiln)
      [4.5, -5.2, 7.2, 5.4],    // Area 300 (Flue Gas)
      [11.5, -5.2, 5.2, 5.4],   // Area 400 (Mag Sep)
      [18.5, -5.2, 6.4, 5.4],   // Future Expansion
      [-15.2, 5.2, 12.6, 6.0],  // Area 500 (Wet Grinding)
      [-3.5, 5.2, 9.4, 6.0],    // Area 600 (Leaching & Filtration)
      [4.6, 5.2, 4.4, 6.0],     // Chemical Storage (HCl) — Separated & Bunded
      [11.8, 5.2, 8.6, 6.0],    // Area 700 (Basification & E-701 tube pull space)
      [18.8, 5.2, 4.6, 6.0],    // Finished PAC Storage (TK-702 Bund)
      [23.2, 5.2, 3.2, 6.0],    // PAC Loading Gantry & Dispatch
    ];
    for (const [px, pz, pw, pd] of pads) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.16, 0.08, pd + 0.16), this.mats.padBorder);
      curb.position.set(px, 0.04, pz);
      curb.receiveShadow = true;
      this.scene.add(curb);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.14, pd), this.mats.concrete);
      pad.position.set(px, 0.05, pz);
      pad.receiveShadow = true;
      this.scene.add(pad);
    }

    // Area 300 Elevated Steel Platform (y = 2.2m) + Industrial Access Staircase
    const plat = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 4.4), this.mats.csDark);
    plat.position.set(4.5, 2.2, -5.2);
    plat.castShadow = true;
    plat.receiveShadow = true;
    this.scene.add(plat);
    this.registerAreaGroup('area300', plat);
    for (const dx of [-3.1, 0, 3.1]) {
      for (const dz of [-1.9, 1.9]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), this.mats.csDark);
        col.position.set(4.5 + dx, 1.1, -5.2 + dz);
        col.castShadow = true;
        this.scene.add(col);
        this.registerAreaGroup('area300', col);
      }
    }
    this.buildStaircase(7.4, 0.12, 2.28, -2.0, -3.9, 0.95, 'area300');

    // 4. Site Buildings & High-Detail Auxiliary Installations (layout_16.07.26.pdf)
    this.addBuilding('Electrical Substation', -29.5, -16.0, 6.5, 2.4, 4.5, this.mats.roof, 'site', { hasWindows: false, bayDoor: true });
    this.buildSubstationYard(-29.5, -16.0);

    const parking = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.05, 6.5), this.mats.asphalt);
    parking.position.set(-29.5, 0.01, -6.0);
    parking.receiveShadow = true;
    this.scene.add(parking);
    for (let pz = -8.4; pz <= -3.6; pz += 1.6) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.015, 0.08), this.mats.whiteStripe);
      bay.position.set(-29.5, 0.036, pz);
      this.scene.add(bay);
    }
    this.addZoneLabel('Staff Parking', -29.5, 0.8, -6.0);
    this.addBuilding('Administration Building', -29.5, 6.0, 6.0, 2.6, 5.5);

    // North Utility Strip (Z = -16.0)
    this.buildCoolingTower(-14.0, -16.0);
    this.addBuilding('Fire Station & Raw Water', -4.5, -16.0, 6.4, 2.2, 4.2, this.mats.safetyRed, 'site', { bayDoor: true });
    this.addZoneLabel('Future Expansion Area', 7.5, 0.6, -16.0);
    this.addBuilding('Utility Cooling & ETP Complex', 20.0, -16.0, 7.5, 2.6, 4.4);
    this.addBuilding('Covered Bauxite Storage', -20.0, -5.2, 4.4, 2.8, 4.4, this.mats.csAmber, 'area100', { hasWindows: false, bayDoor: true });

    // East Gate & PAC Loading Gantry (no truck)
    this.addBuilding('Security Post (Clearance)', 31.0, -3.5, 2.6, 2.0, 3.2);
    this.addZoneLabel('Clearance Gate', 34.5, 1.4, 0);
    this.addBuilding('Security Gatehouse', -31.0, -3.5, 2.6, 2.0, 3.2);
    this.addZoneLabel('Main Gate & Security', -34.5, 1.4, 0);
    this.buildPacLoadingGantry(23.2, 5.2);

    // South Support & Auxiliary Strip (Z = +16.0)
    this.addBuilding('First Aid / Canteen / Welfare', -13.0, 16.0, 12.5, 2.0, 3.8);
    this.addBuilding('Master Control Room', 0.0, 16.0, 6.8, 2.4, 4.0, this.mats.csBlue);
    this.addBuilding('Quality Control Lab', 8.0, 16.0, 5.8, 2.2, 4.0, this.mats.csTeal);
    this.addBuilding('Effluent Treatment Plant (ETP)', 20.5, 16.0, 7.2, 1.9, 4.2, this.mats.csTeal, 'site', { bayDoor: true });
    this.buildEtpClarifier(20.5, 16.0);

    // High-Mast Floodlight Towers at Process Loop Corners
    this.buildHighMastLight(-23.2, -10.0, 0, 0);
    this.buildHighMastLight(25.2, -10.0, 0, 0);
    this.buildHighMastLight(-23.2, 10.0, 0, 0);
    this.buildHighMastLight(25.2, 10.0, 0, 0);

    this.addZoneLabel('Area 100: Raw Ore Prep', -13.5, 0.4, -8.4, this.scene, 'area100');
    this.addZoneLabel('Area 200: Pyro-Processing', -4.5, 0.4, -8.4, this.scene, 'area200');
    this.addZoneLabel('Area 300: Flue Gas', 4.5, 0.4, -8.4, this.scene, 'area300');
    this.addZoneLabel('Area 400: Mag Separation', 11.5, 0.4, -8.4, this.scene, 'area400');
    this.addZoneLabel('Area 500: Wet Grinding', -15.2, 0.4, 8.6, this.scene, 'area500');
    this.addZoneLabel('Area 600: Acid Leaching', -3.5, 0.4, 8.6, this.scene, 'area600');
    this.addZoneLabel('HCl Storage (Bunded)', 4.6, 0.4, 8.6, this.scene, 'area600');
    this.addZoneLabel('Area 700: Basification & Cooling', 11.8, 0.4, 8.6, this.scene, 'area700');
  }

  buildPipeRacks() {
    // Structural Steel H-Bent Pipe Rack with Baseplates, X-Bracing & Cable Trays along Z = -1.6
    const rackZ = -1.6;
    const rackHeight = 4.5;
    for (let rx = -19.0; rx <= 21.0; rx += 5.0) {
      for (const dz of [-0.65, 0.65]) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), this.mats.padBorder);
        base.position.set(rx, 0.04, rackZ + dz);
        this.scene.add(base);

        const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, rackHeight, 0.16), this.mats.csDark);
        col.position.set(rx, rackHeight / 2, rackZ + dz);
        col.castShadow = true;
        this.scene.add(col);
      }
      // Dual-tier horizontal beams (Process Tier at 4.5m + Utility/Cable Tier at 3.85m)
      for (const ty of [3.85, rackHeight]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.55), this.mats.csDark);
        beam.position.set(rx, ty, rackZ);
        beam.castShadow = true;
        this.scene.add(beam);
      }
      // Diagonal wind cross-bracing on alternating bays
      if (rx < 21.0 && Math.round((rx + 19.0) / 5.0) % 2 === 0) {
        for (const dz of [-0.65, 0.65]) {
          for (const dir of [-1, 1]) {
            const brace = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 0.06), this.mats.csDark);
            brace.position.set(rx + 2.5, rackHeight / 2, rackZ + dz);
            brace.rotation.z = dir * Math.atan2(rackHeight - 0.3, 5.0);
            this.scene.add(brace);
          }
        }
      }
    }
    for (const dz of [-0.65, 0.65]) {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(40.2, 0.14, 0.12), this.mats.csDark);
      stringer.position.set(1.0, rackHeight, rackZ + dz);
      this.scene.add(stringer);
    }
    // Galvanized Electrical & Instrument Cable Tray on Lower Rack Tier (y = 3.92)
    const tray = new THREE.Mesh(new THREE.BoxGeometry(40.0, 0.05, 0.45), this.mats.ss316);
    tray.position.set(1.0, 3.94, rackZ + 0.35);
    this.scene.add(tray);
  }

  registerShell(tag, mesh) {
    if (!this.shellEntries[tag]) this.shellEntries[tag] = [];
    this.shellEntries[tag].push({ mesh, solidMat: mesh.material, wireMat: this.mats.wireShell });
  }

  tagClickable(group, tag) {
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData = { type: 'equipment', tag };
        obj.castShadow = true;
        obj.receiveShadow = true;
        this.clickableMeshes.push(obj);
      }
    });
  }

  addBeaconAndLabel(group, tag, yOffset) {
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.6 })
    );
    beacon.position.set(0, yOffset, 0);
    group.add(beacon);
    this.statusBeacons[tag] = beacon;

    const div = document.createElement('div');
    div.className = 'tag-label-3d';
    div.textContent = tag;
    const label = new CSS2DObject(div);
    label.position.set(0, yOffset + 0.42, 0);
    group.add(label);
    const areaKey = UNIT_AREA_MAP[tag] || 'site';
    this.areaLabelEntries.push({ el: div, labelObj: label, areaKey });
  }

  // =========================================================================
  // SCALED EQUIPMENT BUILDERS
  // =========================================================================

  buildCrusher(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 1.8), this.mats.padBorder);
    plinth.position.y = 0.225;
    g.add(plinth);
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 1.0, 4), this.mats.csDark);
    hopper.rotation.y = Math.PI / 4;
    hopper.position.y = 2.1;
    g.add(hopper);
    this.registerShell(tag, hopper);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.3), this.mats.csAmber);
    body.position.y = 1.05;
    g.add(body);
    this.registerShell(tag, body);
    // Safety Orange flywheel guard (OSHA machine guarding)
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.18, 20), this.mats.safetyOrange);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(-0.5, 1.05, 0.72);
    g.add(guard);
    this.registerShell(tag, guard);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.8), this.mats.ss316);
    jaw.position.set(0.1, 1.1, 0);
    g.add(jaw);
    const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 20), this.mats.motor);
    flywheel.rotation.x = Math.PI / 2;
    flywheel.position.set(-0.5, 1.05, 0.72);
    g.add(flywheel);
    this.animatedParts[tag] = { type: 'crusher', jaw, flywheel };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 2.8);
    this.scene.add(g);
  }

  buildSilo(tag, x, y, z, colorMat, radius = 0.9, height = 2.4) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    for (const a of [0.4, 2.0, 3.6, 5.2]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), this.mats.csDark);
      leg.position.set(Math.cos(a) * radius * 0.85, 0.6, Math.sin(a) * radius * 0.85);
      g.add(leg);
    }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, 0.95, 24), colorMat);
    cone.rotation.x = Math.PI;
    cone.position.y = 0.95;
    g.add(cone);
    this.registerShell(tag, cone);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), colorMat);
    cyl.position.y = 1.42 + height / 2;
    g.add(cyl);
    this.registerShell(tag, cyl);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.03, 0.4, 24), this.mats.ss316);
    roof.position.y = 1.42 + height + 0.2;
    g.add(roof);
    this.registerShell(tag, roof);
    const solids = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, height * 0.7, 20),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 })
    );
    solids.position.y = 1.42 + (height * 0.7) / 2;
    g.add(solids);

    // Top roof safety guardrail + dust-collector vent canister + caged ladder
    const roofRail = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, 0.025, 6, 24), this.mats.safetyYellow);
    roofRail.rotation.x = Math.PI / 2;
    roofRail.position.y = 1.42 + height + 0.42;
    g.add(roofRail);
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 12), this.mats.ss316);
    vent.position.set(-radius * 0.35, 1.42 + height + 0.35, 0);
    g.add(vent);
    this.buildAccessLadder(g, 0, 0, 1.42 + height + 0.42, radius + 0.08, 0);

    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 1.42 + height + 0.75);
    this.scene.add(g);
  }

  buildRotaryKiln(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    for (const px of [-2.8, 2.8]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.25, 1.85), this.mats.concrete);
      pier.position.set(px, 0.625, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      g.add(pier);
      // Twin trunnion support rollers under each riding tyre
      for (const rz of [-0.62, 0.62]) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16), this.mats.ss316);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(px, 1.32, rz);
        g.add(roller);
      }
    }

    // Girth-gear pinion motor drive skid beside kiln center
    const driveMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.75, 14), this.mats.motor);
    driveMotor.rotation.z = Math.PI / 2;
    driveMotor.position.set(0.3, 1.35, 1.15);
    g.add(driveMotor);
    const driveGuard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.48), this.mats.safetyOrange);
    driveGuard.position.set(-0.2, 1.45, 1.05);
    g.add(driveGuard);

    const kilnAxis = new THREE.Group();
    kilnAxis.position.set(0, 2.0, 0);
    kilnAxis.rotation.z = -0.025;
    g.add(kilnAxis);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 8.2, 28), this.mats.kilnShell);
    drum.rotation.z = Math.PI / 2;
    kilnAxis.add(drum);
    this.registerShell(tag, drum);
    for (const tx of [-2.8, 2.8]) {
      const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 12, 28), this.mats.ss316);
      tyre.rotation.y = Math.PI / 2;
      tyre.position.x = tx;
      kilnAxis.add(tyre);
    }
    // Central girth gear + stiffening expansion rings
    const girth = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.08, 10, 32), this.mats.brass);
    girth.rotation.y = Math.PI / 2;
    kilnAxis.add(girth);
    for (const rx of [-1.4, 1.4]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.035, 8, 28), this.mats.csDark);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = rx;
      kilnAxis.add(ring);
    }

    const bedMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xea580c,
      emissiveIntensity: 0.75,
      roughness: 0.7,
    });
    const calcineBed = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 7.8, 16), bedMat);
    calcineBed.rotation.z = Math.PI / 2;
    calcineBed.position.y = -0.18;
    kilnAxis.add(calcineBed);
    const feedHood = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.1, 1.8), this.mats.csDark);
    feedHood.position.set(-4.4, 1.9, 0);
    g.add(feedHood);
    const firingHood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 1.8), this.mats.csDark);
    firingHood.position.set(4.4, 1.8, 0);
    g.add(firingHood);

    // Firing hood peephole & warm refractory PointLight
    const peep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xff5500, emissiveIntensity: 1.8 })
    );
    peep.rotation.x = Math.PI / 2;
    peep.position.set(4.4, 2.0, 0.9);
    g.add(peep);

    const glowLight = new THREE.PointLight(0xf97316, 1.4, 7.5, 1.5);
    glowLight.position.set(4.4, 2.0, 1.2);
    g.add(glowLight);
    this.kilnGlowLight = glowLight;

    this.animatedParts[tag] = { type: 'kiln', drum: kilnAxis, calcineBed, bedMat };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 3.3);
    this.scene.add(g);
  }

  buildCyclone(tag, x, y, z, scale = 1.0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 24), this.mats.ss316);
    barrel.position.y = 1.65;
    g.add(barrel);
    this.registerShell(tag, barrel);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 24), this.mats.ss316);
    cone.rotation.x = Math.PI;
    cone.position.y = 0.5;
    g.add(cone);
    this.registerShell(tag, cone);
    const vortexFinder = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.65, 16), this.mats.csDark);
    vortexFinder.position.y = 2.4;
    g.add(vortexFinder);
    const vortex = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 1.7, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x0284c7, wireframe: true, transparent: true, opacity: 0.6 })
    );
    vortex.rotation.x = Math.PI;
    vortex.position.y = 1.05;
    g.add(vortex);
    this.animatedParts[tag] = { type: 'vortex', vortex };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 2.9);
    this.scene.add(g);
  }

  buildBaghouse(tag, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.0, 1.5), this.mats.csDark);
    housing.position.y = 1.5;
    g.add(housing);
    this.registerShell(tag, housing);
    const hopper = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.9, 4), this.mats.csDark);
    hopper.rotation.y = Math.PI / 4;
    hopper.rotation.x = Math.PI;
    hopper.position.y = 0.2;
    g.add(hopper);
    this.registerShell(tag, hopper);
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    for (const bx of [-0.5, 0, 0.5]) {
      for (const bz of [-0.32, 0.32]) {
        const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.45, 10), bagMat);
        bag.position.set(bx, 1.4, bz);
        g.add(bag);
      }
    }
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 2.8);
    this.scene.add(g);
  }

  buildScrubber(tag, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 3.1, 24), this.mats.csTeal);
    col.position.y = 1.55;
    g.add(col);
    this.registerShell(tag, col);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 1.7, 16), this.mats.ss316);
    stack.position.y = 3.95;
    g.add(stack);
    const packing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.5, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, wireframe: true })
    );
    packing.position.y = 1.55;
    g.add(packing);
    // Inspection ring & access ladder up scrubber column
    const inspRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.035, 8, 24), this.mats.csDark);
    inspRing.rotation.x = Math.PI / 2;
    inspRing.position.y = 2.4;
    g.add(inspRing);
    this.buildAccessLadder(g, 0.68, 0, 3.1, 0, Math.PI / 2);

    const plume = this.createSteamCloud(48, 0.78, 2.8, 0.55);
    plume.position.set(0, 4.85, 0);
    g.add(plume);
    this.stackPlume = plume;
    this.steamPlumes.push({ points: plume, maxH: 2.8, speed: 0.95 });
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 5.0);
    this.scene.add(g);
  }

  buildMagSeparator(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.4), this.mats.csDark);
    frame.position.y = 0.65;
    g.add(frame);
    this.registerShell(tag, frame);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.15, 20), this.mats.ss316);
    drum.rotation.x = Math.PI / 2;
    drum.position.y = 1.05;
    g.add(drum);
    this.animatedParts[tag] = { type: 'drumY', drum };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 1.85);
    this.scene.add(g);
  }

  buildBallMill(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    for (const px of [-1.25, 1.25]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 1.5), this.mats.padBorder);
      pier.position.set(px, 0.425, 0);
      g.add(pier);
    }
    const millGroup = new THREE.Group();
    millGroup.position.y = 1.35;
    g.add(millGroup);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.2, 24), this.mats.csBlue);
    drum.rotation.z = Math.PI / 2;
    millGroup.add(drum);
    this.registerShell(tag, drum);
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.08, 10, 28), this.mats.brass);
    gear.rotation.y = Math.PI / 2;
    millGroup.add(gear);
    const charge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.9, 14),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.35 })
    );
    charge.rotation.z = Math.PI / 2;
    charge.position.y = -0.18;
    millGroup.add(charge);
    this.animatedParts[tag] = { type: 'mill', millGroup };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 2.4);
    this.scene.add(g);
  }

  buildPump(tag, x, z, isStandby = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.6), this.mats.padBorder);
    base.position.y = 0.1;
    g.add(base);
    const volute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.24, 20),
      isStandby ? this.mats.csDark : this.mats.ss316
    );
    volute.rotation.x = Math.PI / 2;
    volute.position.set(0.24, 0.45, 0);
    g.add(volute);
    this.registerShell(tag, volute);
    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.48, 16),
      isStandby ? this.mats.csDark : this.mats.motor
    );
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-0.2, 0.45, 0);
    g.add(motor);
    // Safety Orange coupling guard
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.16), this.mats.safetyOrange);
    guard.position.set(0.05, 0.45, 0);
    g.add(guard);
    this.registerShell(tag, guard);
    const coupling = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.09), this.mats.brass);
    coupling.position.set(0.05, 0.45, 0);
    g.add(coupling);
    this.animatedParts[tag] = { type: 'pump', coupling, isStandby };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 1.0);
    this.scene.add(g);
  }

  buildCstrReactor(tag, x, z, shellMat, liquidColor, radius = 0.85, height = 2.1, hasJacket = true, isCorrosive = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    for (const a of [0.5, 2.07, 3.64, 5.21]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 8), this.mats.csDark);
      leg.position.set(Math.cos(a) * radius * 0.85, 0.375, Math.sin(a) * radius * 0.85);
      g.add(leg);
    }
    const baseY = 0.75;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 28), shellMat);
    shell.position.y = baseY + height / 2;
    g.add(shell);
    this.registerShell(tag, shell);
    const topHead = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      shellMat
    );
    topHead.scale.y = 0.42;
    topHead.position.y = baseY + height;
    g.add(topHead);
    this.registerShell(tag, topHead);
    const botHead = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      shellMat
    );
    botHead.scale.y = 0.42;
    botHead.position.y = baseY;
    g.add(botHead);
    this.registerShell(tag, botHead);

    // ASME Corrosive Hazard Yellow Band for HCl tank
    if (isCorrosive) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 1.015, radius * 1.015, 0.35, 28, 1, true),
        this.mats.safetyYellow
      );
      band.position.y = baseY + height * 0.65;
      g.add(band);
      this.registerShell(tag, band);
    }

    let jacketMat = null;
    if (hasJacket) {
      jacketMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.55, roughness: 0.38 });
      for (const jy of [0.4, 0.85, 1.3]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.04, 0.04, 10, 28), jacketMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = baseY + jy;
        g.add(ring);
        this.registerShell(tag, ring);
      }
    }
    const gearbox = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.3, 16), this.mats.csDark);
    gearbox.position.y = baseY + height + 0.48;
    g.add(gearbox);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 16), this.mats.motor);
    motor.position.y = baseY + height + 0.85;
    g.add(motor);

    // Bolted side manway hatch + external magnetic level-gauge sight column
    const manwayNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16), this.mats.ss316);
    manwayNeck.rotation.x = Math.PI / 2;
    manwayNeck.position.set(0, baseY + height * 0.28, radius + 0.06);
    g.add(manwayNeck);
    const manwayCover = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 16), this.mats.csDark);
    manwayCover.rotation.x = Math.PI / 2;
    manwayCover.position.set(0, baseY + height * 0.28, radius + 0.14);
    g.add(manwayCover);

    const bridle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, height * 0.72, 10), this.mats.ss316);
    bridle.position.set(-radius - 0.12, baseY + height * 0.5, 0);
    g.add(bridle);
    const gaugeRed = new THREE.Mesh(new THREE.BoxGeometry(0.05, height * 0.42, 0.05), this.mats.safetyRed);
    gaugeRed.position.set(-radius - 0.14, baseY + height * 0.38, 0);
    g.add(gaugeRed);

    if (height >= 2.4) {
      this.buildAccessLadder(g, radius + 0.08, 0, baseY + height + 0.35, 0, Math.PI / 2);
    }
    const liqGeo = new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, height * 0.78, 24);
    liqGeo.translate(0, (height * 0.78) / 2, 0);
    const liquid = new THREE.Mesh(
      liqGeo,
      new THREE.MeshStandardMaterial({ color: liquidColor, transparent: true, opacity: 0.68, roughness: 0.25 })
    );
    liquid.position.y = baseY + 0.05;
    g.add(liquid);
    const agitator = new THREE.Group();
    agitator.position.y = baseY;
    g.add(agitator);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, height + 0.35, 12), this.mats.ss316);
    shaft.position.y = height / 2 + 0.15;
    agitator.add(shaft);
    for (const iy of [height * 0.28, height * 0.62]) {
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.6, 0.15, 0.035), this.mats.ss316);
        blade.position.set(Math.cos((b * Math.PI) / 2) * radius * 0.33, iy, Math.sin((b * Math.PI) / 2) * radius * 0.33);
        blade.rotation.y = (b * Math.PI) / 2;
        blade.rotation.x = 0.45;
        agitator.add(blade);
      }
    }
    this.animatedParts[tag] = { type: 'cstr', agitator, liquid, jacketMat };
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, baseY + height + 1.3);
    this.scene.add(g);
  }

  buildFilterPress(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 1.2), this.mats.csDark);
    frame.position.y = 0.5;
    g.add(frame);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.35, 1.35), this.mats.csBlue);
    head.position.set(-1.1, 1.15, 0);
    g.add(head);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.2), this.mats.csDark);
    pack.position.set(0, 1.15, 0);
    g.add(pack);
    this.registerShell(tag, pack);
    for (let i = -3; i <= 3; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.12, 1.12), this.mats.ss316);
      plate.position.set(i * 0.2, 1.15, 0);
      g.add(plate);
    }
    const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 14), this.mats.brass);
    ram.rotation.z = Math.PI / 2;
    ram.position.set(1.1, 1.15, 0);
    g.add(ram);
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 2.05);
    this.scene.add(g);
  }

  buildHeatExchanger(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    for (const px of [-0.8, 0.8]) {
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.9), this.mats.padBorder);
      saddle.position.set(px, 0.35, 0);
      g.add(saddle);
    }
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.2, 24), this.mats.ss316);
    shell.rotation.z = Math.PI / 2;
    shell.position.y = 1.05;
    g.add(shell);
    this.registerShell(tag, shell);
    for (const ty of [-0.16, 0, 0.16]) {
      for (const tz of [-0.16, 0, 0.16]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.05, 8), this.mats.brass);
        tube.rotation.z = Math.PI / 2;
        tube.position.set(0, 1.05 + ty, tz);
        g.add(tube);
      }
    }
    this.tagClickable(g, tag);
    this.addBeaconAndLabel(g, tag, 1.85);
    this.scene.add(g);
  }

  buildAllEquipment() {
    // NORTH ROW (Z = -5.2)
    this.buildCrusher('CR-101', -15.0, -5.2);
    this.buildSilo('BN-101', -11.5, 0.12, -5.2, this.mats.csDark, 0.9, 2.4);
    this.buildRotaryKiln('RK-201', -4.5, -5.2);
    this.buildCyclone('CY-301', 2.0, 2.28, -5.2, 0.9);
    this.buildBaghouse('BH-301', 4.5, 2.28, -5.2);
    this.buildScrubber('SC-301', 6.8, 2.28, -5.2);
    this.buildMagSeparator('MS-401', 11.5, -5.2);

    // SOUTH ROW (Z = +5.2, with HSSE spacing & maintenance bays)
    this.buildSilo('BN-501', -19.2, 0.12, 3.6, this.mats.csDark, 0.65, 1.6);
    this.buildCstrReactor('TK-501', -16.5, 5.2, this.mats.ss316, 0xb45309, 0.85, 1.9, false);
    this.buildPump('P-501', -14.1, 6.2, false);
    this.buildPump('P-502', -14.1, 7.3, true);
    this.buildCyclone('HC-501', -11.4, 1.8, 5.2, 0.72);
    this.buildBallMill('ML-501', -12.6, 3.2);

    // Area 600 (3.2m center-to-center + FP-601 2.2m plate pull bay)
    this.buildCstrReactor('R-601', -6.5, 4.8, this.mats.ss316, 0xd97706, 0.9, 2.1, true);
    this.buildCstrReactor('R-602', -3.3, 4.8, this.mats.ss316, 0xd97706, 0.9, 2.1, true);
    this.buildFilterPress('FP-601', 0.2, 4.8);
    this.buildSilo('BN-601', 0.2, 0.12, 7.0, this.mats.csDark, 0.62, 1.4);

    // Bunded 32% HCl Storage (ASME Yellow Corrosive Band)
    this.buildCstrReactor('TK-601', 4.6, 5.2, this.mats.csWhite, 0xeab308, 0.95, 2.5, false, true);

    // Area 700 (3.0m reactor spacing + 2.5m E-701 tube-bundle pull space)
    this.buildSilo('H-701', 8.8, 0.12, 3.0, this.mats.csDark, 0.62, 1.5);
    this.buildCstrReactor('R-701', 8.8, 5.2, this.mats.ss316, 0x059669, 0.9, 2.1, true);
    this.buildCstrReactor('R-702', 11.8, 5.2, this.mats.ss316, 0x059669, 0.9, 2.1, true);
    this.buildHeatExchanger('E-701', 14.5, 5.2);

    // Bunded Finished PAC Storage (TK-702)
    this.buildCstrReactor('TK-702', 18.8, 5.2, this.mats.csTeal, 0x059669, 1.3, 3.0, false);
  }

  // =========================================================================
  // ORTHOGONAL PIPING + BELT CONVEYORS (ASME A13.1 COLOR CODED)
  // =========================================================================

  buildOrthogonalCurve(waypoints, bendRadius = 0.25) {
    const pts = waypoints.map((p) => new THREE.Vector3(...p));
    const path = new THREE.CurvePath();
    if (pts.length < 2) return path;

    let currentStart = pts[0].clone();
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const corner = pts[i];
      const next = pts[i + 1];

      const dirIn = new THREE.Vector3().subVectors(corner, prev);
      const dirOut = new THREE.Vector3().subVectors(next, corner);
      const lenIn = dirIn.length();
      const lenOut = dirOut.length();
      if (lenIn < 0.01 || lenOut < 0.01) continue;

      dirIn.normalize();
      dirOut.normalize();

      const r = Math.min(bendRadius, lenIn * 0.42, lenOut * 0.42);
      const pBefore = corner.clone().addScaledVector(dirIn, -r);
      const pAfter = corner.clone().addScaledVector(dirOut, r);

      if (currentStart.distanceTo(pBefore) > 0.005) {
        path.add(new THREE.LineCurve3(currentStart, pBefore));
      }
      path.add(new THREE.QuadraticBezierCurve3(pBefore, corner.clone(), pAfter));
      currentStart = pAfter;
    }

    const last = pts[pts.length - 1];
    if (currentStart.distanceTo(last) > 0.005) {
      path.add(new THREE.LineCurve3(currentStart, last));
    }
    return path;
  }

  addFlangePair(point, tangent, radius) {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.75, radius * 1.75, 0.07, 14),
      this.mats.csDark
    );
    flange.position.copy(point);
    flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent.clone().normalize());
    this.scene.add(flange);
  }

  createFlowShaderMaterial(hexColor) {
    const uniforms = {
      uTime: { value: 0 },
      uSpeed: { value: 1.0 },
      uColor: { value: new THREE.Color(hexColor) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSpeed;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float flow = fract(vUv.x * 12.0 - uTime * uSpeed);
          float chevron = smoothstep(0.0, 0.15, flow) * (1.0 - smoothstep(0.35, 0.5, flow));
          float alpha = 0.22 + 0.75 * chevron;
          gl_FragColor = vec4(uColor * (0.85 + 0.5 * chevron), alpha);
        }
      `,
    });
    return { mat, uniforms };
  }

  addOrthogonalPipe(streamId, waypoints, radius, serviceColor, { bendRadius = 0.24, hasSightGlass = false } = {}) {
    const curve = this.buildOrthogonalCurve(waypoints, bendRadius);
    const segments = Math.max(36, waypoints.length * 14);

    const areaKey = getStreamArea(streamId);
    const outerGeo = new THREE.TubeGeometry(curve, segments, radius, 12, false);
    const solidMat = new THREE.MeshStandardMaterial({
      color: serviceColor,
      metalness: 0.55,
      roughness: 0.35,
    });
    const outerMesh = new THREE.Mesh(outerGeo, solidMat);
    outerMesh.castShadow = true;
    outerMesh.userData = { type: 'stream', streamId };
    this.scene.add(outerMesh);
    this.clickableMeshes.push(outerMesh);
    this.pipeShellEntries.push({ mesh: outerMesh, solidMat, wireMat: this.mats.wirePipe, areaKey });
    this.areaMeshEntries.push({ mesh: outerMesh, areaKey, solidMat, isPipe: true });

    const startPt = new THREE.Vector3(...waypoints[0]);
    const startTan = new THREE.Vector3(...waypoints[1]).sub(startPt).normalize();
    this.addFlangePair(startPt, startTan, radius);

    const endPt = new THREE.Vector3(...waypoints[waypoints.length - 1]);
    const prevPt = new THREE.Vector3(...waypoints[waypoints.length - 2]);
    const endTan = endPt.clone().sub(prevPt).normalize();
    this.addFlangePair(endPt, endTan, radius);

    const innerGeo = new THREE.TubeGeometry(curve, segments, radius * 0.62, 8, false);
    const { mat: flowMat, uniforms } = this.createFlowShaderMaterial(serviceColor);
    const innerMesh = new THREE.Mesh(innerGeo, flowMat);
    innerMesh.visible = false;
    this.scene.add(innerMesh);
    this.flowShaders.push({ uniforms, streamId, mesh: innerMesh });

    if (hasSightGlass) {
      const midPt = curve.getPointAt(0.5);
      const tangent = curve.getTangentAt(0.5);
      const sgGroup = new THREE.Group();
      sgGroup.position.copy(midPt);
      sgGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.65, radius * 1.65, 0.42, 16), this.mats.sightGlass);
      sgGroup.add(glass);
      const wheel = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 2.2, 0.05, 0.05),
        new THREE.MeshStandardMaterial({ color: serviceColor, emissive: serviceColor, emissiveIntensity: 0.35 })
      );
      sgGroup.add(wheel);
      this.sightWheels.push({ mesh: wheel, streamId });
      this.scene.add(sgGroup);
    }

    return curve;
  }

  buildBeltConveyor(streamId, startArr, endArr, width = 0.42) {
    const start = new THREE.Vector3(...startArr);
    const end = new THREE.Vector3(...endArr);
    const dir = new THREE.Vector3().subVectors(end, start);
    const length = dir.length();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    const g = new THREE.Group();
    g.position.copy(mid);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());

    const frame = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, width + 0.1), this.mats.csDark);
    frame.position.y = -0.05;
    frame.castShadow = true;
    g.add(frame);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, width), this.mats.rubberBelt);
    belt.position.y = 0.04;
    belt.userData = { type: 'stream', streamId };
    this.clickableMeshes.push(belt);
    g.add(belt);

    for (const sz of [-width / 2, width / 2]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.03), this.mats.safetyYellow);
      skirt.position.set(0, 0.1, sz);
      g.add(skirt);
    }

    for (const px of [-length / 2, length / 2]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, width + 0.14, 14), this.mats.ss316);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(px, 0.02, 0);
      g.add(drum);
    }
    this.scene.add(g);
    this.registerAreaGroup(getStreamArea(streamId), g);

    const curve = new THREE.LineCurve3(start, end);
    const count = Math.max(6, Math.round(length * 3));
    const inst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.09, 0),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }),
      count
    );
    const offsets = Array.from({ length: count }, (_, i) => i / count);
    this.scene.add(inst);
    this.conveyorChunks.push({ instanced: inst, curve, count, offsets, streamId });
  }

  buildAllConveyorsAndPiping() {
    // Dry Solids Belt Conveyors
    this.buildBeltConveyor('101', [-18.0, 0.8, -5.2], [-15.0, 2.55, -5.2]);
    this.buildBeltConveyor('102', [-14.2, 0.9, -5.2], [-11.5, 3.85, -5.2]);
    this.buildBeltConveyor('501C', [-19.2, 0.8, 3.6], [-17.0, 2.75, 5.2], 0.36);

    // Area 100 -> 200 & LPG Burner Feed (ASME Yellow Flammable Gas)
    this.addOrthogonalPipe('104', [[-11.5, 0.85, -5.2], [-11.5, 0.85, -3.6], [-9.3, 0.85, -3.6], [-8.9, 2.0, -5.2]], 0.10, SERVICE_COLORS.bauxite);
    this.addOrthogonalPipe('201', [[-4.5, 0.4, -14.0], [-4.5, 4.4, -14.0], [-4.5, 4.4, -5.2], [-0.1, 4.4, -5.2], [-0.1, 2.2, -5.2]], 0.08, SERVICE_COLORS.acid);

    // Area 200 -> 300 Flue Gas & Scrubber Effluent (S-3014) to ETP
    this.addOrthogonalPipe('203', [[-8.9, 2.8, -5.2], [-8.9, 4.5, -5.2], [-8.9, 4.5, -7.2], [1.4, 4.5, -7.2], [1.4, 4.2, -5.2]], 0.15, SERVICE_COLORS.gas, { bendRadius: 0.45 });
    this.addOrthogonalPipe('303', [[2.0, 4.8, -5.2], [3.3, 4.8, -5.2], [3.3, 4.0, -5.2], [3.6, 4.0, -5.2]], 0.14, SERVICE_COLORS.gas, { bendRadius: 0.3 });
    this.addOrthogonalPipe('305', [[5.4, 4.0, -5.2], [6.1, 4.0, -5.2], [6.1, 3.2, -5.2], [6.2, 3.2, -5.2]], 0.14, SERVICE_COLORS.gas, { bendRadius: 0.25 });
    this.addOrthogonalPipe('3014', [[6.8, 2.3, -5.2], [6.8, 4.7, -5.2], [6.8, 4.7, -1.2], [20.5, 4.7, -1.2], [20.5, 1.8, 14.2]], 0.075, SERVICE_COLORS.effluent, { bendRadius: 0.3 });

    // Area 200 -> Area 400 -> Pipe Rack Header -> Area 500
    this.addOrthogonalPipe('205', [[-0.1, 1.3, -5.2], [1.2, 1.3, -5.2], [1.2, 1.3, -2.9], [10.6, 1.3, -2.9], [10.6, 1.3, -5.2]], 0.10, SERVICE_COLORS.calcine);
    this.addOrthogonalPipe('403', [[11.5, 0.85, -5.2], [11.5, 4.65, -5.2], [11.5, 4.65, -1.6], [-19.2, 4.65, -1.6], [-19.2, 3.2, 3.6]], 0.10, SERVICE_COLORS.calcine, { bendRadius: 0.35 });

    // Area 500 Reverse Closed-Circuit Slurry Loop (Green Water + 5D Sweeps on SLR)
    this.addOrthogonalPipe('502', [[-16.5, 3.8, 7.6], [-16.5, 3.8, 5.2], [-16.5, 2.8, 5.2]], 0.065, SERVICE_COLORS.water);
    this.addOrthogonalPipe('503', [[-16.5, 0.8, 5.2], [-16.5, 0.55, 6.2], [-14.4, 0.55, 6.2]], 0.08, SERVICE_COLORS.bauxite, { bendRadius: 0.45, hasSightGlass: true });
    this.addOrthogonalPipe('504', [[-13.8, 0.8, 6.2], [-12.2, 0.8, 6.2], [-12.2, 3.0, 6.2], [-12.2, 3.0, 5.2], [-11.8, 3.0, 5.2]], 0.08, SERVICE_COLORS.bauxite, { bendRadius: 0.45, hasSightGlass: true });
    this.addOrthogonalPipe('507', [[-11.4, 1.8, 5.2], [-11.4, 1.4, 3.2], [-11.5, 1.4, 3.2]], 0.075, SERVICE_COLORS.bauxite, { bendRadius: 0.4 });
    this.addOrthogonalPipe('505', [[-13.7, 1.4, 3.2], [-16.5, 1.4, 3.2], [-16.5, 2.0, 4.4]], 0.075, SERVICE_COLORS.bauxite, { bendRadius: 0.4 });
    this.addOrthogonalPipe('506', [[-11.4, 3.6, 5.2], [-11.4, 4.55, 5.2], [-11.4, 4.55, -1.3], [-7.0, 4.55, -1.3], [-7.0, 3.0, 4.8]], 0.09, SERVICE_COLORS.bauxite, { bendRadius: 0.45, hasSightGlass: true });

    // Area 600 (ASME Yellow Corrosive 32% HCl from Bunded TK-601 -> R-601)
    this.addOrthogonalPipe('601', [[4.6, 3.4, 5.2], [4.6, 4.55, 5.2], [4.6, 4.55, -1.9], [-6.0, 4.55, -1.9], [-6.0, 3.0, 4.8]], 0.08, SERVICE_COLORS.acid, { bendRadius: 0.3, hasSightGlass: true });
    this.addOrthogonalPipe('602', [[-6.5, 0.8, 4.8], [-6.5, 0.8, 3.3], [-3.8, 0.8, 3.3], [-3.8, 3.0, 4.8]], 0.10, SERVICE_COLORS.bauxite);
    this.addOrthogonalPipe('605', [[-3.3, 0.8, 4.8], [-1.4, 0.8, 4.8], [-1.4, 1.2, 4.8], [-1.0, 1.2, 4.8]], 0.10, SERVICE_COLORS.bauxite);
    this.addOrthogonalPipe('607', [[0.2, 0.7, 5.4], [0.2, 0.7, 7.0], [0.2, 2.5, 7.0]], 0.07, SERVICE_COLORS.calcine);
    this.addOrthogonalPipe('606', [[1.4, 1.4, 4.8], [1.4, 4.4, 4.8], [1.4, 4.4, -1.4], [8.2, 4.4, -1.4], [8.2, 3.0, 5.2]], 0.09, SERVICE_COLORS.pac, { bendRadius: 0.3, hasSightGlass: true });

    // Area 700 -> Bunded PAC Storage -> Truck Dispatch
    this.addOrthogonalPipe('702', [[8.8, 0.8, 3.4], [8.8, 3.0, 3.4], [8.8, 3.0, 4.5]], 0.07, SERVICE_COLORS.calcine);
    this.addOrthogonalPipe('705', [[8.8, 0.8, 5.2], [8.8, 0.8, 3.7], [11.2, 0.8, 3.7], [11.2, 3.0, 5.2]], 0.10, SERVICE_COLORS.pac);
    this.addOrthogonalPipe('708', [[11.8, 0.8, 5.2], [13.2, 0.8, 5.2], [13.2, 1.2, 5.2], [13.5, 1.2, 5.2]], 0.10, SERVICE_COLORS.pac);
    this.addOrthogonalPipe('709', [[15.6, 1.2, 5.2], [17.0, 1.2, 5.2], [17.0, 3.7, 5.2], [17.5, 3.7, 5.2]], 0.10, SERVICE_COLORS.pac);
    this.addOrthogonalPipe('710', [[20.1, 1.4, 5.2], [21.5, 1.4, 5.2], [21.5, 1.7, 5.2], [23.2, 1.7, 5.2]], 0.11, SERVICE_COLORS.pac, { hasSightGlass: true });
  }

  // =========================================================================
  // 3D VALVES & FIELD INSTRUMENTATION
  // =========================================================================

  addControlValve(x, y, z, tag) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 12), this.mats.csDark);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), this.mats.ss316);
    stem.position.y = 0.18;
    g.add(stem);
    const actuator = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), this.mats.safetyGreen);
    actuator.position.y = 0.34;
    g.add(actuator);
    const div = document.createElement('div');
    div.className = 'tag-label-3d';
    div.style.borderColor = '#16a34a';
    div.textContent = tag;
    const lbl = new CSS2DObject(div);
    lbl.position.set(0, 0.62, 0);
    g.add(lbl);
    this.scene.add(g);
    const areaKey = tag.includes('501') ? 'area500' : tag.includes('601') ? 'area600' : tag.includes('201') ? 'area200' : 'area700';
    this.registerAreaGroup(areaKey, g);
    this.areaLabelEntries.push({ el: div, labelObj: lbl, areaKey });
  }

  addGateValve(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.18), this.mats.csDark));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), this.mats.ss316);
    stem.position.y = 0.16;
    g.add(stem);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 16), this.mats.safetyRed);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 0.28;
    g.add(wheel);
    this.scene.add(g);
  }

  addFieldInstrument(x, y, z, tag) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8), this.mats.ss316);
    stem.position.y = 0.16;
    g.add(stem);
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 16), this.mats.csDark);
    housing.rotation.x = Math.PI / 2;
    housing.position.y = 0.34;
    g.add(housing);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), this.mats.gaugeFace);
    dial.rotation.x = Math.PI / 2;
    dial.position.y = 0.34;
    g.add(dial);
    const div = document.createElement('div');
    div.className = 'tag-label-3d';
    div.style.borderColor = '#d97706';
    div.textContent = tag;
    const lbl = new CSS2DObject(div);
    lbl.position.set(0, 0.62, 0);
    g.add(lbl);
    this.scene.add(g);
    const areaKey = tag.includes('201') ? 'area200' : tag.includes('501') ? 'area500' : tag.includes('605') ? 'area600' : 'area700';
    this.registerAreaGroup(areaKey, g);
    this.areaLabelEntries.push({ el: div, labelObj: lbl, areaKey });
  }

  buildValvesAndInstrumentation() {
    this.addControlValve(-16.5, 3.8, 6.4, '500-CV-501');
    this.addControlValve(-0.5, 4.55, -1.9, 'FCV-601');
    this.addControlValve(-2.0, 4.4, -5.2, 'FV-201 (LPG)');
    this.addControlValve(21.5, 1.7, 5.2, 'LCV-701');
    this.addGateValve(-15.2, 0.55, 6.2);
    this.addGateValve(-12.9, 0.8, 6.2);

    this.addFieldInstrument(-4.5, 2.9, -5.2, 'TIC-201');
    this.addFieldInstrument(-9.0, 4.55, -1.3, 'DIC-501');
    this.addFieldInstrument(-16.5, 2.75, 5.2, 'LIC-501');
    this.addFieldInstrument(-6.5, 3.0, 4.8, 'TIC-605');
    this.addFieldInstrument(8.8, 3.0, 5.2, 'pHIC-701');
  }

  // =========================================================================
  // HSSE SAFETY, SECURITY & ENVIRONMENTAL INFRASTRUCTURE
  // =========================================================================

  buildBundWall(cx, cz, w, d, h = 0.52) {
    const t = 0.18;
    const walls = [
      [cx, cz - d / 2, w + t, t],
      [cx, cz + d / 2, w + t, t],
      [cx - w / 2, cz, t, d],
      [cx + w / 2, cz, t, d],
    ];
    for (const [wx, wz, ww, wd] of walls) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), this.mats.bundConcrete);
      wall.position.set(wx, 0.12 + h / 2, wz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.hsseGroup.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.05, wd), this.mats.safetyYellow);
      cap.position.set(wx, 0.12 + h + 0.025, wz);
      this.hsseGroup.add(cap);
    }
  }

  buildSafetyShower(tag, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.35, 10), this.mats.safetyGreen);
    pole.position.y = 1.175;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), this.mats.safetyGreen);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.25, 2.25, 0);
    g.add(arm);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 14), this.mats.ss316);
    head.position.set(0.48, 2.15, 0);
    g.add(head);

    const eyewash = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.12, 12), this.mats.safetyGreen);
    eyewash.position.set(0.22, 1.0, 0);
    g.add(eyewash);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.8 })
    );
    beacon.position.y = 2.45;
    g.add(beacon);

    this.addZoneLabel(tag, 0, 2.75, 0, g);
    this.hsseGroup.add(g);
  }

  buildFireHydrant(tag, x, z, isMonitor = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.05, z);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, isMonitor ? 1.35 : 0.85, 12), this.mats.safetyRed);
    barrel.position.y = isMonitor ? 0.675 : 0.425;
    g.add(barrel);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), this.mats.safetyRed);
    cap.position.y = isMonitor ? 1.35 : 0.85;
    g.add(cap);

    if (isMonitor) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.55, 10), this.mats.brass);
      nozzle.rotation.z = Math.PI / 3;
      nozzle.position.set(0.15, 1.48, 0);
      g.add(nozzle);
    }

    this.addZoneLabel(tag, 0, isMonitor ? 1.9 : 1.25, 0, g);
    this.hsseGroup.add(g);
  }

  buildBollard(x, z) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10), this.mats.safetyYellow);
    b.position.set(x, 0.45, z);
    b.castShadow = true;
    this.hsseGroup.add(b);
  }

  buildHsseInfrastructure() {
    // 1. 110% Secondary Containment Bund Walls
    this.buildBundWall(4.6, 5.2, 3.6, 4.2, 0.55);   // TK-601 32% HCl Bund
    this.buildBundWall(-4.9, 4.8, 6.2, 4.0, 0.36);  // R-601/R-602 Acid Digestion Bund
    this.buildBundWall(18.8, 5.2, 4.0, 4.2, 0.50);  // TK-702 Finished PAC Bund

    // 2. NFPA 24 Pressurized Firewater Ring Main (Safety Red ONLY)
    const fwPts = [
      [-23.0, 0.25, -8.8],
      [25.0, 0.25, -8.8],
      [25.0, 0.25, 8.8],
      [-23.0, 0.25, 8.8],
      [-23.0, 0.25, -8.8],
    ];
    const fwCurve = this.buildOrthogonalCurve(fwPts, 0.5);
    const fwMesh = new THREE.Mesh(
      new THREE.TubeGeometry(fwCurve, 120, 0.085, 10, false),
      this.mats.safetyRed
    );
    fwMesh.castShadow = true;
    this.hsseGroup.add(fwMesh);

    this.buildFireHydrant('FH-101', -18.0, -8.8, false);
    this.buildFireHydrant('FM-201 (Monitor)', -4.5, -8.8, true);
    this.buildFireHydrant('FH-501', -18.0, 8.8, false);
    this.buildFireHydrant('FM-601 (Monitor)', 4.6, 8.8, true);
    this.buildFireHydrant('FH-701', 21.5, 8.8, false);

    // 3. ANSI/ISEA Z358.1 Emergency Safety Showers & Eyewash Stations
    this.buildSafetyShower('SS-301 (Shower)', 7.6, -3.2);
    this.buildSafetyShower('SS-501 (Shower)', -18.2, 7.6);
    this.buildSafetyShower('SS-601 (HCl Shower)', 2.4, 7.6);
    this.buildSafetyShower('SS-701 (Shower)', 7.2, 7.6);

    // 4. OSHA 1910.23 Platform Handrails & Toe-Boards on Area 300 Elevated Platform (y=2.2m)
    const platY = 2.28;
    const rails = [
      [4.5, -5.2 - 2.15, 6.7, 0.05],
      [4.5, -5.2 + 2.15, 6.7, 0.05],
      [4.5 - 3.35, -5.2, 0.05, 4.3],
      [4.5 + 3.35, -5.2, 0.05, 4.3],
    ];
    for (const [rx, rz, rw, rd] of rails) {
      for (const ry of [0.55, 1.05]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.05, rd), this.mats.safetyYellow);
        rail.position.set(rx, platY + ry, rz);
        this.hsseGroup.add(rail);
      }
      const toe = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.14, rd), this.mats.safetyYellow);
      toe.position.set(rx, platY + 0.07, rz);
      this.hsseGroup.add(toe);
    }

    // 5. Safety Yellow Crash Bollards along road-facing process pads
    for (let bx = -19.5; bx <= 19.5; bx += 4.5) {
      this.buildBollard(bx, 1.9);
      this.buildBollard(bx, -1.9);
    }
    this.buildBollard(2.6, 8.3);
    this.buildBollard(6.6, 8.3);
    this.buildBollard(16.8, 8.3);
    this.buildBollard(20.8, 8.3);

    // 6. Green Pedestrian Walkways & Zebra Crossings
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(44, 0.03, 0.9), this.mats.safetyGreen);
    walkway.position.set(1.0, 0.03, 1.35);
    this.hsseGroup.add(walkway);

    for (const zx of [-12.0, 0.0, 14.0]) {
      for (let i = -2; i <= 2; i++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 1.8), this.mats.whiteStripe);
        stripe.position.set(zx + i * 0.55, 0.035, 0);
        this.hsseGroup.add(stripe);
      }
    }

    // 7. Perimeter Security Fence, Gate Boom Barriers & Emergency Muster Point w/ Windsock
    const fenceSegments = [
      [1.0, -21.0, 74, 0.1],
      [1.0, 21.0, 74, 0.1],
      [-36.0, -10.5, 0.1, 17.5],
      [-36.0, 10.5, 0.1, 17.5],
      [38.0, -10.5, 0.1, 17.5],
      [38.0, 10.5, 0.1, 17.5],
    ];
    for (const [fx, fz, fw, fd] of fenceSegments) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(fw, 2.4, fd), this.mats.fenceMesh);
      f.position.set(fx, 1.2, fz);
      this.hsseGroup.add(f);
    }

    // Boom Barriers at Main Gate (-33.5) and Clearance Gate (+33.5)
    for (const gx of [-33.5, 33.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 0.25), this.mats.safetyYellow);
      post.position.set(gx, 0.5, -1.6);
      this.hsseGroup.add(post);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.0, 8), this.mats.safetyRed);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(gx, 0.9, 0);
      this.hsseGroup.add(arm);
    }

    // Emergency Assembly Muster Point (SW Perimeter) + Animated Windsock
    const musterPad = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.1, 4.5), this.mats.safetyGreen);
    musterPad.position.set(-29.5, 0.05, 15.5);
    this.hsseGroup.add(musterPad);
    this.addZoneLabel('EMERGENCY ASSEMBLY POINT', -29.5, 1.4, 15.5, this.hsseGroup);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5.2, 10), this.mats.ss316);
    pole.position.set(-26.5, 2.6, 15.5);
    this.hsseGroup.add(pole);

    const sockPivot = new THREE.Group();
    sockPivot.position.set(-26.5, 5.1, 15.5);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2, 12, 1, true), this.mats.safetyOrange);
    sock.rotation.z = -Math.PI / 2;
    sock.position.x = 0.65;
    sockPivot.add(sock);
    this.windsock = sockPivot;
    this.hsseGroup.add(sockPivot);
  }

  // =========================================================================
  // BLENDER-STYLE WIREMESH SHELL TOGGLES & AREA ISOLATION (GHOST MODE)
  // =========================================================================

  applyAreaFocus(areaKey = this.focusedArea) {
    this.focusedArea = areaKey;
    const isolating = Boolean(this.isolateMode && areaKey && areaKey !== 'overview');

    for (const entry of this.areaMeshEntries) {
      if (isolating && entry.areaKey !== areaKey) {
        entry.mesh.material = this.mats.ghost;
      } else if (entry.tag && (this.globalWiremesh || this.unitWireState[entry.tag])) {
        entry.mesh.material = this.mats.wireShell;
      } else if (entry.isPipe && this.globalWiremesh) {
        entry.mesh.material = this.mats.wirePipe;
      } else {
        entry.mesh.material = entry.solidMat;
      }
    }

    for (const f of this.flowShaders) {
      const sArea = getStreamArea(f.streamId);
      f.mesh.visible = this.globalWiremesh && (!isolating || sArea === areaKey);
    }

    if (this.labelRenderer?.domElement) {
      this.labelRenderer.domElement.style.display = this.labelsVisible ? 'block' : 'none';
    }

    for (const lbl of this.areaLabelEntries) {
      const shouldShow = this.labelsVisible && (!isolating || lbl.areaKey === areaKey);
      if (lbl.labelObj) {
        lbl.labelObj.visible = shouldShow;
      }
      lbl.el.style.display = shouldShow ? 'block' : 'none';
    }

    if (this.hsseGroup) {
      this.hsseGroup.visible = this.hsseVisible && !isolating;
    }
  }

  applyShellMaterial(tag) {
    this.applyAreaFocus(this.focusedArea);
  }

  setGlobalWiremesh(enabled) {
    this.globalWiremesh = enabled;
    this.applyAreaFocus(this.focusedArea);
    return this.globalWiremesh;
  }

  toggleUnitWiremesh(tag) {
    this.unitWireState[tag] = !this.unitWireState[tag];
    this.applyAreaFocus(this.focusedArea);
    return Boolean(this.globalWiremesh || this.unitWireState[tag]);
  }

  setIsolateMode(enabled) {
    this.isolateMode = enabled;
    this.applyAreaFocus(this.focusedArea);
    return this.isolateMode;
  }

  setLabelsVisible(visible) {
    this.labelsVisible = visible;
    this.applyAreaFocus(this.focusedArea);
  }

  setHsseVisible(visible) {
    this.hsseVisible = visible;
    this.applyAreaFocus(this.focusedArea);
  }

  setCameraPreset(name) {
    const preset = CAMERA_PRESETS[name] || CAMERA_PRESETS.overview;
    this.applyAreaFocus(name);
    this.camTransition = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...preset.pos),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...preset.target),
      progress: 0,
    };
  }

  setupInteractions() {
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downPt = { x: e.clientX, y: e.clientY };
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
      if (dist > 6) return;

      const rect = this.renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, this.camera);
      const hits = raycaster.intersectObjects(this.clickableMeshes, false);
      if (hits.length === 0) return;

      const data = hits[0].object.userData;
      if (data.type === 'equipment' && this.onSelectEquipment) {
        this.onSelectEquipment(data.tag);
      } else if (data.type === 'stream' && this.onSelectStream) {
        this.onSelectStream(data.streamId);
      }
    });

    window.addEventListener('resize', () => this.onResize());
  }

  onResize() {
    if (!this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }

  update() {
    if (!this.engine) return;

    for (const [tag, beacon] of Object.entries(this.statusBeacons)) {
      const eq = this.engine.getEquipmentState ? this.engine.getEquipmentState(tag) : this.engine.equipment[tag];
      const status = eq?.edt?.status || 'RUNNING';
      const c = status === 'TRIPPED' || status === 'FAULT' ? 0xef4444 : status === 'STANDBY' ? 0xf59e0b : 0x10b981;
      beacon.material.color.setHex(c);
      beacon.material.emissive.setHex(c);
    }

    const kiln = this.animatedParts['RK-201'];
    if (kiln) {
      const t = this.engine.instruments['TIC-201']?.pv || 850;
      const glow = Math.min(1.4, Math.max(0.2, (t - 400) / 450));
      kiln.bedMat.emissiveIntensity = glow;
      if (this.kilnGlowLight) this.kilnGlowLight.intensity = 0.8 + glow * 1.1;
    }

    const r601 = this.animatedParts['R-601'];
    if (r601?.jacketMat) {
      const t605 = this.engine.instruments['TIC-605']?.pv || 120;
      if (t605 > 135) {
        r601.jacketMat.color.setHex(0xef4444);
        r601.jacketMat.emissive.setHex(0xef4444);
        r601.jacketMat.emissiveIntensity = 0.6;
      } else {
        r601.jacketMat.color.setHex(0x16a34a);
        r601.jacketMat.emissiveIntensity = 0;
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.camTransition) {
      this.camTransition.progress = Math.min(1, this.camTransition.progress + dt * 2.2);
      const t = 1 - Math.pow(1 - this.camTransition.progress, 3);
      this.camera.position.lerpVectors(this.camTransition.startPos, this.camTransition.endPos, t);
      this.controls.target.lerpVectors(this.camTransition.startTarget, this.camTransition.endTarget, t);
      if (this.camTransition.progress >= 1) this.camTransition = null;
    }

    if (this.windsock) {
      this.windsock.rotation.y = Math.sin(this.clock.elapsedTime * 1.4) * 0.25 + 0.35;
    }

    const isSimRunning = this.engine ? this.engine.isRunning : true;
    if (isSimRunning) {
      for (const [tag, part] of Object.entries(this.animatedParts)) {
        const eq = this.engine?.equipment[tag];
        const running = !eq || eq.edt?.status === 'RUNNING';
        if (!running) continue;

        if (part.type === 'cstr') {
          part.agitator.rotation.y += dt * 3.8;
        } else if (part.type === 'kiln') {
          const rpm = eq?.edt?.driveSpeedRpm || 1.5;
          part.drum.rotation.x += dt * rpm * 0.28;
        } else if (part.type === 'mill') {
          part.millGroup.rotation.x += dt * 1.6;
        } else if (part.type === 'pump' && !part.isStandby) {
          part.coupling.rotation.x += dt * 12.0;
        } else if (part.type === 'vortex') {
          part.vortex.rotation.y += dt * 6.0;
        } else if (part.type === 'drumY') {
          part.drum.rotation.y += dt * 2.2;
        } else if (part.type === 'crusher') {
          part.flywheel.rotation.z += dt * 4.5;
          part.jaw.position.x = 0.1 + Math.sin(this.clock.elapsedTime * 12) * 0.03;
        }
      }

      for (const f of this.flowShaders) {
        const s = this.engine?.getStream(f.streamId);
        const flow = s ? s.massFlowKgH : 500;
        f.uniforms.uTime.value += dt;
        f.uniforms.uSpeed.value = flow > 1 ? Math.min(3.5, 0.4 + flow / 1200) : 0;
      }

      for (const w of this.sightWheels) {
        const s = this.engine?.getStream(w.streamId);
        const flow = s ? s.massFlowKgH : 500;
        if (flow > 1) w.mesh.rotation.y += dt * Math.min(14, 2 + flow / 250);
      }

      const dummy = new THREE.Object3D();
      for (const c of this.conveyorChunks) {
        const s = this.engine?.getStream(c.streamId);
        const speed = s && s.massFlowKgH > 1 ? 0.22 : 0;
        for (let i = 0; i < c.count; i++) {
          c.offsets[i] = (c.offsets[i] + dt * speed) % 1;
          const pt = c.curve.getPointAt(c.offsets[i]);
          dummy.position.set(pt.x, pt.y + 0.1, pt.z);
          dummy.rotation.set(i, c.offsets[i] * 6, i * 0.5);
          dummy.updateMatrix();
          c.instanced.setMatrixAt(i, dummy.matrix);
        }
        c.instanced.instanceMatrix.needsUpdate = true;
      }

      for (const fan of this.coolingFans) {
        fan.rotation.y += dt * 7.5;
      }

      if (this.etpBridge) {
        this.etpBridge.rotation.y += dt * 0.16;
      }

      for (const plume of this.steamPlumes) {
        const pos = plume.points.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let py = pos.getY(i) + dt * plume.speed;
          let px = pos.getX(i) + dt * 0.14;
          if (py > plume.maxH) {
            py = 0;
            px = (Math.random() - 0.5) * 0.22;
          }
          pos.setY(i, py);
          pos.setX(i, px);
        }
        pos.needsUpdate = true;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }
}
