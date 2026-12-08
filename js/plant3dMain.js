/**
 * DEDICATED 3D PLANT DIGITAL TWIN CONTROLLER (plant3d.html)
 * Shares SimulationEngine & InspectorDrawer with the 2D SCADA application.
 */

import { SimulationEngine } from './engine/simulationEngine.js?v=2.6.0';
import { InspectorDrawer } from './ui/inspectorDrawer.js?v=2.6.0';
import { Plant3dRenderer } from './ui/plant3dRenderer.js?v=2.6.1';

class Plant3dApp {
  constructor() {
    this.engine = new SimulationEngine();
    this.inspectorDrawer = new InspectorDrawer(this.engine);
    this.selectedTag = null;

    this.renderer = new Plant3dRenderer(
      'plant3d-viewport',
      this.engine,
      (streamId) => this.handleSelectStream(streamId),
      (tag) => this.handleSelectEquipment(tag)
    );

    this.bindHudEvents();
    this.startSimulationLoop();
  }

  handleSelectEquipment(tag) {
    this.selectedTag = tag;
    const label = document.getElementById('selected-unit-label');
    const unitBtn = document.getElementById('btn-unit-wiremesh');
    if (label) label.textContent = tag;
    if (unitBtn) {
      unitBtn.style.display = 'inline-flex';
      const isWire = Boolean(this.renderer.globalWiremesh || this.renderer.unitWireState[tag]);
      unitBtn.textContent = isWire ? `Show Solid Shell (${tag})` : `Wiremesh Shell (${tag})`;
      unitBtn.classList.toggle('active', isWire);
    }
    this.inspectorDrawer.inspectEquipment(tag);
  }

  handleSelectStream(streamId) {
    const label = document.getElementById('selected-unit-label');
    const unitBtn = document.getElementById('btn-unit-wiremesh');
    if (label) label.textContent = `Stream S-${streamId}`;
    if (unitBtn) unitBtn.style.display = 'none';
    this.inspectorDrawer.inspectStream(streamId);
  }

  bindHudEvents() {
    // Global Blender-style Shell Wiremesh Toggle
    const globalBtn = document.getElementById('btn-global-wiremesh');
    if (globalBtn) {
      globalBtn.addEventListener('click', () => {
        const next = !this.renderer.globalWiremesh;
        this.renderer.setGlobalWiremesh(next);
        globalBtn.classList.toggle('active', next);
        globalBtn.textContent = next ? 'Shells: Wiremesh (X-Ray)' : 'Shells: Solid (Real-Life)';
        if (this.selectedTag) {
          const unitBtn = document.getElementById('btn-unit-wiremesh');
          if (unitBtn) {
            const isWire = Boolean(this.renderer.globalWiremesh || this.renderer.unitWireState[this.selectedTag]);
            unitBtn.textContent = isWire ? `Show Solid Shell (${this.selectedTag})` : `Wiremesh Shell (${this.selectedTag})`;
            unitBtn.classList.toggle('active', isWire);
          }
        }
      });
    }

    // Per-Equipment Shell Wiremesh Toggle
    const unitBtn = document.getElementById('btn-unit-wiremesh');
    if (unitBtn) {
      unitBtn.addEventListener('click', () => {
        if (!this.selectedTag) return;
        const isWire = this.renderer.toggleUnitWiremesh(this.selectedTag);
        unitBtn.textContent = isWire ? `Show Solid Shell (${this.selectedTag})` : `Wiremesh Shell (${this.selectedTag})`;
        unitBtn.classList.toggle('active', isWire);
      });
    }

    // Area Isolation (Ghost Other Areas) Toggle
    const isolateBtn = document.getElementById('btn-toggle-isolate');
    if (isolateBtn) {
      isolateBtn.addEventListener('click', () => {
        const next = this.renderer.setIsolateMode(!this.renderer.isolateMode);
        isolateBtn.classList.toggle('active', next);
        isolateBtn.textContent = next ? 'Isolate Area: ON' : 'Isolate Area: OFF';
      });
    }

    // HSSE Infrastructure Layer Toggle
    const hsseBtn = document.getElementById('btn-toggle-hsse');
    if (hsseBtn) {
      hsseBtn.addEventListener('click', () => {
        const next = !this.renderer.hsseVisible;
        this.renderer.setHsseVisible(next);
        hsseBtn.classList.toggle('active', next);
        hsseBtn.textContent = next ? 'HSSE Layer: ON' : 'HSSE Layer: OFF';
      });
    }

    // Tag Labels Toggle
    const labelsBtn = document.getElementById('btn-toggle-labels');
    if (labelsBtn) {
      labelsBtn.addEventListener('click', () => {
        const next = !this.renderer.labelsVisible;
        this.renderer.setLabelsVisible(next);
        labelsBtn.classList.toggle('active', next);
        labelsBtn.textContent = next ? 'Labels: ON' : 'Labels: OFF';
      });
    }

    // Sun / Sky Lighting Mode Toggle (Daylight vs Golden Hour)
    const skyBtn = document.getElementById('btn-sky-mode');
    if (skyBtn) {
      skyBtn.addEventListener('click', () => {
        const nextMode = this.renderer.skyMode === 'daylight' ? 'golden' : 'daylight';
        this.renderer.setSkyMode(nextMode);
        skyBtn.classList.toggle('active', nextMode === 'golden');
        skyBtn.textContent = nextMode === 'golden' ? 'Sun: Golden Hour' : 'Sun: Daylight';
      });
    }

    // Simulation Pause / Resume
    const simBtn = document.getElementById('btn-sim-run');
    if (simBtn) {
      simBtn.addEventListener('click', () => {
        this.engine.isRunning = !this.engine.isRunning;
        simBtn.textContent = this.engine.isRunning ? 'Sim: RUNNING' : 'Sim: PAUSED';
        simBtn.classList.toggle('primary', this.engine.isRunning);
        simBtn.style.background = this.engine.isRunning ? '' : '#fef3c7';
        simBtn.style.borderColor = this.engine.isRunning ? '' : '#d97706';
        simBtn.style.color = this.engine.isRunning ? '' : '#92400e';
      });
    }

    // Camera Preset Buttons
    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderer.setCameraPreset(btn.getAttribute('data-cam'));
      });
    });

    // Escape closes inspector drawer
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.inspectorDrawer.close();
    });
  }

  startSimulationLoop() {
    this.engine.step(0.25);
    this.updateKpis();
    this.renderer.update();

    setInterval(() => {
      if (this.engine.isRunning) {
        this.engine.step(0.25);
      }
      this.updateKpis();
      this.renderer.update();
      this.inspectorDrawer.update();
    }, 250);
  }

  updateKpis() {
    const feedEl = document.getElementById('kpi-3d-feed');
    const kilnEl = document.getElementById('kpi-3d-kiln');
    const pacEl = document.getElementById('kpi-3d-pac');

    if (feedEl) feedEl.textContent = `Feed: ${this.engine.plantInputs.bauxiteFeedRateKgH.toFixed(1)} kg/h`;
    const kilnTemp = this.engine.instruments['TIC-201']?.pv ?? 850.0;
    if (kilnEl) kilnEl.textContent = `Kiln: ${kilnTemp.toFixed(1)} °C`;
    const s710 = this.engine.getStream('710');
    if (pacEl && s710) pacEl.textContent = `PAC Out: ${s710.massFlowKgH.toFixed(1)} kg/h`;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.plant3dApp = new Plant3dApp();
});
