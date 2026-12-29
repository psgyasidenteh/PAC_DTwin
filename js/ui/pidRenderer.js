/**
 * INTERACTIVE AREA P&ID (PIPING & INSTRUMENTATION DIAGRAM) RENDERER
 * Vector SVG Canvas with Tabbed Area Navigation (Areas 100 - 700),
 * Continuous Leak-Free Pipelines, Multi-layer Filter Toggles,
 * Clickable ISA-5.1 Bubbles, Interactive Streams & Real-time DCS Telemetry.
 * Conforming to PIP PIC001, ISO 10628-2, DIN 28004, ISA-5.1 and IEC 62424.
 */

import { PipSymbols } from './pipSymbols.js?v=3.2.0';

export class PidRenderer {
  constructor(containerId, engine, onSelectInstrument, onSelectEquipment, onSelectStream) {
    this.container = document.getElementById(containerId);
    this.engine = engine;
    this.onSelectInstrument = onSelectInstrument;
    this.onSelectEquipment = onSelectEquipment;
    this.onSelectStream = onSelectStream;

    this.currentArea = 600; // Default to Area 600 (Acid Leaching)
    this.showSheetPane = window.innerWidth > 1024;
    this.layers = {
      piping: true,
      equipment: true,
      instrumentation: true,
      interlocks: true
    };

    const isMobile = window.innerWidth <= 768;
    this.zoom = isMobile ? 0.5 : 1.0;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;

    this.render();
  }

  setArea(areaNumber) {
    this.currentArea = parseInt(areaNumber, 10);
    this.resetView();
    this.render();
  }

  toggleLayer(layerName, isVisible) {
    if (this.layers[layerName] !== undefined) {
      this.layers[layerName] = isVisible;
      const layerEl = this.container.querySelector(`.layer-${layerName}`);
      if (layerEl) {
        layerEl.style.display = isVisible ? "inline" : "none";
      }
    }
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.updateTransform();
  }

  zoomIn() {
    this.zoom = Math.min(this.zoom * 1.2, 3.5);
    this.updateTransform();
  }

  zoomOut() {
    this.zoom = Math.max(this.zoom * 0.8, 0.4);
    this.updateTransform();
  }

  updateTransform() {
    const transformGroup = this.container.querySelector("#pid-transform-group");
    if (transformGroup) {
      transformGroup.setAttribute(
        "transform",
        `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`
      );
    }
  }

  getStreamTooltipAttrs(streamId) {
    const s = this.engine ? this.engine.getStream(streamId) : null;
    if (!s) return `data-stream="${streamId}"`;
    const title = `Stream S-${s.id}: ${s.name}`;
    const cat = `${(s.phase || 'Process').toUpperCase()} | Area ${s.area} | ${s.lineSpec || ''}`;
    const compText = s.comp ? Object.entries(s.comp).slice(0, 3).map(([c, f]) => `${c}: ${(f * 100).toFixed(1)}%`).join(', ') : '';
    const body = `
      <div style="font-family: var(--font-mono); font-size: 11px; line-height: 1.5;">
        <div><strong>Spec:</strong> ${s.lineSpec || 'N/A'}</div>
        <div><strong>Flow:</strong> ${s.massFlowKgH ? s.massFlowKgH.toFixed(1) : '—'} kg/h (${s.volFlowM3H ? s.volFlowM3H.toFixed(2) + ' m³/h' : ''})</div>
        <div><strong>Temp / Press:</strong> ${s.temperatureC ? s.temperatureC.toFixed(1) : '—'} °C / ${s.pressureBara ? s.pressureBara.toFixed(2) : '—'} bara</div>
        <div><strong>Enthalpy (H):</strong> ${s.enthalpyKw !== undefined ? s.enthalpyKw.toFixed(2) : '—'} kW</div>
        <div><strong>Route:</strong> ${s.fromUnit || 'Plant Boundary'} &rarr; ${s.toUnit || 'Next Area'}</div>
        ${compText ? `<div><strong>Major:</strong> ${compText}</div>` : ''}
        <div style="color: var(--color-cyan); margin-top: 4px; font-size: 10px;">&bull; Click to inspect stream in side drawer</div>
      </div>
    `.replace(/"/g, '&quot;');
    return `data-stream="${s.id}" data-tooltip="${body}" data-tooltip-title="${title}" data-tooltip-cat="${cat}"`;
  }

  renderStreamBadge(streamId, x, y) {
    const s = this.engine ? this.engine.getStream(streamId) : null;
    const id = s ? s.id : streamId;
    const attrs = this.getStreamTooltipAttrs(id);
    return `
      <g class="stream-badge stream-flag" ${attrs} transform="translate(${x}, ${y})" style="cursor: pointer;">
        <rect x="-22" y="-11" width="44" height="22" class="stream-badge-rect" />
        <text x="0" y="0" class="stream-badge-text">${id}</text>
      </g>
    `;
  }

  render() {
    const areaTitles = {
      100: "Area 100: Raw Bauxite Handling, Crushing & Storage",
      200: "Area 200: Rotary Kiln Calcination & Thermal Activation",
      300: "Area 300: Flue Gas Treatment, Cyclone, Baghouse & Wet Scrubber",
      400: "Area 400: High-Intensity Magnetic Separation (Iron Byproduct Recovery)",
      500: "Area 500: Wet Ball Milling, Slurry Blending & Hydrocyclone Classification",
      600: "Area 600: Pressurized Acid Digestion Train (CSTR R-601/R-602 & Filter Press)",
      700: "Area 700: Basification, Keggin Al13 Maturation & Product Storage"
    };

    this.container.innerHTML = `
      <div class="pid-workspace" style="display: flex; flex-direction: column; width: 100%; height: 100%; position: relative; overflow: hidden;">
        <!-- P&ID SUB-HEADER & CONTROLS -->
        <div class="pid-toolbar" style="height: 48px; min-height: 48px; background: #ffffff; border-bottom: 1px solid #e5e5e5; display: flex; align-items: center; justify-content: space-between; padding-inline: var(--space-4); z-index: 10;">
          <div style="display: flex; align-items: center; gap: var(--space-3); min-width: 0;">
            <span style="font-size: 12.5px; font-weight: 600; color: var(--text-primary); font-family: var(--font-display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${areaTitles[this.currentArea]}</span>
          </div>

          <!-- Area Selector Buttons -->
          <div style="display: flex; align-items: center; gap: 4px;">
            ${[100, 200, 300, 400, 500, 600, 700].map(area => `
              <button class="btn-control pid-area-btn ${this.currentArea === area ? 'btn-primary' : ''}" data-area="${area}" style="height: 28px; min-height: 28px; padding-inline: 9px; font-size: 11px;">
                A-${area}
              </button>
            `).join('')}
          </div>

          <!-- Layer Visibility Toggles -->
          <div style="display: flex; align-items: center; gap: var(--space-3); font-size: 11px;">
            <label style="display: flex; align-items: center; gap: 5px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="piping" ${this.layers.piping ? 'checked' : ''} style="accent-color: #171a20;" />
              Piping
            </label>
            <label style="display: flex; align-items: center; gap: 5px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="equipment" ${this.layers.equipment ? 'checked' : ''} style="accent-color: #171a20;" />
              Equipment
            </label>
            <label style="display: flex; align-items: center; gap: 5px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="instrumentation" ${this.layers.instrumentation ? 'checked' : ''} style="accent-color: #171a20;" />
              Instruments
            </label>
            <label style="display: flex; align-items: center; gap: 5px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="interlocks" ${this.layers.interlocks ? 'checked' : ''} style="accent-color: #c91d22;" />
              Interlocks
            </label>
            <div style="display: flex; gap: 4px; margin-left: var(--space-2);">
              <button id="pid-zoom-in" class="btn-control" style="height: 28px; width: 28px; min-height: 28px; padding: 0; justify-content: center; font-size: 13px;">+</button>
              <button id="pid-zoom-out" class="btn-control" style="height: 28px; width: 28px; min-height: 28px; padding: 0; justify-content: center; font-size: 13px;">-</button>
              <button id="pid-zoom-reset" class="btn-control" style="height: 28px; min-height: 28px; padding-inline: 8px; font-size: 10.5px;">Reset</button>
              <button id="pid-toggle-sheet-pane" class="btn-control ${this.showSheetPane ? 'btn-primary' : ''}" style="height: 28px; min-height: 28px; padding-inline: 10px; font-size: 10.5px;">Sheet Block</button>
            </div>
          </div>
        </div>

        <!-- SVG CANVAS + RIGHT SHEET PANE -->
        <div class="flowsheet-sheet-layout">
          <div id="pid-canvas-wrap" class="flowsheet-canvas-area">
            <svg id="pid-svg" class="flowsheet-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
              <defs>
                <pattern id="pid-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" class="svg-grid-pattern" />
                </pattern>

                <!-- PIP PIC001 / ISA-5.1 / ISO 10628-2 Symbol Library -->
                ${PipSymbols.getDefs()}
              </defs>

              <rect width="100%" height="100%" fill="url(#pid-grid-pattern)" />

              <g id="pid-transform-group">
                ${PipSymbols.renderCadFrame({ width: 1600, height: 900 })}
                ${this.renderAreaSvg(this.currentArea)}
              </g>
            </svg>
          </div>
          ${PipSymbols.renderSheetSidePane({
            dwgNo: `PAC-PID-${this.currentArea}-001`,
            title: areaTitles[this.currentArea],
            sheetType: 'P&ID',
            isOpen: this.showSheetPane
          })}
        </div>
      </div>
    `;

    this.setupInteractions();
    this.updateTelemetry();
  }

  renderAreaSvg(area) {
    switch (area) {
      case 100: return this.renderArea100();
      case 200: return this.renderArea200();
      case 300: return this.renderArea300();
      case 400: return this.renderArea400();
      case 500: return this.renderArea500();
      case 600: return this.renderArea600();
      case 700: return this.renderArea700();
      default: return this.renderArea600();
    }
  }

  // =========================================================================
  // AREA 100: CRUSHING & FEED PREPARATION (ISO 10628-2)
  // Blueprint: P&ID/Area100.pdf
  // =========================================================================
  renderArea100() {
    return `
      <!-- PIPING & CONVEYOR LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 6"-CS150-BAU-1001 (S101): Raw Bauxite Feed Line into FD-101 Hopper -->
        <path d="M 150 260 L 260 260" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("101")} stroke-width="5" />
        <text x="155" y="242" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-BAU-1001</text>
        ${PipSymbols.renderOffPageConnector(32, 260, { direction: 'right', line1: 'ROM BAUXITE', line2: 'BATTERY LIMIT' })}
        ${this.renderStreamBadge("101", 200, 260)}

        <!-- 6"-CS150-BAU-1002 (S102): Gravity Feed Line from FD-101 into CR-101 -->
        <path d="M 330 310 L 460 310" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("102")} stroke-width="5" />
        <text x="340" y="295" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-BAU-1002</text>
        ${this.renderStreamBadge("102", 395, 310)}

        <!-- 6"-CS150-BAU-1003 (S103): Crushed Bauxite Chute to Conveyor CV-101 -->
        <path d="M 540 430 L 540 480 L 680 480" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("103")} stroke-width="5" />
        <text x="550" y="470" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-BAU-1003</text>
        ${this.renderStreamBadge("103", 610, 480)}

        <!-- 6"-CS150-BAU-1004 (S104A): Conveyor Discharge to Day Bin BN-101 -->
        <path d="M 680 480 L 1080 320 L 1080 350" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104A")} stroke-width="5" />
        <text x="820" y="420" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-BAU-1004</text>
        ${this.renderStreamBadge("104A", 940, 375)}

        <!-- 6"-CS150-BAU-1005 (S104): Day Bin BN-101 Discharge to Area 200 Kiln -->
        <path d="M 1120 620 L 1120 680 L 1450 680" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="5" />
        ${PipSymbols.use('pip-gate-valve', 1120, 646, { scale: 0.46, rotate: 90, label: 'HV-101', labelDx: -38, labelDy: 4 })}
        <text x="1220" y="665" fill="var(--text-cyan)" font-size="10.5" font-weight="700" font-family="var(--font-mono)">6"-CS150-BAU-1005 (S104)</text>
        ${this.renderStreamBadge("104", 1320, 680)}
        ${PipSymbols.renderOffPageConnector(1450, 680, { direction: 'right', line1: 'TO AREA 200', line2: 'DWG PAC-PID-200', targetArea: 200 })}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- CRN-101 Gantry Crane / Grab Bucket (ISO 10628) -->
        <g class="equipment-group" data-tag="CRN-101" transform="translate(130, 150)" style="cursor: pointer;">
          <rect x="0" y="0" width="80" height="12" class="equipment-motor" />
          <line x1="20" y1="12" x2="40" y2="45" stroke="var(--text-tertiary)" stroke-width="2" />
          <line x1="60" y1="12" x2="40" y2="45" stroke="var(--text-tertiary)" stroke-width="2" />
          <polygon points="30,45 50,45 45,65 35,65" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <text x="40" y="-8" class="equipment-tag-label" font-size="11">CRN-101</text>
          <text x="40" y="80" class="equipment-name-label" font-size="9">Gantry Crane</text>
        </g>

        <!-- FD-101 Feed Hopper & Vibrating Feeder -->
        <g class="equipment-group" data-tag="FD-101" transform="translate(240, 210)" style="cursor: pointer;">
          <polygon points="0,0 90,0 70,70 20,70" class="equipment-body" />
          <rect x="15" y="70" width="75" height="16" class="equipment-body" />
          <rect x="75" y="65" width="20" height="24" rx="2" class="equipment-motor" />
          <text x="45" y="38" class="equipment-tag-label" font-size="13">FD-101</text>
          <text x="45" y="105" class="equipment-name-label" font-size="10">Vibrating Feeder</text>
        </g>

        <!-- CR-101 Primary Jaw Crusher -->
        <g class="equipment-group" data-tag="CR-101" transform="translate(460, 240)" style="cursor: pointer;">
          <polygon points="0,10 160,20 130,170 30,170" class="equipment-body" />
          <line x1="38" y1="25" x2="38" y2="165" stroke="var(--text-primary)" stroke-width="6" />
          <line x1="125" y1="30" x2="60" y2="165" stroke="var(--color-cyan)" stroke-width="6" />
          <circle cx="125" cy="30" r="16" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="2" />
          <circle cx="125" cy="30" r="6" fill="var(--color-cyan)" />
          <line x1="90" y1="100" x2="135" y2="130" stroke="var(--text-tertiary)" stroke-width="4" />
          <text x="80" y="75" class="equipment-tag-label" font-size="15">CR-101</text>
          <text x="80" y="95" class="equipment-name-label" font-size="9.5">D80: 107.6→2.2 mm · W=+0.05 kW</text>
        </g>

        <!-- CV-101 Incline Belt Conveyor -->
        <g class="equipment-group" data-tag="CV-101" transform="translate(680, 360)" style="cursor: pointer;">
          <line x1="0" y1="120" x2="400" y2="-40" stroke="var(--bg-surface-3)" stroke-width="16" stroke-linecap="round" />
          <line x1="0" y1="120" x2="400" y2="-40" stroke="var(--border-strong)" stroke-width="2" />
          <circle cx="10" cy="120" r="12" fill="var(--bg-surface-0)" stroke="var(--border-strong)" stroke-width="2" />
          <circle cx="390" cy="-40" r="12" fill="var(--bg-surface-0)" stroke="var(--border-strong)" stroke-width="2" />
          <circle cx="130" cy="67" r="5" fill="var(--text-secondary)" />
          <circle cx="260" cy="13" r="5" fill="var(--text-secondary)" />
          <text x="200" y="30" class="equipment-tag-label" font-size="13">CV-101 Incline Conveyor</text>
        </g>

        <!-- BN-101 Bauxite Day Bin -->
        <g class="equipment-group" data-tag="BN-101" transform="translate(1040, 340)" style="cursor: pointer;">
          <path d="M 0 30 C 0 10, 160 10, 160 30" class="equipment-dished-head" />
          <rect x="0" y="30" width="160" height="160" class="equipment-body" />
          <polygon points="0,190 160,190 100,280 60,280" class="equipment-body" />
          <line x1="15" y1="190" x2="15" y2="290" stroke="var(--border-strong)" stroke-width="3" />
          <line x1="145" y1="190" x2="145" y2="290" stroke="var(--border-strong)" stroke-width="3" />
          ${PipSymbols.use('pip-vent', 80, 0, { scale: 0.42, label: 'VENT', labelDx: 0, labelDy: -18 })}
          <text x="80" y="90" class="equipment-tag-label" font-size="16">BN-101</text>
          <text x="80" y="115" class="equipment-name-label" font-size="11">Bauxite Day Bin</text>
          <text x="80" y="135" class="equipment-name-label" font-size="10">Cap: 45 Tonnes (24h Buffer)</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'AIT-102', x: 185, y: 180, type: 'field', pvText: '8.4 %', connectPath: 'M 185 200 L 185 260' })}
        ${PipSymbols.renderInstrument({ tag: 'II-101', x: 540, y: 175, type: 'dcs', pvText: '5.8 A', connectPath: 'M 540 195 L 540 245' })}
        ${PipSymbols.renderInstrument({ tag: 'VIT-101', x: 640, y: 270, type: 'field', pvText: '1.8 mm/s', connectPath: 'M 620 270 L 585 270' })}
        ${PipSymbols.renderInstrument({ tag: 'ZSS-101', x: 860, y: 315, type: 'field', pvText: '1.0 state', connectPath: 'M 860 335 L 860 390' })}
        ${PipSymbols.renderInstrument({ tag: 'WIC-101', x: 1260, y: 600, type: 'dcs', pvText: '755.99 kg/h', connectPath: 'M 1260 620 L 1260 680' })}
        ${PipSymbols.renderInstrument({ tag: 'LIC-103', x: 1265, y: 420, type: 'dcs', pvText: '68.5 %', connectPath: 'M 1245 420 L 1200 420' })}
      </g>

      <!-- INTERLOCKS & SIS LAYER -->
      <g class="layer-interlocks" style="display: ${this.layers.interlocks ? 'inline' : 'none'};">
        <path d="M 520 175 L 330 175 L 330 220" fill="none" stroke="var(--color-rose)" stroke-width="1.8" stroke-dasharray="6,4" />
        ${PipSymbols.renderInterlockDiamond(425, 175, 'I-04', 'II-101 > 180A TRIP CR-101 / FD-101', { captionDy: -20 })}
      </g>
    `;
  }

  // =========================================================================
  // AREA 200: ROTARY KILN CALCINATION (ISO 10628-2)
  // Blueprint: P&ID/Area200.pdf & CAD
  // =========================================================================
  renderArea200() {
    return `
      <!-- PIPING LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 6"-CS150-BAU-2001 (S104): From Area 100 into FD-201 -->
        <path d="M 150 220 L 160 220" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="5" />
        ${PipSymbols.renderOffPageConnector(150, 220, { direction: 'left', line1: 'FROM AREA 100', line2: 'DWG PAC-PID-100', targetArea: 100 })}
        <text x="90" y="196" fill="var(--text-tertiary)" font-size="9.5" font-family="var(--font-mono)" text-anchor="middle">6"-CS150-BAU-2001</text>

        <!-- 6"-CS150-BAU-2002: FD-201 Gravity Feed Chute into Kiln Cold Hood -->
        <path d="M 240 250 L 320 250 L 320 310" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="5" />
        <text x="245" y="240" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">6"-CS150-BAU-2002</text>

        <!-- 8"-SS150-EXG-2008 & 2009 (S203): Hot Off-Gas to Area 300 -->
        <path d="M 320 310 L 320 160 L 1450 160" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("203")} stroke-width="4" />
        ${PipSymbols.use('pip-thermowell', 385, 160, { scale: 0.44, label: 'TW-202', labelDx: 0, labelDy: 24 })}
        ${PipSymbols.use('pip-butterfly-valve', 485, 160, { scale: 0.50, label: 'CV-202', labelDx: 0, labelDy: -20 })}
        ${PipSymbols.use('pip-orifice-plate', 585, 160, { scale: 0.46, label: 'FE-203', labelDx: 0, labelDy: -20 })}
        <text x="930" y="146" fill="var(--text-cyan)" font-size="10.5" font-weight="700" font-family="var(--font-mono)">8"-SS150-EXG-2009 (S203)</text>
        ${this.renderStreamBadge("203", 720, 160)}
        ${PipSymbols.renderOffPageConnector(1450, 160, { direction: 'right', line1: 'TO AREA 300', line2: 'DWG PAC-PID-300', targetArea: 300 })}

        <!-- 2"-CS150-FG-2010 (S201): LPG Fuel Gas Line to Burner BR-201 -->
        <path d="M 1450 430 L 1120 430" class="pipeline pipe-hcl-acid interactive-stream" ${this.getStreamTooltipAttrs("201")} stroke-width="4" />
        ${PipSymbols.use('pip-gate-valve', 1420, 430, { scale: 0.44, label: 'HV-201', labelDx: 0, labelDy: 24 })}
        ${PipSymbols.use('pip-orifice-plate', 1365, 430, { scale: 0.44, label: 'FE-202', labelDx: 0, labelDy: 24 })}
        ${PipSymbols.use('pip-control-valve', 1300, 430, { scale: 0.50, cls: 'pip-control', label: 'FV-202', labelDx: 0, labelDy: -22 })}
        ${PipSymbols.use('pip-shutdown-valve', 1230, 430, { scale: 0.50, cls: 'pip-safety', label: 'SDV-201', labelDx: 0, labelDy: 24 })}
        ${PipSymbols.use('pip-flame-arrestor', 1168, 430, { scale: 0.46, label: 'FA-201', labelDx: 0, labelDy: -20 })}
        <text x="1310" y="468" fill="var(--text-tertiary)" font-size="9.5" font-family="var(--font-mono)" text-anchor="middle">4"-CS150-FG-2010</text>
        ${PipSymbols.renderOffPageConnector(1450, 430, { direction: 'right', line1: 'SYNGAS CO/CO2', line2: 'SUPPLY HEADER' })}
        ${this.renderStreamBadge("201", 1500, 405)}

        <!-- 8"-SS150-EXG-2006 & 2007 (S202): Combustion Air Blower to Preheater E-201 & Burner -->
        <path d="M 1000 360 L 1040 360 L 1040 500 L 1280 500" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("202")} stroke-width="3.5" />
        <path d="M 1320 500 L 1390 500 L 1390 470 L 1120 470" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("202")} stroke-width="3.5" />
        ${PipSymbols.use('pip-butterfly-valve', 1200, 500, { scale: 0.44, label: 'CV-204', labelDx: 0, labelDy: 22 })}
        ${this.renderStreamBadge("202", 1120, 360)}

        <!-- 6"-CS150-CBA-2003 (S205): Hot Calcined Bauxite (850°C) from Kiln to Cooler CL-201 -->
        <path d="M 1050 430 L 1050 560 L 980 560 L 980 600" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("205")} stroke-width="5" />
        <text x="1000" y="550" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-CBA-2003</text>
        ${this.renderStreamBadge("205", 1020, 580)}

        <!-- 6"-CS150-CBA-2004 (S204): Cooled Ore from CL-201 to Conveyor CV-201 -->
        <path d="M 760 635 L 560 635 L 560 680" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("204")} stroke-width="5" />
        <text x="600" y="625" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-CBA-2004</text>
        ${this.renderStreamBadge("204", 660, 635)}

        <!-- 6"-CS150-CBA-2005 (S206): Conveyor Discharge to Area 400 -->
        <path d="M 380 700 L 150 700" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("206")} stroke-width="5" />
        <text x="200" y="684" fill="var(--text-cyan)" font-size="10" font-weight="700" font-family="var(--font-mono)">6"-CS150-CBA-2005 (S206)</text>
        ${this.renderStreamBadge("206", 315, 700)}
        ${PipSymbols.renderOffPageConnector(150, 700, { direction: 'left', line1: 'TO AREA 400', line2: 'DWG PAC-PID-400', targetArea: 400 })}

        <!-- Utility Cooling Water Lines to CL-201 -->
        <path d="M 860 760 L 860 670" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("2011")} stroke-width="3" stroke-dasharray="4,2" />
        ${PipSymbols.use('pip-gate-valve', 860, 715, { scale: 0.36, rotate: 90 })}
        <text x="875" y="740" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-CWS-2011</text>
        ${this.renderStreamBadge("2011", 860, 715)}
        <path d="M 810 670 L 810 760" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("2012")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="720" y="740" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-CWR-2012</text>
        ${this.renderStreamBadge("2012", 810, 715)}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- Screw Feeder FD-201 -->
        <g class="equipment-group" data-tag="FD-201" transform="translate(160, 200)" style="cursor: pointer;">
          <rect x="0" y="10" width="80" height="20" class="equipment-body" />
          <rect x="-18" y="7" width="18" height="26" class="equipment-motor" />
          <line x1="5" y1="20" x2="75" y2="20" stroke="var(--text-secondary)" stroke-width="2" stroke-dasharray="3,2" />
          <text x="40" y="-4" class="equipment-tag-label" font-size="10">FD-201</text>
        </g>

        <!-- Rotary Kiln RK-201 (22m x 1.6m) -->
        <g class="equipment-group" data-tag="RK-201" transform="translate(300, 280)" style="cursor: pointer;">
          <rect x="0" y="20" width="30" height="120" rx="4" class="equipment-motor" />
          <polygon points="25,45 745,175 745,255 25,125" class="equipment-body" />
          <rect x="180" y="55" width="28" height="95" transform="rotate(10.5 180 55)" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="2" />
          <rect x="540" y="120" width="28" height="95" transform="rotate(10.5 540 120)" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="2" />
          <rect x="165" y="145" width="55" height="35" rx="3" class="equipment-pier" />
          <circle cx="178" cy="145" r="9" fill="var(--text-secondary)" stroke="var(--border-strong)" />
          <circle cx="206" cy="145" r="9" fill="var(--text-secondary)" stroke="var(--border-strong)" />
          <rect x="525" y="210" width="55" height="35" rx="3" class="equipment-pier" />
          <circle cx="538" cy="210" r="9" fill="var(--text-secondary)" stroke="var(--border-strong)" />
          <circle cx="566" cy="210" r="9" fill="var(--text-secondary)" stroke="var(--border-strong)" />
          <rect x="740" y="160" width="30" height="110" rx="4" class="equipment-motor" />
          <text x="380" y="150" class="equipment-tag-label" font-size="17">RK-201 ROTARY KILN (22m x 1.6m)</text>
          <text x="380" y="172" class="equipment-name-label" font-size="11.5">Reductive Thermal Activation (870°C · Q=-241.6 kW)</text>
        </g>

        <!-- Burner Hood BR-201 -->
        <g class="equipment-group" data-tag="BR-201" transform="translate(1070, 415)" style="cursor: pointer;">
          <polygon points="0,0 50,15 50,55 0,70" class="equipment-motor" />
          <polygon points="0,20 -30,35 0,50" fill="#f97316" class="kiln-flame" />
          <text x="25" y="38" class="equipment-tag-label" font-size="10">BR-201</text>
        </g>

        <!-- Combustion Air Fan M-203 (PIP PIC001 Fan) -->
        <g class="equipment-group" data-tag="M-203" transform="translate(1000, 360)" style="cursor: pointer;">
          ${PipSymbols.use('pip-fan', 0, 0, { scale: 0.65 })}
          <text x="0" y="28" class="equipment-tag-label" font-size="9">M-203</text>
        </g>

        <!-- Air Preheater E-201 (PIP PIC001 Shell & Tube HX) -->
        <g class="equipment-group" data-tag="E-201" transform="translate(1300, 500)" style="cursor: pointer;">
          ${PipSymbols.use('pip-shell-and-tube-heat-exchanger', 0, 0, { scale: 0.72 })}
          <text x="0" y="28" class="equipment-tag-label" font-size="9">E-201 Preheater</text>
        </g>

        <!-- Water-Cooled Rotary Cooler CL-201 -->
        <g class="equipment-group" data-tag="CL-201" transform="translate(760, 600)" style="cursor: pointer;">
          <rect x="0" y="0" width="220" height="70" rx="6" class="equipment-body" />
          <line x1="15" y1="20" x2="205" y2="20" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="6,4" />
          <line x1="15" y1="50" x2="205" y2="50" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="6,4" />
          <circle cx="45" cy="74" r="6" fill="var(--text-secondary)" />
          <circle cx="175" cy="74" r="6" fill="var(--text-secondary)" />
          <text x="110" y="35" class="equipment-tag-label" font-size="14">CL-201 ROTARY COOLER</text>
          <text x="110" y="55" class="equipment-name-label" font-size="9.5">870°C &rarr; 32°C · Q=-144.7 kW</text>
        </g>

        <!-- Enclosed Conveyor CV-201 -->
        <g class="equipment-group" data-tag="CV-201" transform="translate(380, 670)" style="cursor: pointer;">
          <rect x="0" y="10" width="180" height="20" rx="3" class="equipment-body" />
          <circle cx="15" cy="20" r="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <circle cx="165" cy="20" r="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <text x="90" y="24" class="equipment-tag-label" font-size="11">CV-201 Conveyor</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'TIC-201', x: 1000, y: 295, type: 'sis', pvText: '870.0 °C', connectPath: 'M 1000 315 L 1000 440' })}
        ${PipSymbols.renderInstrument({ tag: 'TIC-202', x: 385, y: 95, type: 'dcs', pvText: '870.0 °C', connectPath: 'M 385 115 L 385 148' })}
        ${PipSymbols.renderInstrument({ tag: 'PIC-201', x: 585, y: 95, type: 'dcs', pvText: '-20.4 Pa', connectPath: 'M 585 115 L 585 160' })}
        ${PipSymbols.renderInstrument({ tag: 'FIC-202', x: 1365, y: 345, type: 'dcs', pvText: '471.7 kg/h', connectPath: 'M 1365 365 L 1365 415 M 1345 345 L 1300 345 L 1300 416' })}
      </g>

      <!-- INTERLOCKS & SIS LAYER -->
      <g class="layer-interlocks" style="display: ${this.layers.interlocks ? 'inline' : 'none'};">
        <path d="M 1020 295 L 1230 295 L 1230 410" fill="none" stroke="var(--color-rose)" stroke-width="1.8" stroke-dasharray="6,4" />
        ${PipSymbols.renderInterlockDiamond(1130, 295, 'I-02', 'BMS FLAME FAIL -> CLOSE SDV-201', { captionDy: -20 })}
      </g>
    `;
  }

  // =========================================================================
  // AREA 300: OFF-GAS CLEANING (ISO 10628-2)
  // Blueprint: P&ID/Area300.pdf
  // =========================================================================
  renderArea300() {
    return `
      <!-- PIPING LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 8"-SS150-EXG-3001 (S301): Exhaust Gas Inlet from Area 200 -->
        <path d="M 150 240 L 160 240" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("301")} stroke-width="4" />
        ${PipSymbols.renderOffPageConnector(150, 240, { direction: 'left', line1: 'FROM AREA 200', line2: 'DWG PAC-PID-200', targetArea: 200 })}
        <text x="90" y="216" fill="var(--text-tertiary)" font-size="9.5" font-family="var(--font-mono)" text-anchor="middle">12"-SS150-EXG-3001</text>

        <!-- 2"-CS150-CND-3012: E-301 / CL-301 Condensate Drain (CONDENSA 153.2 kg/h) -->
        <path d="M 195 300 L 195 365 L 250 365" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3012")} stroke-width="3" />
        ${PipSymbols.use('pip-drain', 228, 365, { scale: 0.40 })}
        <text x="195" y="388" fill="var(--text-tertiary)" font-size="8.5" font-family="var(--font-mono)" text-anchor="middle">2"-CS150-CND-3012 (153.2 kg/h)</text>
        ${this.renderStreamBadge("3012", 195, 336)}

        <!-- 8"-SS150-EXG-3002 (S302): Cooled Gas to Cyclone CY-301 -->
        <path d="M 230 240 L 380 240" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("302")} stroke-width="4" />
        ${PipSymbols.use('pip-thermowell', 270, 240, { scale: 0.44, label: 'TW-301', labelDx: 0, labelDy: 24 })}
        <text x="275" y="220" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3002</text>
        ${this.renderStreamBadge("302", 330, 240)}

        <!-- 8"-SS150-EXG-3003 (S303): Cyclone Vortex Gas to Baghouse BH-301 -->
        <path d="M 440 200 L 440 140 L 680 140 L 680 180" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("303")} stroke-width="4" />
        <text x="480" y="130" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3003</text>
        ${this.renderStreamBadge("303", 560, 140)}

        <!-- 4"-CS150-DST-3008 (S304): Cyclone Knockout Dust from RL-302 -->
        <path d="M 440 370 L 440 480 L 760 480" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("304")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="450" y="470" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">4"-CS150-DST-3008</text>
        ${this.renderStreamBadge("304", 560, 480)}

        <!-- 1"-CS150-IA-3015: Instrument Air to Baghouse BH-301 -->
        <path d="M 750 80 L 750 180" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3015")} stroke-width="2.5" stroke-dasharray="4,2" />
        ${PipSymbols.use('pip-gate-valve', 750, 96, { scale: 0.34, rotate: 90 })}
        <text x="762" y="96" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS150-IA-3015</text>
        ${this.renderStreamBadge("3015", 750, 148)}

        <!-- 8"-SS150-EXG-3005 (S305): Baghouse Clean Gas to ID Fan FN-301 -->
        <path d="M 820 220 L 980 220 L 980 265" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("305")} stroke-width="4" />
        ${PipSymbols.use('pip-butterfly-valve', 940, 220, { scale: 0.44, label: 'DMP-301', labelDx: 0, labelDy: -18 })}
        <text x="830" y="208" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3005</text>
        ${this.renderStreamBadge("305", 875, 220)}

        <!-- 4"-CS150-DST-3009 (S306): Baghouse Dust from RL-301 to Recycle Line -->
        <path d="M 750 370 L 750 480 L 150 480" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("306")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="200" y="468" fill="var(--text-cyan)" font-size="9.5" font-weight="700" font-family="var(--font-mono)">4"-CS150-DST-3009 (S306)</text>
        ${this.renderStreamBadge("306", 640, 480)}
        ${PipSymbols.renderOffPageConnector(150, 480, { direction: 'left', line1: 'DUST RECYCLE', line2: 'TO AREA 200', targetArea: 200 })}

        <!-- 8"-SS150-EXG-3006 (S307): ID Fan Discharge Gas to Wet Scrubber SC-301 -->
        <path d="M 1030 270 L 1140 270" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("307")} stroke-width="4" />
        ${PipSymbols.use('pip-butterfly-valve', 1070, 270, { scale: 0.42, label: 'DMP-302', labelDx: 0, labelDy: -18 })}
        ${this.renderStreamBadge("307", 1110, 270)}

        <!-- 2"-CS150-PW-3013: Scrubber Fresh Water Supply -->
        <path d="M 1200 80 L 1200 180" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3013")} stroke-width="3" />
        ${PipSymbols.use('pip-gate-valve', 1200, 128, { scale: 0.40, rotate: 90, label: 'HV-301', labelDx: -36, labelDy: 4 })}
        <text x="1212" y="100" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-PW-3013</text>
        ${this.renderStreamBadge("3013", 1200, 152)}

        <!-- 2"-CS150-PW-3014: Scrubber Effluent Bleed Line -->
        <path d="M 1200 370 L 1200 440 L 1440 440" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3014")} stroke-width="3" />
        ${PipSymbols.use('pip-drain', 1235, 440, { scale: 0.40 })}
        <text x="1265" y="428" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-EFF-3014</text>
        ${this.renderStreamBadge("3014", 1310, 440)}
        ${PipSymbols.renderOffPageConnector(1440, 440, { direction: 'right', line1: 'TO ETP COMPLEX', line2: 'EFFLUENT' })}

        <!-- 8"-SS150-EXG-3007 (S308): Demisted Gas to Stack ST-301 -->
        <path d="M 1260 220 L 1360 220 L 1360 140" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("308")} stroke-width="4" />
        ${PipSymbols.use('pip-spectacle-blind', 1295, 220, { scale: 0.44 })}
        <text x="1262" y="198" fill="var(--text-tertiary)" font-size="8.5" font-family="var(--font-mono)">8"-SS150-EXG-3007</text>
        ${this.renderStreamBadge("308", 1332, 220)}

        <!-- S310: Stack Clean Exhaust to Atmosphere -->
        <path d="M 1375 60 L 1375 30" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("310")} stroke-width="4" />
        <text x="1392" y="46" fill="var(--text-cyan)" font-size="10.5" font-weight="700">S310 Clean Emission</text>
        ${this.renderStreamBadge("310", 1430, 62)}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- Evaporative Gas Cooler CL-301 -->
        <g class="equipment-group" data-tag="CL-301" transform="translate(160, 210)" style="cursor: pointer;">
          <rect x="0" y="0" width="70" height="90" rx="4" class="equipment-body" />
          <line x1="20" y1="10" x2="20" y2="80" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="3,2" />
          <line x1="50" y1="10" x2="50" y2="80" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="3,2" />
          <text x="35" y="45" class="equipment-tag-label" font-size="12">CL-301</text>
          <text x="35" y="62" class="equipment-name-label" font-size="7.2">870→30°C</text>
          <text x="35" y="74" class="equipment-name-label" font-size="6.8">Q=-444.8 kW</text>
        </g>

        <!-- Dust Cyclone CY-301 with Rotary Airlock RL-302 -->
        <g class="equipment-group" data-tag="CY-301" transform="translate(380, 200)" style="cursor: pointer;">
          <rect x="0" y="20" width="120" height="80" class="equipment-body" />
          <polygon points="0,100 120,100 75,170 45,170" class="equipment-body" />
          <!-- RL-302 Rotary Airlock Valve -->
          <circle cx="60" cy="185" r="14" class="equipment-motor" />
          <line x1="50" y1="185" x2="70" y2="185" stroke="var(--text-secondary)" stroke-width="2" />
          <line x1="60" y1="175" x2="60" y2="195" stroke="var(--text-secondary)" stroke-width="2" />
          <text x="60" y="55" class="equipment-tag-label" font-size="14">CY-301</text>
          <text x="60" y="75" class="equipment-name-label" font-size="9">Cyclone & RL-302</text>
        </g>

        <!-- Pulse-Jet Baghouse Filter BH-301 with RL-301 -->
        <g class="equipment-group" data-tag="BH-301" transform="translate(680, 180)" style="cursor: pointer;">
          <rect x="0" y="0" width="140" height="120" class="equipment-body" />
          <polygon points="0,120 140,120 85,190 55,190" class="equipment-body" />
          ${[25, 55, 85, 115].map(x => `
            <line x1="${x}" y1="15" x2="${x}" y2="105" stroke="var(--text-tertiary)" stroke-width="4" stroke-dasharray="4,2" />
          `).join('')}
          <!-- RL-301 Rotary Airlock Valve -->
          <circle cx="70" cy="205" r="14" class="equipment-motor" />
          <line x1="60" y1="205" x2="80" y2="205" stroke="var(--text-secondary)" stroke-width="2" />
          <line x1="70" y1="195" x2="70" y2="215" stroke="var(--text-secondary)" stroke-width="2" />
          <text x="70" y="65" class="equipment-tag-label" font-size="14">BH-301</text>
          <text x="70" y="85" class="equipment-name-label" font-size="9">Baghouse & RL-301</text>
        </g>

        <!-- Induced Draft (ID) Fan FN-301 (PIP PIC001 Fan) -->
        <g class="equipment-group" data-tag="FN-301" transform="translate(1005, 270)" style="cursor: pointer;">
          ${PipSymbols.use('pip-fan', 0, 0, { scale: 0.92 })}
          <text x="0" y="34" class="equipment-tag-label" font-size="10">FN-301 (ID Fan)</text>
        </g>

        <!-- Packed Bed Wet Scrubber SC-301 -->
        <g class="equipment-group" data-tag="SC-301" transform="translate(1140, 180)" style="cursor: pointer;">
          <path d="M 0 25 C 0 10, 120 10, 120 25" class="equipment-dished-head" />
          <rect x="0" y="25" width="120" height="150" class="equipment-body" />
          <path d="M 0 175 C 0 190, 120 190, 120 175" class="equipment-dished-head" />
          <rect x="15" y="70" width="90" height="60" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-dasharray="3,3" />
          ${PipSymbols.use('pip-level-gauge', -22, 130, { scale: 0.52 })}
          <text x="60" y="95" class="equipment-tag-label" font-size="13">SC-301</text>
          <text x="60" y="115" class="equipment-name-label" font-size="9">Packed Scrubber</text>
        </g>

        <!-- Exhaust Stack ST-301 -->
        <g class="equipment-group" data-tag="ST-301" transform="translate(1360, 60)" style="cursor: pointer;">
          <polygon points="12,10 38,10 48,210 2,210" class="equipment-body" />
          <rect x="8" y="7" width="34" height="6" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <circle cx="28" cy="90" r="4" fill="var(--color-cyan)" />
          <text x="25" y="130" class="equipment-tag-label" font-size="12" transform="rotate(-90 25 130)">ST-301 STACK</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'TT-301', x: 270, y: 150, type: 'field', connectPath: 'M 270 170 L 270 228' })}
        ${PipSymbols.renderInstrument({ tag: 'PDIC-301', x: 750, y: 110, type: 'dcs', pvText: '250 Pa', connectPath: 'M 730 110 L 680 110 L 680 180' })}
        ${PipSymbols.renderInstrument({ tag: 'AIT-301', x: 1470, y: 120, type: 'sis', pvText: '8.2 mg/Nm³', connectPath: 'M 1450 120 L 1396 120' })}
      </g>

      <!-- INTERLOCKS & SIS LAYER -->
      <g class="layer-interlocks" style="display: ${this.layers.interlocks ? 'inline' : 'none'};">
        <path d="M 1470 140 L 1470 330 L 1030 330" fill="none" stroke="var(--color-rose)" stroke-width="1.8" stroke-dasharray="6,4" />
        ${PipSymbols.renderInterlockDiamond(1470, 290, 'I-03', 'PM > 50 mg/Nm³', { captionDy: 24 })}
      </g>
    `;
  }

  // =========================================================================
  // AREA 400: DRY MAGNETIC BENEFICIATION (ISO 10628-2)
  // Blueprint: P&ID/Area400.pdf & CAD
  // =========================================================================
  renderArea400() {
    return `
      <!-- PIPING LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 6"-CS150-CB-4001 (S401): Calcined Ore from Area 200/300 into MS-401 -->
        <path d="M 150 200 L 380 200" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("401")} stroke-width="5" />
        ${PipSymbols.renderOffPageConnector(150, 200, { direction: 'left', line1: 'FROM AREA 200', line2: 'DWG PAC-PID-200', targetArea: 200 })}
        <text x="165" y="185" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-CB-4001</text>
        ${this.renderStreamBadge("401", 280, 200)}

        <!-- 6"-CS150 Flanged-CB-4002 (S402): Cleaned Non-Mag Bauxite to Conveyor CV-402 -->
        <path d="M 460 330 L 460 420" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("402")} stroke-width="5" />
        <text x="470" y="380" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">6"-CS150 Flanged-CB-4002</text>
        ${this.renderStreamBadge("402", 460, 360)}

        <!-- 6"-CS150-MAG-4003 (S404): Magnetite Waste Line to Conveyor CV-401 -->
        <path d="M 540 250 L 760 250 L 760 360" class="pipeline pipe-magnetite interactive-stream" ${this.getStreamTooltipAttrs("404")} stroke-width="4" />
        <text x="590" y="240" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-MAG-4003</text>
        ${this.renderStreamBadge("404", 650, 250)}

        <!-- 6"-CS150-MAG-4004 (S404B): Magnetite Conveyor CV-401 Discharge into Silo BN-401 -->
        <path d="M 880 390 L 1080 390 L 1080 440" class="pipeline pipe-magnetite interactive-stream" ${this.getStreamTooltipAttrs("404B")} stroke-width="4" />
        <text x="910" y="380" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-MAG-4004 &rarr; Silo</text>
        ${this.renderStreamBadge("404B", 980, 390)}

        <!-- 6"-CS150-CB-4006 (S403): Beneficiated Non-Mag Ore Conveyor CV-402 Discharge to Area 500 -->
        <path d="M 520 450 L 520 580 L 1450 580" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("403")} stroke-width="5" />
        <text x="640" y="566" fill="var(--text-cyan)" font-size="10.5" font-weight="700" font-family="var(--font-mono)">6"-CS150-CB-4006 (S403)</text>
        ${this.renderStreamBadge("403", 820, 580)}
        ${PipSymbols.renderOffPageConnector(1450, 580, { direction: 'right', line1: 'TO AREA 500', line2: 'DWG PAC-PID-500', targetArea: 500 })}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- Dry Permanent Magnet Drum Separator MS-401 -->
        <g class="equipment-group" data-tag="MS-401" transform="translate(380, 160)" style="cursor: pointer;">
          <rect x="0" y="0" width="220" height="190" rx="6" class="equipment-body" stroke-dasharray="6,4" />
          <circle cx="100" cy="90" r="70" class="equipment-body" stroke-width="2.5" />
          <path d="M 100 90 L 100 25 A 65 65 0 0 1 165 90 Z" fill="rgba(239, 68, 68, 0.25)" stroke="#ef4444" stroke-width="3" />
          <text x="125" y="65" fill="#ef4444" font-size="10" font-weight="800">0.85 T</text>
          <polygon points="100,160 105,130 115,160" fill="var(--text-secondary)" stroke="var(--border-strong)" />
          <rect x="175" y="75" width="24" height="28" rx="2" class="equipment-motor" />
          <text x="100" y="98" class="equipment-tag-label" font-size="14">MS-401</text>
          <text x="100" y="118" class="equipment-name-label" font-size="8.8">0.85 T · Q=0.0 kW</text>
        </g>

        <!-- Clean Bauxite Screw Conveyor CV-402 -->
        <g class="equipment-group" data-tag="CV-402" transform="translate(380, 420)" style="cursor: pointer;">
          <rect x="0" y="0" width="160" height="30" rx="3" class="equipment-body" />
          <line x1="10" y1="15" x2="150" y2="15" stroke="var(--text-secondary)" stroke-width="2" stroke-dasharray="4,2" />
          <text x="80" y="19" class="equipment-tag-label" font-size="10">CV-402 (Clean Ore)</text>
        </g>

        <!-- Magnetite Waste Screw Conveyor CV-401 -->
        <g class="equipment-group" data-tag="CV-401" transform="translate(740, 360)" style="cursor: pointer;">
          <rect x="0" y="0" width="160" height="30" rx="3" class="equipment-body" />
          <line x1="10" y1="15" x2="150" y2="15" stroke="var(--text-secondary)" stroke-width="2" stroke-dasharray="4,2" />
          <text x="80" y="19" class="equipment-tag-label" font-size="10">CV-401 (Magnetite)</text>
        </g>

        <!-- Product Storage Bin BN-401 (Magnetite Fe3O4 Silo) -->
        <g class="equipment-group" data-tag="BN-401" transform="translate(1020, 430)" style="cursor: pointer;">
          <path d="M 0 25 C 0 10, 140 10, 140 25" class="equipment-dished-head" />
          <rect x="0" y="25" width="140" height="110" class="equipment-body" />
          <polygon points="0,135 140,135 90,210 50,210" class="equipment-body" />
          <rect x="45" y="210" width="50" height="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          ${PipSymbols.use('pip-vent', 70, 0, { scale: 0.40, label: 'VENT', labelDx: 0, labelDy: -16 })}
          ${PipSymbols.use('pip-hand-operated-valve', 70, 232, { scale: 0.44, rotate: 90, label: 'HV-401', labelDx: -38, labelDy: 4 })}
          <text x="70" y="70" class="equipment-tag-label" font-size="14">BN-401</text>
          <text x="70" y="90" class="equipment-name-label" font-size="9">Magnetite Byproduct Silo</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'SIC-401', x: 320, y: 120, type: 'dcs', connectPath: 'M 340 120 L 420 120 L 420 160' })}
        ${PipSymbols.renderInstrument({ tag: 'LT-402', x: 1230, y: 440, type: 'field', connectPath: 'M 1210 440 L 1160 440' })}
        ${PipSymbols.renderInstrument({ tag: 'WIC-401', x: 1230, y: 650, type: 'dcs', pvText: '53.3 kg/h', connectPath: 'M 1210 650 L 1110 650' })}
      </g>
    `;
  }

  // =========================================================================
  // AREA 500: WET MILLING & CLASSIFICATION (ISO 10628-2)
  // Blueprint: P&ID/Area500.pdf
  // =========================================================================
  renderArea500() {
    return `
      <!-- PIPING LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 4"-CS150-CBA-5001 (S501): Calcined Bauxite Inlet from Area 400 -->
        <path d="M 150 220 L 160 220" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("501")} stroke-width="4.5" />
        ${PipSymbols.renderOffPageConnector(150, 220, { direction: 'left', line1: 'FROM AREA 400', line2: 'DWG PAC-PID-400', targetArea: 400 })}
        <text x="90" y="196" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)" text-anchor="middle">4"-CS150-CBA-5001</text>

        <!-- 4"-CS150-CBA-5002 (S501B): Bin BN-501 to Weigh Feeder FD-501 -->
        <path d="M 210 320 L 290 320" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("501B")} stroke-width="4.5" />
        <text x="215" y="308" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">4"-CS150-CBA-5002</text>
        ${this.renderStreamBadge("501B", 250, 320)}

        <!-- 4"-CS150-CBA-5003 (S501C): Feeder FD-501 into Top of Slurry Mixing Tank TK-501 -->
        <path d="M 370 320 L 450 320 L 450 265 L 555 265 L 555 288" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("501C")} stroke-width="4.5" />
        <text x="380" y="308" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">4"-CS150-CBA-5003</text>
        ${this.renderStreamBadge("501C", 415, 320)}

        <!-- 2"-CS150-PW-5004 (S502): Process Water Supply via 500-CV-501 into Top of TK-501 -->
        <path d="M 645 110 L 645 285" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("502")} stroke-width="3.5" />
        ${PipSymbols.use('pip-gate-valve', 645, 130, { scale: 0.36, rotate: 90 })}
        ${PipSymbols.use('pip-orifice-plate', 645, 158, { scale: 0.38, rotate: 90 })}
        ${PipSymbols.use('pip-control-valve', 645, 200, { scale: 0.48, rotate: 90, cls: 'pip-control', label: '500-CV-501', labelDx: 48, labelDy: 4 })}
        ${PipSymbols.use('pip-gate-valve', 645, 240, { scale: 0.36, rotate: 90 })}
        <text x="665" y="128" fill="var(--text-tertiary)" font-size="9.5" font-family="var(--font-mono)">2"-CS150-PW-5004</text>
        ${this.renderStreamBadge("502", 595, 165)}

        <!-- 2"-SS150-SLR-5005 (S503): Slurry Mixing Tank TK-501 Bottom Suction Manifold to P-501 / P-502 -->
        <path d="M 600 470 L 600 570 L 850 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("503")} stroke-width="4" />
        <path d="M 790 570 L 790 660 L 850 660" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("503")} stroke-width="3" stroke-dasharray="5,3" />
        <text x="635" y="558" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">2"-SS150-SLR-5005 (5D Sweeps)</text>
        ${this.renderStreamBadge("503", 710, 570)}

        <!-- Seal Flush Water Tie-in (Tungsten Carbide Mechanical Seals) -->
        <path d="M 875 510 L 875 548" class="pipeline pipe-process-water" stroke-width="2" stroke-dasharray="3,2" />
        <text x="892" y="520" fill="var(--text-tertiary)" font-size="8" font-family="var(--font-mono)">Flush Water (WC Seal)</text>

        <!-- 2"-SS150-SLR-5006 (S504): P-501 / P-502 Discharge Manifold to Hydrocyclone HC-501 -->
        <path d="M 902 560 L 1140 560 L 1140 270 L 1185 270" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("504")} stroke-width="4" />
        <path d="M 902 650 L 990 650 L 990 560" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("504")} stroke-width="3" stroke-dasharray="5,3" />
        ${PipSymbols.use('pip-magnetic-flow-meter', 1085, 560, { scale: 0.48, label: 'FE-504', labelDx: 0, labelDy: -22 })}
        <text x="995" y="546" fill="var(--text-tertiary)" font-size="9.5" font-family="var(--font-mono)">2"-SS150-SLR-5006</text>
        ${this.renderStreamBadge("504", 1020, 560)}

        <!-- 2"-SS150-SLR-5009 (S506): Hydrocyclone HC-501 Top Overflow to Area 600 Leaching -->
        <path d="M 1220 200 L 1220 125 L 1450 125" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("506")} stroke-width="4.5" />
        ${PipSymbols.use('pip-sight-glass', 1295, 125, { scale: 0.44, label: 'FG-506', labelDx: 0, labelDy: -20 })}
        <text x="1235" y="102" fill="var(--text-cyan)" font-size="10.5" font-weight="700" font-family="var(--font-mono)">2"-SS150-SLR-5009 (S506)</text>
        ${this.renderStreamBadge("506", 1365, 125)}
        ${PipSymbols.renderOffPageConnector(1450, 125, { direction: 'right', line1: 'TO AREA 600', line2: 'DWG PAC-PID-600', targetArea: 600 })}

        <!-- 2"-SS150-SLR-5007 (S507): Hydrocyclone HC-501 Bottom Underflow to Wet Grinding Mill ML-501 -->
        <path d="M 1220 350 L 1220 420 L 1060 420" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("507")} stroke-width="3.5" stroke-dasharray="5,3" />
        <text x="1080" y="410" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-SS150-SLR-5007</text>
        ${this.renderStreamBadge("507", 1150, 420)}

        <!-- 2"-SS150-SLR-5008 (S505): Wet Grinding Mill ML-501 Discharge Recycle to Side of TK-501 -->
        <path d="M 760 420 L 680 420" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("505")} stroke-width="4" />
        <text x="685" y="408" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-SS150-SLR-5008</text>
        ${this.renderStreamBadge("505", 720, 420)}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- Feed Bin BN-501 -->
        <g class="equipment-group" data-tag="BN-501" transform="translate(130, 200)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 80 5, 80 15" class="equipment-dished-head" />
          <rect x="0" y="15" width="80" height="70" class="equipment-body" />
          <polygon points="0,85 80,85 55,130 25,130" class="equipment-body" />
          <text x="40" y="55" class="equipment-tag-label" font-size="12">BN-501</text>
        </g>

        <!-- Weigh Feeder FD-501 -->
        <g class="equipment-group" data-tag="FD-501" transform="translate(290, 300)" style="cursor: pointer;">
          <rect x="0" y="10" width="80" height="20" class="equipment-body" />
          <circle cx="10" cy="20" r="8" fill="var(--bg-surface-3)" />
          <circle cx="70" cy="20" r="8" fill="var(--bg-surface-3)" />
          <text x="40" y="24" class="equipment-tag-label" font-size="9">FD-501</text>
        </g>

        <!-- Slurry Mixing Tank TK-501 -->
        <g class="equipment-group" data-tag="TK-501" transform="translate(520, 270)" style="cursor: pointer;">
          <path d="M 0 25 C 0 10, 160 10, 160 25" class="equipment-dished-head" />
          <rect x="0" y="25" width="160" height="160" class="equipment-body" />
          <path d="M 0 185 C 0 205, 160 205, 160 185" class="equipment-dished-head" />
          <rect x="65" y="-12" width="30" height="24" rx="2" class="equipment-motor" />
          <line x1="80" y1="12" x2="80" y2="175" class="equipment-shaft" />
          <line x1="45" y1="110" x2="115" y2="110" class="equipment-impeller" stroke-width="3" />
          <line x1="45" y1="165" x2="115" y2="165" class="equipment-impeller" stroke-width="3" />
          ${PipSymbols.use('pip-vent', 22, 0, { scale: 0.36 })}
          ${PipSymbols.use('pip-level-gauge', -22, 120, { scale: 0.50 })}
          ${PipSymbols.use('pip-drain', 22, 206, { scale: 0.36 })}
          <text x="80" y="90" class="equipment-tag-label" font-size="14">TK-501</text>
          <text x="80" y="108" class="equipment-name-label" font-size="9">Slurry Mixing Tank</text>
        </g>

        <!-- Wet Grinding Mill ML-501 (ISO 10628 5.1.4) -->
        <g class="equipment-group" data-tag="ML-501" transform="translate(760, 350)" style="cursor: pointer;">
          <polygon points="0,60 40,30 40,110 0,80" class="equipment-body" />
          <rect x="40" y="15" width="220" height="110" rx="4" class="equipment-body" />
          <rect x="130" y="10" width="16" height="120" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-dasharray="3,2" />
          <polygon points="260,30 300,60 300,80 260,110" class="equipment-body" />
          <text x="150" y="70" class="equipment-tag-label" font-size="15">ML-501</text>
          <text x="150" y="90" class="equipment-name-label" font-size="9.2">Wet Grinding Mill · W=+0.26 kW</text>
        </g>

        <!-- Centrifugal Slurry Pump P-501 (Duty) & P-502 (Installed Standby) - PIP PIC001 Assemblies -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-501', name: 'Duty Slurry Pump', x: 878, y: 568, scale: 0.72, showHookup: true, valveType: 'diaphragm', piTag: 'PI-501' })}
        ${PipSymbols.renderPumpAssembly({ tag: 'P-502', name: 'Standby Pump', x: 878, y: 658, scale: 0.72, isStandby: true, showHookup: true, valveType: 'diaphragm', piTag: 'PI-502' })}

        <!-- Hydrocyclone Classifier HC-501 -->
        <g class="equipment-group" data-tag="HC-501" transform="translate(1170, 200)" style="cursor: pointer;">
          <rect x="15" y="20" width="70" height="40" class="equipment-body" />
          <polygon points="15,60 85,60 58,150 42,150" class="equipment-body" />
          <rect x="42" y="0" width="16" height="45" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="2" />
          <text x="50" y="75" class="equipment-tag-label" font-size="12">HC-501</text>
          <text x="50" y="93" class="equipment-name-label" font-size="8">D80 = 163 &mu;m</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'DIC-501', x: 1320, y: 205, type: 'dcs', pvText: '1.34 g/cm³', connectPath: 'M 1300 205 L 1220 205' })}
        ${PipSymbols.renderInstrument({ tag: 'LIC-501', x: 735, y: 220, type: 'dcs', pvText: '62.4 %', connectPath: 'M 715 220 L 668 220 L 668 200' })}
        ${PipSymbols.renderInstrument({ tag: 'SIC-501', x: 770, y: 495, type: 'dcs', pvText: '1450 rpm', connectPath: 'M 790 495 L 855 545' })}
      </g>
    `;
  }

  // =========================================================================
  // AREA 600: ACID DIGESTION & FILTRATION (ISO 10628-2)
  // Blueprint: P&ID/Area600.pdf
  // =========================================================================
  renderArea600() {
    return `
      <!-- PIPING LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 1"-CS150-SL-6001 (S601A): Slurry Feed Line into R-601 Top -->
        <path d="M 150 220 L 380 220 L 380 275" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("601A")} stroke-width="4.5" />
        ${PipSymbols.renderOffPageConnector(150, 220, { direction: 'left', line1: 'FROM AREA 500', line2: 'DWG PAC-PID-500', targetArea: 500 })}
        ${PipSymbols.use('pip-magnetic-flow-meter', 210, 220, { scale: 0.44, label: 'FE-601', labelDx: 0, labelDy: 24 })}
        ${PipSymbols.use('pip-control-valve', 278, 220, { scale: 0.48, cls: 'pip-control', label: 'FV-601', labelDx: 0, labelDy: -22 })}
        ${PipSymbols.use('pip-diaphragm-valve', 332, 220, { scale: 0.40 })}
        <text x="200" y="198" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS150-SL-6001</text>
        ${this.renderStreamBadge("601A", 168, 250)}

        <!-- 1"-CPVC-FRP-HCl-6002 (S601): HCl Feed Line from TK-601 via P-601 into R-601 -->
        <path d="M 170 540 L 235 540" class="pipeline pipe-hcl-acid interactive-stream" ${this.getStreamTooltipAttrs("601")} stroke-width="4" />
        <path d="M 280 540 L 340 540 L 340 275" class="pipeline pipe-hcl-acid interactive-stream" ${this.getStreamTooltipAttrs("601")} stroke-width="4" />
        ${PipSymbols.use('pip-magnetic-flow-meter', 340, 495, { scale: 0.42, rotate: 90, label: 'FE-602', labelDx: -38, labelDy: 4 })}
        ${PipSymbols.use('pip-control-valve', 340, 438, { scale: 0.46, rotate: 90, cls: 'pip-control', label: 'FV-602', labelDx: -38, labelDy: 4 })}
        ${PipSymbols.use('pip-shutdown-valve', 340, 382, { scale: 0.46, rotate: 90, cls: 'pip-safety', label: 'SDV-601', labelDx: -42, labelDy: 4 })}
        ${PipSymbols.use('pip-sight-glass', 340, 326, { scale: 0.40, rotate: 90 })}
        <text x="200" y="592" fill="var(--text-tertiary)" font-size="9.5" font-family="var(--font-mono)">1"-CPVC-FRP-HCl-6002</text>
        ${this.renderStreamBadge("601", 205, 515)}

        <!-- 1"-CS-RL-SL-6003 (S602): Leaching Slurry Transfer from R-601 to R-602 -->
        <path d="M 455 450 L 455 570 L 580 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("602")} stroke-width="4" />
        <path d="M 630 570 L 690 570 L 690 275" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("602")} stroke-width="4" />
        <text x="485" y="558" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS-RL-SL-6003</text>
        ${this.renderStreamBadge("602", 520, 570)}

        <!-- 1"-CS-RL-PLP-6004 (S605): Leached Pulp from R-602 via P-603 to FP-601 -->
        <path d="M 805 450 L 805 570 L 930 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("605")} stroke-width="4" />
        <path d="M 980 570 L 1040 570 L 1040 340 L 1080 340" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("605")} stroke-width="4" />
        <text x="825" y="558" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS-RL-PLP-6004</text>
        ${this.renderStreamBadge("605", 865, 570)}

        <!-- Cake Discharge (S607): Silica Cake into Residue Silo BN-601 -->
        <path d="M 1140 370 L 1140 560" class="pipeline pipe-silica interactive-stream" ${this.getStreamTooltipAttrs("607")} stroke-width="4" stroke-dasharray="5,3" />
        <text x="1152" y="470" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">Silica Cake Chute</text>
        ${this.renderStreamBadge("607", 1140, 430)}

        <!-- 1"-FRP-PLP-6005 (S606): Filtrate Line from FP-601 to P-604 & Tank TK-602 -->
        <path d="M 1200 340 L 1265 340 L 1265 440" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606")} stroke-width="4" />
        <path d="M 1300 440 L 1380 440" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606")} stroke-width="4" />
        ${PipSymbols.use('pip-sight-glass', 1235, 340, { scale: 0.40 })}
        <text x="1206" y="318" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-FRP-PLP-6005</text>
        ${this.renderStreamBadge("606", 1235, 368)}

        <!-- 1"-FRP-AlCl3-6006 (S606B): Aluminum Chloride Solution Line to Area 700 -->
        <path d="M 1420 465 L 1420 620 L 1450 620" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606B")} stroke-width="4" />
        ${PipSymbols.use('pip-control-valve', 1420, 520, { scale: 0.46, rotate: 90, cls: 'pip-control', label: 'LV-607', labelDx: -38, labelDy: 4 })}
        ${PipSymbols.use('pip-gate-valve', 1420, 575, { scale: 0.38, rotate: 90 })}
        <text x="1310" y="642" fill="var(--text-cyan)" font-size="9.5" font-weight="700" font-family="var(--font-mono)">1"-FRP-AlCl3-6006 (S606B)</text>
        ${this.renderStreamBadge("606B", 1365, 620)}
        ${PipSymbols.renderOffPageConnector(1450, 620, { direction: 'right', line1: 'TO AREA 700', line2: 'DWG PAC-PID-700', targetArea: 700 })}

        <!-- 3"-INC-AG-6007: Acid Gas Vent Header into Scrubber SC-601 -->
        <path d="M 415 280 L 415 130 L 580 130" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("6007")} stroke-width="3" stroke-dasharray="4,2" />
        <path d="M 765 280 L 765 130 L 620 130" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("6007")} stroke-width="3" stroke-dasharray="4,2" />
        ${PipSymbols.use('pip-rupture-disc', 415, 228, { scale: 0.38, rotate: 90, cls: 'pip-safety', label: 'PSE-601', labelDx: -38, labelDy: 4 })}
        ${PipSymbols.use('pip-pressure-safety-valve', 415, 190, { scale: 0.44, cls: 'pip-safety', label: 'PSV-601', labelDx: 42, labelDy: 2 })}
        ${PipSymbols.use('pip-rupture-disc', 765, 228, { scale: 0.38, rotate: 90, cls: 'pip-safety', label: 'PSE-602', labelDx: -38, labelDy: 4 })}
        ${PipSymbols.use('pip-pressure-safety-valve', 765, 190, { scale: 0.44, cls: 'pip-safety', label: 'PSV-602', labelDx: 42, labelDy: 2 })}
        <text x="450" y="118" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">3"-INC-AG-6007 Acid Gas Relief Header</text>
        ${this.renderStreamBadge("6007", 510, 130)}

        <!-- Utility Cooling Water Lines 1 1/2"-CS150-CWS-6008 & CWR-6011 -->
        <path d="M 300 645 L 400 645 L 400 460" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("6008")} stroke-width="2.5" stroke-dasharray="4,2" />
        <path d="M 400 645 L 750 645 L 750 460" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("6008")} stroke-width="2.5" stroke-dasharray="4,2" />
        <path d="M 440 460 L 440 675 L 300 675" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("6011")} stroke-width="2.5" stroke-dasharray="4,2" />
        <text x="305" y="635" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1 1/2"-CS150-CWS-6008</text>
        ${this.renderStreamBadge("6008", 520, 645)}
        <text x="305" y="694" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1 1/2"-CS150-CWR-6011</text>
        ${this.renderStreamBadge("6011", 520, 675)}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- TK-601 32% HCl Storage Tank -->
        <g class="equipment-group" data-tag="TK-601" transform="translate(100, 480)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 70 5, 70 15" stroke="var(--pipe-hcl-acid)" stroke-width="2" fill="var(--bg-surface-0)" />
          <rect x="0" y="15" width="70" height="65" stroke="var(--pipe-hcl-acid)" stroke-width="2" fill="var(--bg-surface-0)" />
          ${PipSymbols.use('pip-vent', 35, -3, { scale: 0.36 })}
          ${PipSymbols.use('pip-level-gauge', -22, 46, { scale: 0.44 })}
          ${PipSymbols.use('pip-drain', 35, 92, { scale: 0.32 })}
          <text x="35" y="45" class="equipment-tag-label" font-size="12">TK-601</text>
          <text x="35" y="65" class="equipment-name-label" font-size="9">HCl Tank (32%)</text>
        </g>

        <!-- P-601 HCl Dosing Pump (PIP PIC001 Assembly) -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-601', x: 258, y: 540, scale: 0.62, showHookup: true, valveType: 'diaphragm' })}

        <!-- R-601 Stage 1 Leach CSTR Reactor -->
        <g class="equipment-group" data-tag="R-601" transform="translate(340, 270)" style="cursor: pointer;">
          <rect x="65" y="0" width="30" height="25" rx="3" class="equipment-motor" />
          <path d="M 0 55 C 0 30, 160 30, 160 55" class="equipment-dished-head" />
          <rect x="0" y="55" width="160" height="150" class="equipment-body" />
          <path d="M 0 205 C 0 230, 160 230, 160 205" class="equipment-dished-head" />
          <path d="M -8 85 L -8 200 C -8 240, 168 240, 168 200 L 168 85" class="equipment-jacket" />
          <line x1="80" y1="35" x2="80" y2="210" class="equipment-shaft" />
          <line x1="40" y1="135" x2="120" y2="135" class="equipment-impeller anim-agitator-spin" stroke-width="3" />
          <line x1="40" y1="195" x2="120" y2="195" class="equipment-impeller anim-agitator-spin" stroke-width="4" />
          <rect x="8" y="90" width="144" height="120" fill="rgba(6, 182, 212, 0.12)" />
          <text x="80" y="115" class="equipment-tag-label" font-size="15">R-601</text>
          <text x="80" y="135" class="equipment-name-label" font-size="9.2">Stage 1 (120°C · Q=+48.9 kW)</text>
        </g>

        <!-- P-602 Slurry Transfer Pump (PIP PIC001 Assembly) -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-602', x: 608, y: 568, scale: 0.62, showHookup: true, valveType: 'diaphragm' })}

        <!-- R-602 Stage 2 Leach CSTR Reactor -->
        <g class="equipment-group" data-tag="R-602" transform="translate(690, 270)" style="cursor: pointer;">
          <rect x="65" y="0" width="30" height="25" rx="3" class="equipment-motor" />
          <path d="M 0 55 C 0 30, 160 30, 160 55" class="equipment-dished-head" />
          <rect x="0" y="55" width="160" height="150" class="equipment-body" />
          <path d="M 0 205 C 0 230, 160 230, 160 205" class="equipment-dished-head" />
          <path d="M -8 85 L -8 200 C -8 240, 168 240, 168 200 L 168 85" class="equipment-jacket" />
          <line x1="80" y1="35" x2="80" y2="210" class="equipment-shaft" />
          <line x1="40" y1="135" x2="120" y2="135" class="equipment-impeller anim-agitator-spin" stroke-width="3" />
          <line x1="40" y1="195" x2="120" y2="195" class="equipment-impeller anim-agitator-spin" stroke-width="4" />
          <rect x="8" y="90" width="144" height="120" fill="rgba(6, 182, 212, 0.12)" />
          <text x="80" y="115" class="equipment-tag-label" font-size="15">R-602</text>
          <text x="80" y="135" class="equipment-name-label" font-size="9.2">Stage 2 (120°C · Q=-24.8 kW)</text>
        </g>

        <!-- P-603 Filter Press Feed Pump (PIP PIC001 Assembly) -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-603', x: 958, y: 568, scale: 0.62, showHookup: true, valveType: 'diaphragm' })}

        <!-- FP-601 Plate & Frame Filter Press -->
        <g class="equipment-group" data-tag="FP-601" transform="translate(1080, 290)" style="cursor: pointer;">
          <rect x="0" y="0" width="120" height="80" class="equipment-body" />
          ${Array.from({ length: 8 }).map((_, i) => `
            <line x1="${16 + i * 12}" y1="8" x2="${16 + i * 12}" y2="72" stroke="var(--border-strong)" stroke-width="2.5" />
          `).join('')}
          <text x="60" y="45" class="equipment-tag-label" font-size="13">FP-601</text>
          <text x="60" y="65" class="equipment-name-label" font-size="9">Filter Press</text>
        </g>

        <!-- BN-601 Solid Residue Silo -->
        <g class="equipment-group" data-tag="BN-601" transform="translate(1090, 560)" style="cursor: pointer;">
          <rect x="0" y="0" width="100" height="70" class="equipment-body" />
          <polygon points="0,70 100,70 65,110 35,110" class="equipment-body" />
          <text x="50" y="38" class="equipment-tag-label" font-size="12">BN-601</text>
          <text x="50" y="58" class="equipment-name-label" font-size="9">Residue Silo</text>
        </g>

        <!-- P-604 Filtrate Pump (PIP PIC001 Assembly) -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-604', x: 1278, y: 440, scale: 0.62, showHookup: true, valveType: 'gate' })}

        <!-- TK-602 Filtrate Storage Tank -->
        <g class="equipment-group" data-tag="TK-602" transform="translate(1380, 360)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 80 5, 80 15" class="equipment-dished-head" />
          <rect x="0" y="15" width="80" height="90" class="equipment-body" />
          ${PipSymbols.use('pip-vent', 40, -2, { scale: 0.36 })}
          ${PipSymbols.use('pip-level-gauge', 100, 62, { scale: 0.44 })}
          <text x="40" y="55" class="equipment-tag-label" font-size="12">TK-602</text>
          <text x="40" y="75" class="equipment-name-label" font-size="9">PLP Filtrate Tank</text>
        </g>

        <!-- SC-601 Acid Gas Scrubber -->
        <g class="equipment-group" data-tag="SC-601" transform="translate(580, 80)" style="cursor: pointer;">
          <rect x="0" y="0" width="50" height="60" rx="3" class="equipment-body" />
          <text x="25" y="34" class="equipment-tag-label" font-size="9">SC-601</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'FFIC-601', x: 255, y: 145, type: 'dcs', pvText: '3.58 ratio', connectPath: 'M 255 165 L 255 205 M 235 145 L 210 145 L 210 202' })}
        ${PipSymbols.renderInstrument({ tag: 'TIC-605', x: 525, y: 240, type: 'sis', pvText: '120.0 °C', connectPath: 'M 505 240 L 460 295' })}
        ${PipSymbols.renderInstrument({ tag: 'PT-602', x: 525, y: 340, type: 'field', pvText: '3.01 bara', connectPath: 'M 505 340 L 495 340' })}
        ${PipSymbols.renderInstrument({ tag: 'LIC-604', x: 525, y: 425, type: 'dcs', pvText: '72.0 %', connectPath: 'M 505 425 L 495 425' })}
        ${PipSymbols.renderInstrument({ tag: 'TIC-606', x: 878, y: 240, type: 'dcs', pvText: '120.0 °C', connectPath: 'M 858 240 L 820 295' })}
        ${PipSymbols.renderInstrument({ tag: 'LIC-607', x: 1510, y: 500, type: 'dcs', pvText: '72.0 %', connectPath: 'M 1490 500 L 1460 445 M 1490 520 L 1440 520' })}
      </g>

      <!-- INTERLOCKS & SIS LAYER -->
      <g class="layer-interlocks" style="display: ${this.layers.interlocks ? 'inline' : 'none'};">
        <path d="M 525 220 L 525 68 L 310 68 L 310 382 L 320 382" fill="none" stroke="var(--color-rose)" stroke-width="2" stroke-dasharray="6,4" />
        ${PipSymbols.renderInterlockDiamond(420, 68, 'I-01', 'SIS TRIP TAHH-605 > 140°C -> CLOSE SDV-601', { captionDy: 24 })}
      </g>
    `;
  }

  // =========================================================================
  // AREA 700: BASIFICATION & PRODUCT STORAGE (ISO 10628-2)
  // Blueprint: P&ID/Area700.pdf
  // =========================================================================
  renderArea700() {
    return `
      <!-- PIPING LAYER -->
      <g class="layer-piping" style="display: ${this.layers.piping ? 'inline' : 'none'};">
        <!-- 2"-PTFE150-PLP-7001 (S701): AlCl3 Solution Feed from Area 600 into TK-701 & R-701 -->
        <path d="M 150 280 L 170 280" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("701")} stroke-width="4" />
        ${PipSymbols.renderOffPageConnector(150, 280, { direction: 'left', line1: 'FROM AREA 600', line2: 'DWG PAC-PID-600', targetArea: 600 })}
        <path d="M 170 320 L 360 320" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("701")} stroke-width="4" />
        ${PipSymbols.use('pip-control-valve', 260, 320, { scale: 0.48, cls: 'pip-control', label: 'CV-702', labelDx: 0, labelDy: -22 })}
        <text x="195" y="346" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PLP-7001</text>
        ${this.renderStreamBadge("701", 316, 320)}

        <!-- 2"-PTFE150-CAA-7002 (S702): Calcium Aluminate Powder Feeder into R-701 -->
        <path d="M 440 180 L 440 280" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("702")} stroke-width="3.5" stroke-dasharray="5,2" />
        <text x="450" y="210" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-CAA-7002</text>
        ${this.renderStreamBadge("702", 440, 230)}

        <!-- 2"-PTFE150-PAC-7004 (S704): Basified Solution from R-701 to Pump P-701 -->
        <path d="M 440 450 L 440 520 L 580 520" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("704")} stroke-width="4" />
        <text x="450" y="510" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7004</text>
        ${this.renderStreamBadge("704", 510, 520)}

        <!-- 2"-PTFE150-PAC-7005 (S705): Pump P-701 Discharge into Filter FP-701 -->
        <path d="M 622 520 L 715 520 L 715 458" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("705")} stroke-width="4" />
        <text x="630" y="505" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7005</text>
        ${this.renderStreamBadge("705", 662, 520)}

        <!-- 2"-PTFE150-PAC-7006 (S706): Filtered PAC into Maturation Vessel R-702 -->
        <path d="M 745 420 L 800 420 L 800 320 L 860 320" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("706")} stroke-width="4" />
        <text x="755" y="408" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7006</text>
        ${this.renderStreamBadge("706", 800, 370)}

        <!-- 2"-PTFE150-PAC-7007 (S707): Aging Tank R-702 to Pump P-702 -->
        <path d="M 945 450 L 945 520 L 1072 520" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("707")} stroke-width="4" />
        <text x="955" y="510" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7007</text>
        ${this.renderStreamBadge("707", 1010, 520)}

        <!-- 2"-PTFE150-PAC-7008 (S708): Pump P-702 to Product Cooler E-701 -->
        <path d="M 1118 520 L 1180 520 L 1180 432" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("708")} stroke-width="4" />
        <text x="1125" y="505" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7008</text>
        ${this.renderStreamBadge("708", 1150, 520)}

        <!-- 2"-PTFE150-PAC-7009 (S709): Cooled PAC into Product Storage TK-702 -->
        <path d="M 1245 420 L 1300 420 L 1300 320 L 1360 320" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("709")} stroke-width="4" />
        ${PipSymbols.use('pip-sight-glass', 1300, 365, { scale: 0.40, rotate: 90 })}
        <text x="1232" y="405" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7009</text>
        ${this.renderStreamBadge("709", 1300, 405)}

        <!-- 2"-PTFE150-PAC-7010 (S710): Tanker Loadout Line from TK-702 -->
        <path d="M 1420 480 L 1420 620 L 1450 620" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("710")} stroke-width="4" />
        ${PipSymbols.use('pip-gate-valve', 1420, 540, { scale: 0.42, rotate: 90, label: 'HV-701', labelDx: -38, labelDy: 4 })}
        ${PipSymbols.use('pip-sight-glass', 1420, 585, { scale: 0.36, rotate: 90 })}
        <text x="1310" y="642" fill="var(--text-cyan)" font-size="9.5" font-weight="700" font-family="var(--font-mono)">2"-PTFE150-PAC-7010 (S710)</text>
        ${this.renderStreamBadge("710", 1365, 620)}
        ${PipSymbols.renderOffPageConnector(1450, 620, { direction: 'right', line1: 'PAC LOADOUT', line2: 'DISPATCH GANTRY' })}

        <!-- Utility Cooling Water Lines to E-701 -->
        <path d="M 1205 320 L 1205 398" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("7010")} stroke-width="2.5" stroke-dasharray="4,2" />
        ${PipSymbols.use('pip-gate-valve', 1205, 345, { scale: 0.32, rotate: 90 })}
        <text x="1216" y="346" fill="var(--text-tertiary)" font-size="8.5" font-family="var(--font-mono)">CWS-7010</text>
        ${this.renderStreamBadge("7010", 1205, 370)}
        <path d="M 1205 445 L 1205 505" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("7011")} stroke-width="2.5" stroke-dasharray="4,2" />
        <text x="1216" y="485" fill="var(--text-tertiary)" font-size="8.5" font-family="var(--font-mono)">CWR-7011</text>
        ${this.renderStreamBadge("7011", 1205, 466)}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- AlCl3 Feed Tank TK-701 -->
        <g class="equipment-group" data-tag="TK-701" transform="translate(170, 260)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 70 5, 70 15" class="equipment-dished-head" />
          <rect x="0" y="15" width="70" height="90" class="equipment-body" />
          ${PipSymbols.use('pip-vent', 35, -3, { scale: 0.34 })}
          ${PipSymbols.use('pip-level-gauge', -20, 60, { scale: 0.44 })}
          <text x="35" y="55" class="equipment-tag-label" font-size="11">TK-701</text>
          <text x="35" y="75" class="equipment-name-label" font-size="8">AlCl3 Feed</text>
        </g>

        <!-- Reagent Feeder FE-701 -->
        <g class="equipment-group" data-tag="FE-701" transform="translate(380, 100)" style="cursor: pointer;">
          <polygon points="0,0 80,0 60,35 20,35" class="equipment-body" />
          <rect x="15" y="35" width="70" height="18" class="equipment-body" />
          <rect x="85" y="33" width="16" height="22" rx="2" class="equipment-motor" />
          <text x="40" y="20" class="equipment-tag-label" font-size="10">FE-701 (CaAl2O4)</text>
        </g>

        <!-- Basification Reactor R-701 -->
        <g class="equipment-group" data-tag="R-701" transform="translate(360, 270)" style="cursor: pointer;">
          <rect x="75" y="0" width="30" height="25" rx="3" class="equipment-motor" />
          <path d="M 0 45 C 0 20, 180 20, 180 45" class="equipment-dished-head" />
          <rect x="0" y="45" width="180" height="150" class="equipment-body" />
          <path d="M 0 195 C 0 220, 180 220, 180 195" class="equipment-dished-head" />
          <path d="M -8 75 L -8 190 C -8 230, 188 230, 188 190 L 188 75" class="equipment-jacket" />
          <line x1="90" y1="25" x2="90" y2="200" class="equipment-shaft" />
          <line x1="50" y1="160" x2="130" y2="160" class="equipment-impeller anim-agitator-spin" stroke-width="4" />
          <rect x="10" y="75" width="160" height="120" fill="rgba(6, 182, 212, 0.15)" />
          <text x="90" y="105" class="equipment-tag-label" font-size="15">R-701</text>
          <text x="90" y="125" class="equipment-name-label" font-size="10">Basification Reactor</text>
          <text x="90" y="145" class="equipment-name-label" font-size="8.5">70°C · Q=-285.1 kW (B=48.5%)</text>
        </g>

        <!-- Reactor Discharge Pump P-701 (PIP PIC001 Assembly) -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-701', x: 598, y: 520, scale: 0.62, showHookup: true, valveType: 'diaphragm' })}

        <!-- Clarification Filter FP-701 (PIP PIC001 Filter) -->
        <g class="equipment-group" data-tag="FP-701" transform="translate(715, 420)" style="cursor: pointer;">
          ${PipSymbols.use('pip-filter', 0, 0, { scale: 0.85 })}
          <text x="0" y="32" class="equipment-tag-label" font-size="10">FP-701 Filter</text>
        </g>

        <!-- Maturation Reactor R-702 -->
        <g class="equipment-group" data-tag="R-702" transform="translate(860, 270)" style="cursor: pointer;">
          <rect x="75" y="0" width="30" height="25" rx="3" class="equipment-motor" />
          <path d="M 0 45 C 0 20, 180 20, 180 45" class="equipment-dished-head" />
          <rect x="0" y="45" width="180" height="150" class="equipment-body" />
          <path d="M 0 195 C 0 220, 180 220, 180 195" class="equipment-dished-head" />
          <path d="M -8 75 L -8 190 C -8 230, 188 230, 188 190 L 188 75" class="equipment-jacket" />
          <line x1="90" y1="25" x2="90" y2="200" class="equipment-shaft" />
          <path d="M 25 100 L 25 185 C 25 205, 155 205, 155 185 L 155 100" fill="none" stroke="var(--text-secondary)" stroke-width="4" />
          <rect x="10" y="75" width="160" height="120" fill="rgba(6, 182, 212, 0.15)" />
          <text x="90" y="105" class="equipment-tag-label" font-size="15">R-702</text>
          <text x="90" y="125" class="equipment-name-label" font-size="10">Keggin Al13 Maturation</text>
          <text x="90" y="145" class="equipment-name-label" font-size="8.2">75°C (3.0 h · Q=+4812.5 kW)</text>
        </g>

        <!-- Product Pump P-702 (PIP PIC001 Assembly) -->
        ${PipSymbols.renderPumpAssembly({ tag: 'P-702', x: 1095, y: 520, scale: 0.62, showHookup: true, valveType: 'diaphragm' })}

        <!-- Shell & Tube Product Cooler E-701 (PIP PIC001 Symbol) -->
        <g class="equipment-group" data-tag="E-701" transform="translate(1205, 420)" style="cursor: pointer;">
          ${PipSymbols.use('pip-shell-and-tube-heat-exchanger', 0, 0, { scale: 0.88 })}
          <text x="0" y="34" class="equipment-tag-label" font-size="9.5">E-701 (-152.2 kW)</text>
        </g>

        <!-- Finished PAC Product Storage Tank TK-702 -->
        <g class="equipment-group" data-tag="TK-702" transform="translate(1360, 270)" style="cursor: pointer;">
          <path d="M 0 30 C 0 10, 180 10, 180 30" class="equipment-dished-head" stroke="var(--color-cyan)" stroke-width="2.5" />
          <rect x="0" y="30" width="180" height="190" class="equipment-body" style="stroke: var(--color-cyan); stroke-width: 2.5;" />
          <line x1="165" y1="40" x2="165" y2="210" stroke="var(--text-secondary)" stroke-width="2" />
          <rect x="10" y="90" width="160" height="125" fill="rgba(6, 182, 212, 0.18)" />
          ${PipSymbols.use('pip-vent', 38, -2, { scale: 0.40 })}
          ${PipSymbols.use('pip-level-gauge', 194, 125, { scale: 0.56 })}
          ${PipSymbols.use('pip-drain', 38, 224, { scale: 0.36 })}
          <text x="90" y="115" class="equipment-tag-label" font-size="16">TK-702</text>
          <text x="90" y="135" class="equipment-name-label" font-size="11" style="fill: var(--color-cyan); font-weight: 800;">Finished PAC Storage</text>
          <text x="90" y="155" class="equipment-name-label" font-size="9.2">3,580.3 kg/h · 34.3% PAC</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1 / PIP PIC001) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        ${PipSymbols.renderInstrument({ tag: 'pHIC-701', x: 350, y: 205, type: 'dcs', pvText: '4.10 pH', connectPath: 'M 350 225 L 390 285' })}
        ${PipSymbols.renderInstrument({ tag: 'TIC-701', x: 565, y: 225, type: 'dcs', pvText: '70.0 °C', connectPath: 'M 545 225 L 520 295' })}
        ${PipSymbols.renderInstrument({ tag: 'TIC-702', x: 1065, y: 225, type: 'dcs', pvText: '75.0 °C', connectPath: 'M 1045 225 L 1020 295' })}
        ${PipSymbols.renderInstrument({ tag: 'LT-702', x: 1500, y: 215, type: 'field', pvText: '54.2 %', connectPath: 'M 1500 235 L 1500 278' })}
      </g>

      <!-- INTERLOCKS & SIS LAYER -->
      <g class="layer-interlocks" style="display: ${this.layers.interlocks ? 'inline' : 'none'};">
        <path d="M 350 185 L 350 128 L 380 128" fill="none" stroke="var(--color-rose)" stroke-width="1.8" stroke-dasharray="6,4" />
        ${PipSymbols.renderInterlockDiamond(310, 128, 'I-05', 'pH HI-HI -> TRIP FE-701', { captionDy: -20 })}
      </g>
    `;
  }

  setupInteractions() {
    // 1. Click on Stream Badges AND Interactive Pipelines
    this.container.querySelectorAll(".stream-badge, .interactive-stream, .pipeline[data-stream]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const streamId = el.getAttribute("data-stream");
        if (streamId && this.onSelectStream) {
          this.onSelectStream(streamId);
        }
      });
    });

    // 2. Click on Equipment Units
    this.container.querySelectorAll(".equipment-group").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const tag = el.getAttribute("data-tag");
        if (this.onSelectEquipment) this.onSelectEquipment(tag);
      });
    });

    // 3. Click on Instrument Bubbles
    this.container.querySelectorAll(".instrument-bubble").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const tag = el.getAttribute("data-tag");
        if (this.onSelectInstrument) this.onSelectInstrument(tag);
      });
    });

    // 3b. Click on Off-Page Connectors (Navigate directly between Area P&IDs)
    this.container.querySelectorAll(".opc-link[data-target-area]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const targetArea = parseInt(el.getAttribute("data-target-area"), 10);
        if (!Number.isNaN(targetArea)) {
          this.setArea(targetArea);
          window.dispatchEvent(new CustomEvent("pid-area-changed", { detail: { area: targetArea } }));
        }
      });
    });

    // 4. Area Selector Buttons
    this.container.querySelectorAll(".pid-area-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const area = btn.getAttribute("data-area");
        this.setArea(area);
      });
    });

    // 5. Layer Toggle Checkboxes
    this.container.querySelectorAll(".layer-toggle").forEach((toggle) => {
      toggle.addEventListener("change", (e) => {
        const layer = toggle.getAttribute("data-layer");
        this.toggleLayer(layer, e.target.checked);
      });
    });

    // 6. Zoom Controls & Right Sheet Pane Toggle
    const zoomInBtn = this.container.querySelector("#pid-zoom-in");
    const zoomOutBtn = this.container.querySelector("#pid-zoom-out");
    const zoomResetBtn = this.container.querySelector("#pid-zoom-reset");
    const togglePaneBtn = this.container.querySelector("#pid-toggle-sheet-pane");
    const closePaneBtn = this.container.querySelector("#sheet-pane-close-btn");
    const sheetPane = this.container.querySelector(".pid-sheet-pane");

    const syncSheetPane = () => {
      if (sheetPane) sheetPane.classList.toggle("collapsed", !this.showSheetPane);
      if (togglePaneBtn) togglePaneBtn.classList.toggle("btn-primary", this.showSheetPane);
    };

    if (zoomInBtn) zoomInBtn.addEventListener("click", () => this.zoomIn());
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => this.zoomOut());
    if (zoomResetBtn) zoomResetBtn.addEventListener("click", () => this.resetView());
    if (togglePaneBtn) {
      togglePaneBtn.addEventListener("click", () => {
        this.showSheetPane = !this.showSheetPane;
        syncSheetPane();
      });
    }
    if (closePaneBtn) {
      closePaneBtn.addEventListener("click", () => {
        this.showSheetPane = false;
        syncSheetPane();
      });
    }

    // 7. Pan and Zoom Handlers
    const canvasWrap = this.container.querySelector("#pid-canvas-wrap");
    if (!canvasWrap) return;

    canvasWrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      this.zoom = Math.min(Math.max(this.zoom * zoomFactor, 0.4), 3.5);
      this.updateTransform();
    });

    canvasWrap.addEventListener("mousedown", (e) => {
      if (e.button === 0) {
        this.isDragging = true;
        this.startX = e.clientX - this.panX;
        this.startY = e.clientY - this.panY;
        canvasWrap.style.cursor = "grabbing";
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (!this.isDragging) return;
      this.panX = e.clientX - this.startX;
      this.panY = e.clientY - this.startY;
      this.updateTransform();
    });

    window.addEventListener("mouseup", () => {
      this.isDragging = false;
      if (canvasWrap) canvasWrap.style.cursor = "grab";
    });
  }

  update() {
    this.updateTelemetry();
  }

  updateTelemetry() {
    if (!this.engine || !this.engine.instruments) return;

    for (const [tag, inst] of Object.entries(this.engine.instruments)) {
      const el = this.container.querySelector(`#val-${tag}`);
      if (el && inst.pv !== undefined) {
        el.textContent = `${inst.pv.toFixed(1)} ${inst.units || inst.engineeringUnits || ''}`;
      }
    }
  }
}
