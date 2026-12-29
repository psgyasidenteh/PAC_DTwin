/**
 * PAC DIGITAL TWIN — PROCEDURAL PBR MATERIAL & SHARED GEOMETRY LIBRARY
 * Generates compact cached CanvasTextures (0 KB external downloads, <15 ms boot)
 * and reuses geometries/materials across the entire plant to minimize GPU cost.
 */

import * as THREE from 'https://esm.sh/three@0.160.0';
import { SERVICE_COLORS } from './plantSpecs.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function configureRepeat(tex, rx = 1, ry = 1) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class MaterialLibrary {
  constructor() {
    this.textures = {};
    this.materials = {};
    this.geoCache = new Map();
    this.flowUniforms = { uTime: { value: 0 } };
    this.flowMaterials = {};

    this._buildTextures();
    this._buildMaterials();
  }

  _buildTextures() {
    const rng = mulberry32(20260716);

    // 1. Brushed Stainless Steel (256x256)
    {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#c9d1d9';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        const y = Math.floor(rng() * 256);
        const shade = 188 + Math.floor(rng() * 34);
        ctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 8},0.26)`;
        ctx.fillRect(0, y, 256, 1 + (rng() > 0.8 ? 1 : 0));
      }
      this.textures.brushedSS = configureRepeat(new THREE.CanvasTexture(c), 2, 2);
    }

    // 2. Concrete Pad / Foundation (256x256)
    {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d3d5d7';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const v = 185 + Math.floor(rng() * 42);
        ctx.fillStyle = `rgba(${v},${v},${v - 2},0.35)`;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.strokeStyle = 'rgba(130,134,140,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, 256, 256);
      ctx.beginPath();
      ctx.moveTo(128, 0);
      ctx.lineTo(128, 256);
      ctx.moveTo(0, 128);
      ctx.lineTo(256, 128);
      ctx.stroke();
      this.textures.concrete = configureRepeat(new THREE.CanvasTexture(c), 6, 6);
    }

    // 3. Asphalt Road (256x256)
    {
      const c = makeCanvas(256);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#484d55';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2400; i++) {
        const x = rng() * 256;
        const y = rng() * 256;
        const v = 56 + Math.floor(rng() * 38);
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.45)`;
        ctx.fillRect(x, y, 2, 2);
      }
      this.textures.asphalt = configureRepeat(new THREE.CanvasTexture(c), 10, 2);
    }

    // 4. Helical FRP Filament Weave (128x128)
    {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#e5e9ee';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(148,163,184,0.25)';
      ctx.lineWidth = 2;
      for (let i = -128; i < 256; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 128, 128);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + 128, 0);
        ctx.lineTo(i, 128);
        ctx.stroke();
      }
      this.textures.frp = configureRepeat(new THREE.CanvasTexture(c), 4, 4);
    }

    // 5. Industrial Bar Grating Alpha (128x128)
    {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);
      ctx.fillStyle = '#64748b';
      for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 4, 128);
      for (let y = 0; y < 128; y += 32) ctx.fillRect(0, y, 128, 3);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 4);
      tex.needsUpdate = true;
      this.textures.grating = tex;
    }

    // 6. Corrugated Building Cladding (128x128)
    {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      for (let x = 0; x < 128; x += 8) {
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(x, 0, 4, 128);
        ctx.fillStyle = '#cfd4da';
        ctx.fillRect(x + 4, 0, 4, 128);
      }
      this.textures.cladding = configureRepeat(new THREE.CanvasTexture(c), 4, 1);
    }

    // 7. Rotary Kiln Thermal Gradient Shell (256x64)
    {
      const c = makeCanvas(256);
      c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0.0, '#6b7280');  // feed end ~180 C
      g.addColorStop(0.35, '#5b6169'); // preheat
      g.addColorStop(0.68, '#7c5342'); // calcination warm tint
      g.addColorStop(0.84, '#9a4c32'); // burning zone 870 C hot skin
      g.addColorStop(1.0, '#6c5a52');  // discharge hood
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 64);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = 'rgba(20,24,30,0.22)';
        ctx.fillRect(x, 0, 2, 64);
      }
      this.textures.kilnShell = configureRepeat(new THREE.CanvasTexture(c), 1, 1);
    }

    // 8. Safety Hazard Chevron (128x128)
    {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#171a20';
      for (let i = -128; i < 256; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i - 112, 128);
        ctx.lineTo(i - 128, 128);
        ctx.closePath();
        ctx.fill();
      }
      this.textures.chevron = configureRepeat(new THREE.CanvasTexture(c), 6, 1);
    }

    // 9. Soft Steam / Plume Sprite (128x128)
    {
      const c = makeCanvas(128);
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,0.75)');
      g.addColorStop(0.55, 'rgba(241,245,249,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      this.textures.steam = tex;
    }
  }

  _buildMaterials() {
    this.materials = {
      steel: new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.72, roughness: 0.36 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.76, roughness: 0.34 }),
      galvSteel: new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.58, roughness: 0.42 }),
      stainless: new THREE.MeshStandardMaterial({ map: this.textures.brushedSS, color: 0xe2e8f0, metalness: 0.84, roughness: 0.24 }),
      glassLinedBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.25, roughness: 0.20 }),
      reactorTeal: new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.22, roughness: 0.28 }),
      frpWhite: new THREE.MeshStandardMaterial({ map: this.textures.frp, color: 0xf1f5f9, metalness: 0.06, roughness: 0.36 }),
      frpAcid: new THREE.MeshStandardMaterial({ map: this.textures.frp, color: 0xeef2e6, metalness: 0.05, roughness: 0.38 }),
      frpPac: new THREE.MeshStandardMaterial({ map: this.textures.frp, color: 0xdcf2ef, metalness: 0.06, roughness: 0.34 }),
      kilnShell: new THREE.MeshStandardMaterial({ map: this.textures.kilnShell, metalness: 0.52, roughness: 0.48 }),
      machinedSteel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.20 }),
      copperBrass: new THREE.MeshStandardMaterial({ color: 0xb47b3a, metalness: 0.82, roughness: 0.28 }),
      motorBlue: new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.38, roughness: 0.42 }),
      rubberLined: new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.08, roughness: 0.84 }),
      insulationAlum: new THREE.MeshStandardMaterial({ color: 0xdbe2e8, metalness: 0.72, roughness: 0.26 }),
      concrete: new THREE.MeshStandardMaterial({ map: this.textures.concrete, color: 0xe2e4e7, metalness: 0.02, roughness: 0.90 }),
      acidBrick: new THREE.MeshStandardMaterial({ color: 0x8f4c3d, metalness: 0.04, roughness: 0.88 }),
      asphalt: new THREE.MeshStandardMaterial({ map: this.textures.asphalt, color: 0x565c66, metalness: 0.02, roughness: 0.94 }),
      groundGrass: new THREE.MeshStandardMaterial({ color: 0xc9d2be, metalness: 0.0, roughness: 0.96 }),
      laterite: new THREE.MeshStandardMaterial({ color: 0xb67b56, metalness: 0.0, roughness: 0.95 }),
      cladding: new THREE.MeshStandardMaterial({ map: this.textures.cladding, color: 0xf4f5f6, metalness: 0.25, roughness: 0.55 }),
      grating: new THREE.MeshStandardMaterial({ map: this.textures.grating, color: 0x475569, metalness: 0.65, roughness: 0.5, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }),
      safetyYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.18, roughness: 0.40 }),
      safetyRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.20, roughness: 0.38 }),
      safetyGreen: new THREE.MeshStandardMaterial({ color: 0x16a34a, metalness: 0.16, roughness: 0.42 }),
      hazardChevron: new THREE.MeshStandardMaterial({ map: this.textures.chevron, roughness: 0.65, metalness: 0.05 }),
      hatchYellow: new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
      windowGlass: new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.35, roughness: 0.12, transparent: true, opacity: 0.65 }),
      oreBauxite: new THREE.MeshStandardMaterial({ color: 0x9a4f2d, metalness: 0.02, roughness: 0.94 }),
      calcineOchre: new THREE.MeshStandardMaterial({ color: 0xc96a32, metalness: 0.04, roughness: 0.90 }),
      magnetiteBlack: new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.45, roughness: 0.72 }),
      silicaCake: new THREE.MeshStandardMaterial({ color: 0xd1c7b7, metalness: 0.0, roughness: 0.92 }),
      refractory: new THREE.MeshStandardMaterial({ color: 0x9f6b47, metalness: 0.0, roughness: 0.94 }),
      emberGlow: new THREE.MeshBasicMaterial({ color: 0xff6b1a }),
      flameMat: new THREE.MeshBasicMaterial({ color: 0xffaa2b, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
      pacLiquid: new THREE.MeshStandardMaterial({ color: 0x0d9488, metalness: 0.08, roughness: 0.22, transparent: true, opacity: 0.80 }),
      acidLiquid: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.06, roughness: 0.26, transparent: true, opacity: 0.76 }),
      slurryLiquid: new THREE.MeshStandardMaterial({ color: 0x8b4a26, metalness: 0.05, roughness: 0.48, transparent: true, opacity: 0.88 }),
      waterSurface: new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.12, roughness: 0.18, transparent: true, opacity: 0.72 }),
      treeFoliage: new THREE.MeshStandardMaterial({ color: 0x5c7f47, metalness: 0.0, roughness: 0.90 }),
      treeTrunk: new THREE.MeshStandardMaterial({ color: 0x6b4f3a, metalness: 0.0, roughness: 0.94 }),
      wireframeXray: new THREE.MeshBasicMaterial({ color: 0x3b82f6, wireframe: true, transparent: true, opacity: 0.34, depthWrite: false }),
      ghostArea: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.0, transparent: true, opacity: 0.14, depthWrite: false }),
      whiteTrim: new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.08, roughness: 0.48 }),
      beaconGreen: new THREE.MeshBasicMaterial({ color: 0x16a34a }),
      beaconAmber: new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
      beaconRed: new THREE.MeshBasicMaterial({ color: 0xdc2626 }),
    };

    // Service-coded pipe materials (one material per ASME A13.1 service)
    Object.entries(SERVICE_COLORS).forEach(([key, hex]) => {
      this.materials[`pipe_${key}`] = new THREE.MeshStandardMaterial({
        color: hex,
        metalness: key === 'gas' || key === 'air' ? 0.58 : 0.32,
        roughness: 0.34,
      });

      // Shared uniform-driven flow pulse shader (1 compiled program per service!)
      this.flowMaterials[key] = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: this.flowUniforms.uTime,
          uColor: { value: new THREE.Color(hex).offsetHSL(0, 0.08, 0.22) },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float wave = fract(vUv.x * 4.0 - uTime * 0.55);
            float pulse = smoothstep(0.62, 0.82, wave) * (1.0 - smoothstep(0.84, 0.96, wave));
            gl_FragColor = vec4(uColor, pulse * 0.65);
          }
        `,
      });
    });
  }

  getMat(key) {
    return this.materials[key] || this.materials.steel;
  }

  getFlowMat(service) {
    return this.flowMaterials[service] || this.flowMaterials.pac;
  }

  getGeo(key, factoryFn) {
    let g = this.geoCache.get(key);
    if (!g) {
      g = factoryFn();
      this.geoCache.set(key, g);
    }
    return g;
  }

  dispose() {
    this.geoCache.forEach((g) => g.dispose());
    this.geoCache.clear();
    Object.values(this.textures).forEach((t) => t.dispose());
    Object.values(this.materials).forEach((m) => m.dispose());
    Object.values(this.flowMaterials).forEach((m) => m.dispose());
  }
}
