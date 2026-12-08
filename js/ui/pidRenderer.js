/**
 * INTERACTIVE AREA P&ID (PIPING & INSTRUMENTATION DIAGRAM) RENDERER
 * Vector SVG Canvas with Tabbed Area Navigation (Areas 100 - 700),
 * Continuous Leak-Free Pipelines, Multi-layer Filter Toggles,
 * Clickable ISA-5.1 Bubbles, Interactive Streams & Real-time DCS Telemetry.
 * Conforming to ISO 10628, DIN 28004, ISA-5.1 and Plant AutoCAD Blueprints.
 */

export class PidRenderer {
  constructor(containerId, engine, onSelectInstrument, onSelectEquipment, onSelectStream) {
    this.container = document.getElementById(containerId);
    this.engine = engine;
    this.onSelectInstrument = onSelectInstrument;
    this.onSelectEquipment = onSelectEquipment;
    this.onSelectStream = onSelectStream;

    this.currentArea = 600; // Default to Area 600 (Acid Leaching)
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
        <div class="pid-toolbar" style="height: 52px; min-height: 52px; background: var(--bg-surface-1); backdrop-filter: var(--backdrop-blur); border-bottom: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; padding-inline: var(--space-4); z-index: 10;">
          <div style="display: flex; align-items: center; gap: var(--space-3);">
            <span style="font-size: 13px; font-weight: 700; color: var(--text-cyan); font-family: var(--font-mono);">${areaTitles[this.currentArea]}</span>
          </div>

          <!-- Area Selector Buttons -->
          <div style="display: flex; align-items: center; gap: 6px;">
            ${[100, 200, 300, 400, 500, 600, 700].map(area => `
              <button class="btn-control pid-area-btn ${this.currentArea === area ? 'btn-primary' : ''}" data-area="${area}" style="height: 32px; min-height: 32px; padding-inline: 10px; font-size: 11px;">
                A-${area}
              </button>
            `).join('')}
          </div>

          <!-- Layer Visibility Toggles -->
          <div style="display: flex; align-items: center; gap: var(--space-3); font-size: 11px;">
            <label style="display: flex; align-items: center; gap: 6px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="piping" ${this.layers.piping ? 'checked' : ''} style="accent-color: var(--color-cyan);" />
              Piping
            </label>
            <label style="display: flex; align-items: center; gap: 6px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="equipment" ${this.layers.equipment ? 'checked' : ''} style="accent-color: var(--color-cyan);" />
              Equipment
            </label>
            <label style="display: flex; align-items: center; gap: 6px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="instrumentation" ${this.layers.instrumentation ? 'checked' : ''} style="accent-color: var(--color-cyan);" />
              Instruments
            </label>
            <label style="display: flex; align-items: center; gap: 6px; color: var(--text-secondary); cursor: pointer; user-select: none;">
              <input type="checkbox" class="layer-toggle" data-layer="interlocks" ${this.layers.interlocks ? 'checked' : ''} style="accent-color: var(--color-rose);" />
              Interlocks
            </label>
            <div style="display: flex; gap: 4px; margin-left: var(--space-2);">
              <button id="pid-zoom-in" class="btn-control" style="height: 32px; width: 32px; min-height: 32px; padding: 0; justify-content: center; font-size: 14px;">+</button>
              <button id="pid-zoom-out" class="btn-control" style="height: 32px; width: 32px; min-height: 32px; padding: 0; justify-content: center; font-size: 14px;">-</button>
              <button id="pid-zoom-reset" class="btn-control" style="height: 32px; min-height: 32px; padding-inline: 8px; font-size: 10px;">Reset</button>
            </div>
          </div>
        </div>

        <!-- SVG CANVAS -->
        <div id="pid-canvas-wrap" style="flex: 1; width: 100%; height: calc(100% - 52px); position: relative; overflow: hidden; cursor: grab;">
          <svg id="pid-svg" class="flowsheet-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
            <defs>
              <pattern id="pid-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" class="svg-grid-pattern" />
              </pattern>

              <!-- Valve Symbols (ISO 10628) -->
              <g id="control-valve-sym">
                <polygon points="0,0 20,-10 20,10" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />
                <polygon points="40,0 20,-10 20,10" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />
                <line x1="20" y1="0" x2="20" y2="-16" stroke="var(--border-strong)" stroke-width="1.5" />
                <path d="M 10,-16 Q 20,-26 30,-16 Z" fill="var(--color-cyan)" stroke="var(--color-cyan)" stroke-width="1.5" />
              </g>

              <g id="check-valve-sym">
                <polygon points="0,0 16,-8 16,8" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />
                <polygon points="32,0 16,-8 16,8" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />
                <line x1="16" y1="-8" x2="16" y2="8" stroke="var(--border-strong)" stroke-width="1.5" />
              </g>
            </defs>

            <rect width="100%" height="100%" fill="url(#pid-grid-pattern)" />

            <g id="pid-transform-group">
              ${this.renderAreaSvg(this.currentArea)}
            </g>
          </svg>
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
        <path d="M 60 260 L 260 260" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("101")} stroke-width="5" />
        <text x="70" y="245" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-BAU-1001 (From Boundary)</text>
        ${this.renderStreamBadge("101", 160, 260)}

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
        <path d="M 1120 620 L 1120 680 L 1480 680" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="5" />
        <text x="1220" y="670" fill="var(--text-cyan)" font-size="11" font-weight="700" font-family="var(--font-mono)">6"-CS150-BAU-1005 &rarr; To Area 200 (S104)</text>
        ${this.renderStreamBadge("104", 1320, 680)}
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
          <text x="80" y="95" class="equipment-name-label" font-size="11">Jaw Crusher (400x600)</text>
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
          <text x="80" y="90" class="equipment-tag-label" font-size="16">BN-101</text>
          <text x="80" y="115" class="equipment-name-label" font-size="11">Bauxite Day Bin</text>
          <text x="80" y="135" class="equipment-name-label" font-size="10">Cap: 45 Tonnes (24h Buffer)</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- AIT-102 Moisture Analyzer -->
        <g class="instrument-bubble" data-tag="AIT-102" transform="translate(180, 180)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">AIT</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">102</text>
          <line x1="0" y1="20" x2="0" y2="80" stroke="var(--color-cyan)" stroke-width="1.5" stroke-dasharray="3,3" />
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-AIT-102" class="instrument-val-text" font-size="9">8.4 %</text>
        </g>

        <!-- WIC-101 Feed Rate Controller -->
        <g class="instrument-bubble" data-tag="WIC-101" transform="translate(1260, 600)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="10">WIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="10">101</text>
          <line x1="0" y1="22" x2="0" y2="80" stroke="var(--color-cyan)" stroke-width="1.5" stroke-dasharray="3,3" />
          <rect x="-34" y="24" width="68" height="18" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="37" id="val-WIC-101" class="instrument-val-text" font-size="10">755.99 kg/h</text>
        </g>

        <!-- LIC-103 Bin Level Controller -->
        <g class="instrument-bubble" data-tag="LIC-103" transform="translate(1250, 420)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">LIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">103</text>
          <line x1="-20" y1="0" x2="-50" y2="0" stroke="var(--color-cyan)" stroke-width="1.5" stroke-dasharray="3,3" />
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-LIC-103" class="instrument-val-text" font-size="9">68.5 %</text>
        </g>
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
        <path d="M 60 220 L 160 220" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="5" />
        <text x="70" y="205" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-BAU-2001 (From A-100)</text>
        ${this.renderStreamBadge("104", 110, 220)}

        <!-- 6"-CS150-BAU-2002: FD-201 Gravity Feed Chute into Kiln Cold Hood -->
        <path d="M 240 250 L 320 250 L 320 310" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="5" />
        <text x="245" y="240" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">6"-CS150-BAU-2002</text>

        <!-- 8"-SS150-EXG-2008 & 2009 (S203): Hot Off-Gas to Area 300 -->
        <path d="M 320 310 L 320 160 L 1480 160" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("203")} stroke-width="4" />
        <use href="#control-valve-sym" x="460" y="160" />
        <text x="485" y="150" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">CV-202 Damper</text>
        <text x="900" y="150" fill="var(--text-cyan)" font-size="11" font-weight="700" font-family="var(--font-mono)">8"-SS150-EXG-2009 &rarr; To Area 300 (S203)</text>
        ${this.renderStreamBadge("203", 650, 160)}

        <!-- 2"-CS150-FG-2010 (S201): Fuel Gas Line to Burner BR-201 -->
        <path d="M 1480 430 L 1150 430" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("201")} stroke-width="4" />
        <use href="#control-valve-sym" x="1280" y="430" />
        <text x="1305" y="420" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">CV-203 (FV-202)</text>
        <text x="1320" y="450" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">2"-CS150-FG-2010</text>
        ${this.renderStreamBadge("201", 1400, 430)}

        <!-- 8"-SS150-EXG-2006 & 2007 (S202): Combustion Air Blower to Preheater E-201 & Burner -->
        <path d="M 980 360 L 1040 360 L 1040 480 L 1260 480" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("202")} stroke-width="3.5" />
        <path d="M 1300 480 L 1380 480 L 1380 470 L 1150 470" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("202")} stroke-width="3.5" />
        <use href="#control-valve-sym" x="1200" y="470" />
        <text x="1225" y="460" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">CV-204</text>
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
        <path d="M 380 700 L 60 700" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("206")} stroke-width="5" />
        <text x="100" y="690" fill="var(--text-cyan)" font-size="11" font-weight="700" font-family="var(--font-mono)">6"-CS150-CBA-2005 &rarr; To Area 400 (S206)</text>
        ${this.renderStreamBadge("206", 240, 700)}

        <!-- Utility Cooling Water Lines to CL-201 -->
        <path d="M 860 760 L 860 670" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("2011")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="870" y="740" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-CWS-2011</text>
        <path d="M 810 670 L 810 760" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("2012")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="730" y="740" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-CWR-2012</text>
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
          <text x="380" y="172" class="equipment-name-label" font-size="12">Reductive Thermal Activation & Roasting (850°C)</text>
        </g>

        <!-- Burner Hood BR-201 -->
        <g class="equipment-group" data-tag="BR-201" transform="translate(1070, 415)" style="cursor: pointer;">
          <polygon points="0,0 50,15 50,55 0,70" class="equipment-motor" />
          <polygon points="0,20 -30,35 0,50" fill="#f97316" class="kiln-flame" />
          <text x="25" y="38" class="equipment-tag-label" font-size="10">BR-201</text>
        </g>

        <!-- Exhaust Blower M-203 -->
        <g class="equipment-group" data-tag="M-203" transform="translate(980, 340)" style="cursor: pointer;">
          <circle cx="20" cy="20" r="18" class="equipment-body" />
          <text x="20" y="24" class="equipment-tag-label" font-size="8">M-203</text>
        </g>

        <!-- Air Preheater E-201 -->
        <g class="equipment-group" data-tag="E-201" transform="translate(1260, 460)" style="cursor: pointer;">
          <circle cx="20" cy="20" r="20" class="equipment-body" />
          <line x1="5" y1="20" x2="35" y2="20" stroke="var(--color-blue)" stroke-width="2" />
          <text x="20" y="24" class="equipment-tag-label" font-size="9">E-201</text>
        </g>

        <!-- Water-Cooled Rotary Cooler CL-201 -->
        <g class="equipment-group" data-tag="CL-201" transform="translate(760, 600)" style="cursor: pointer;">
          <rect x="0" y="0" width="220" height="70" rx="6" class="equipment-body" />
          <line x1="15" y1="20" x2="205" y2="20" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="6,4" />
          <line x1="15" y1="50" x2="205" y2="50" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="6,4" />
          <circle cx="45" cy="74" r="6" fill="var(--text-secondary)" />
          <circle cx="175" cy="74" r="6" fill="var(--text-secondary)" />
          <text x="110" y="35" class="equipment-tag-label" font-size="14">CL-201 ROTARY COOLER</text>
          <text x="110" y="55" class="equipment-name-label" font-size="10">850°C &rarr; 65°C Indirect Cooling</text>
        </g>

        <!-- Enclosed Conveyor CV-201 -->
        <g class="equipment-group" data-tag="CV-201" transform="translate(380, 670)" style="cursor: pointer;">
          <rect x="0" y="10" width="180" height="20" rx="3" class="equipment-body" />
          <circle cx="15" cy="20" r="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <circle cx="165" cy="20" r="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <text x="90" y="24" class="equipment-tag-label" font-size="11">CV-201 Conveyor</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER (ISA-5.1) -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- TIC-201 Optical Pyrometer -->
        <g class="instrument-bubble" data-tag="TIC-201" transform="translate(1000, 360)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" stroke="var(--color-rose)" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" stroke="var(--color-rose)" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="10" fill="var(--color-rose)">TIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="10" fill="var(--color-rose)">201</text>
          <line x1="0" y1="22" x2="0" y2="90" stroke="var(--color-rose)" stroke-width="1.5" stroke-dasharray="3,3" />
          <rect x="-34" y="24" width="68" height="18" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="37" id="val-TIC-201" class="instrument-val-text" font-size="10">850.0 °C</text>
        </g>

        <!-- TIC-202 Exhaust Gas Temp -->
        <g class="instrument-bubble" data-tag="TIC-202" transform="translate(380, 100)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">TIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">202</text>
          <line x1="0" y1="20" x2="0" y2="60" stroke="var(--color-cyan)" stroke-width="1.5" stroke-dasharray="3,3" />
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-TIC-202" class="instrument-val-text" font-size="9">350.0 °C</text>
        </g>

        <!-- FIC-202 Fuel Gas Flow -->
        <g class="instrument-bubble" data-tag="FIC-202" transform="translate(1360, 360)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">FIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">202</text>
          <line x1="0" y1="20" x2="0" y2="70" stroke="var(--color-cyan)" stroke-width="1.5" stroke-dasharray="3,3" />
          <rect x="-34" y="22" width="68" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="34" id="val-FIC-202" class="instrument-val-text" font-size="9">174.27 kg/h</text>
        </g>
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
        <path d="M 40 240 L 160 240" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("301")} stroke-width="4" />
        <text x="50" y="225" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">8"-SS150-EXG-3001 (From A-200)</text>
        ${this.renderStreamBadge("301", 100, 240)}

        <!-- 2"-CS150-PW-3012: Quench Water Line into Gas Cooler CL-301 -->
        <path d="M 195 120 L 195 210" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3012")} stroke-width="3" />
        <use href="#control-valve-sym" x="175" y="160" />
        <text x="130" y="165" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">CV-302</text>

        <!-- 8"-SS150-EXG-3002 (S302): Cooled Gas to Cyclone CY-301 -->
        <path d="M 230 240 L 380 240" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("302")} stroke-width="4" />
        <text x="250" y="225" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3002</text>
        ${this.renderStreamBadge("302", 305, 240)}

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
        <text x="760" y="100" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS150-IA-3015</text>

        <!-- 8"-SS150-EXG-3005 (S305): Baghouse Clean Gas to ID Fan FN-301 -->
        <path d="M 820 220 L 980 220 L 980 260" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("305")} stroke-width="4" />
        <text x="850" y="210" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3005</text>
        ${this.renderStreamBadge("305", 900, 220)}

        <!-- 4"-CS150-DST-3009 (S306): Baghouse Dust from RL-301 to Recycle Line -->
        <path d="M 750 370 L 750 480 L 40 480" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("306")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="180" y="470" fill="var(--text-cyan)" font-size="10" font-weight="700" font-family="var(--font-mono)">4"-CS150-DST-3009 &rarr; Dust Recycle to Area 200 (S306)</text>
        ${this.renderStreamBadge("306", 640, 480)}

        <!-- 8"-SS150-EXG-3006 (S307): ID Fan Discharge Gas to Wet Scrubber SC-301 -->
        <path d="M 1040 270 L 1140 270" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("307")} stroke-width="4" />
        <text x="1050" y="260" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3006</text>
        ${this.renderStreamBadge("307", 1090, 270)}

        <!-- 2"-CS150-PW-3013: Scrubber Fresh Water Supply -->
        <path d="M 1200 80 L 1200 180" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3013")} stroke-width="3" />
        <text x="1210" y="100" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-PW-3013</text>

        <!-- 2"-CS150-PW-3014: Scrubber Effluent Bleed Line -->
        <path d="M 1200 370 L 1200 440 L 1380 440" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("3014")} stroke-width="3" />
        <text x="1215" y="430" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-PW-3014 Effluent</text>

        <!-- 8"-SS150-EXG-3007 (S308): Demisted Gas to Stack ST-301 -->
        <path d="M 1260 220 L 1360 220 L 1360 140" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("308")} stroke-width="4" />
        <text x="1270" y="210" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">8"-SS150-EXG-3007</text>
        ${this.renderStreamBadge("308", 1310, 220)}

        <!-- S310: Stack Clean Exhaust to Atmosphere -->
        <path d="M 1375 60 L 1375 20" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("310")} stroke-width="4" />
        <text x="1390" y="40" fill="var(--text-cyan)" font-size="11" font-weight="700">S310 Clean Emission</text>
        ${this.renderStreamBadge("310", 1430, 40)}
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- Evaporative Gas Cooler CL-301 -->
        <g class="equipment-group" data-tag="CL-301" transform="translate(160, 210)" style="cursor: pointer;">
          <rect x="0" y="0" width="70" height="90" rx="4" class="equipment-body" />
          <line x1="20" y1="10" x2="20" y2="80" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="3,2" />
          <line x1="50" y1="10" x2="50" y2="80" stroke="var(--color-blue)" stroke-width="2" stroke-dasharray="3,2" />
          <text x="35" y="45" class="equipment-tag-label" font-size="12">CL-301</text>
          <text x="35" y="65" class="equipment-name-label" font-size="8">Gas Cooler</text>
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

        <!-- Induced Draft (ID) Fan FN-301 -->
        <g class="equipment-group" data-tag="FN-301" transform="translate(980, 240)" style="cursor: pointer;">
          <circle cx="30" cy="30" r="28" class="equipment-body" />
          <rect x="30" y="2" width="30" height="26" class="equipment-body" />
          <circle cx="30" cy="30" r="16" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
          <rect x="16" y="58" width="28" height="18" rx="2" class="equipment-motor" />
          <text x="30" y="90" class="equipment-tag-label" font-size="10">FN-301 (ID Fan)</text>
        </g>

        <!-- Packed Bed Wet Scrubber SC-301 -->
        <g class="equipment-group" data-tag="SC-301" transform="translate(1140, 180)" style="cursor: pointer;">
          <path d="M 0 25 C 0 10, 120 10, 120 25" class="equipment-dished-head" />
          <rect x="0" y="25" width="120" height="150" class="equipment-body" />
          <path d="M 0 175 C 0 190, 120 190, 120 175" class="equipment-dished-head" />
          <rect x="15" y="70" width="90" height="60" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-dasharray="3,3" />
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

      <!-- INSTRUMENTATION LAYER -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- TT-301 Gas Temp -->
        <g class="instrument-bubble" data-tag="TT-301" transform="translate(230, 150)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="18" class="instrument-circle" />
          <line x1="-18" y1="0" x2="18" y2="0" class="instrument-divider" />
          <text x="0" y="-3" class="instrument-tag-text" font-size="8">TT</text>
          <text x="0" y="10" class="instrument-tag-text" font-size="8">301</text>
        </g>

        <!-- PDIC-301 Baghouse Differential Pressure -->
        <g class="instrument-bubble" data-tag="PDIC-301" transform="translate(750, 110)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="9">PDIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="9">301</text>
          <rect x="-30" y="24" width="60" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-PDIC-301" class="instrument-val-text" font-size="10">1250 Pa</text>
        </g>

        <!-- AIT-301 Stack Particulate CEMS -->
        <g class="instrument-bubble" data-tag="AIT-301" transform="translate(1440, 110)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">AIT</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">301</text>
          <rect x="-30" y="22" width="60" height="15" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="33" id="val-AIT-301" class="instrument-val-text" font-size="9">8.2 mg/m3</text>
        </g>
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
        <path d="M 60 200 L 380 200" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("401")} stroke-width="5" />
        <text x="70" y="185" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">6"-CS150-CB-4001 (From Area 200)</text>
        ${this.renderStreamBadge("401", 200, 200)}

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
        <path d="M 520 450 L 520 580 L 1480 580" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("403")} stroke-width="5" />
        <text x="640" y="570" fill="var(--text-cyan)" font-size="11" font-weight="700" font-family="var(--font-mono)">6"-CS150-CB-4006 &rarr; To Area 500 Wet Milling (S403)</text>
        ${this.renderStreamBadge("403", 820, 580)}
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
          <text x="100" y="118" class="equipment-name-label" font-size="9">Magnetic Separator</text>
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
          <text x="70" y="70" class="equipment-tag-label" font-size="14">BN-401</text>
          <text x="70" y="90" class="equipment-name-label" font-size="9">Magnetite Byproduct Silo</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- ST-401 / SIC-401 Separator Drum Speed -->
        <g class="instrument-bubble" data-tag="SIC-401" transform="translate(320, 120)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="18" class="instrument-circle" />
          <line x1="-18" y1="0" x2="18" y2="0" class="instrument-divider" />
          <text x="0" y="-3" class="instrument-tag-text" font-size="8">SIC</text>
          <text x="0" y="10" class="instrument-tag-text" font-size="8">401</text>
        </g>

        <!-- LT-402 / LIA-401 Silo BN-401 Level -->
        <g class="instrument-bubble" data-tag="LT-402" transform="translate(1220, 440)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="18" class="instrument-circle" />
          <line x1="-18" y1="0" x2="18" y2="0" class="instrument-divider" />
          <text x="0" y="-3" class="instrument-tag-text" font-size="8">LT</text>
          <text x="0" y="10" class="instrument-tag-text" font-size="8">402</text>
        </g>

        <!-- WIC-401 Magnetite Yield Controller -->
        <g class="instrument-bubble" data-tag="WIC-401" transform="translate(1180, 580)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">WIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">401</text>
          <rect x="-28" y="22" width="56" height="15" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="33" id="val-WIC-401" class="instrument-val-text" font-size="9">32.1 kg/h</text>
        </g>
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
        <path d="M 60 220 L 130 220" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("501")} stroke-width="4.5" />
        <text x="55" y="205" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">4"-CS150-CBA-5001</text>
        ${this.renderStreamBadge("501", 95, 220)}

        <!-- 4"-CS150-CBA-5002 (S501B): Bin BN-501 to Weigh Feeder FD-501 -->
        <path d="M 210 320 L 290 320" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("501B")} stroke-width="4.5" />
        <text x="215" y="308" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">4"-CS150-CBA-5002</text>
        ${this.renderStreamBadge("501B", 250, 320)}

        <!-- 4"-CS150-CBA-5003 (S501C): Feeder FD-501 into Top of Slurry Mixing Tank TK-501 -->
        <path d="M 370 320 L 450 320 L 450 265 L 555 265 L 555 288" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("501C")} stroke-width="4.5" />
        <text x="380" y="308" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">4"-CS150-CBA-5003</text>
        ${this.renderStreamBadge("501C", 415, 320)}

        <!-- 2"-CS150-PW-5004 (S502): Process Water Supply via 500-CV-501 into Top of TK-501 -->
        <path d="M 645 140 L 645 285" class="pipeline pipe-process-water interactive-stream" ${this.getStreamTooltipAttrs("502")} stroke-width="3.5" />
        <use href="#control-valve-sym" x="625" y="195" />
        <text x="670" y="210" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">500-CV-501</text>
        <text x="665" y="160" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">2"-CS150-PW-5004</text>
        ${this.renderStreamBadge("502", 645, 165)}

        <!-- 2"-SS150-SLR-5005 (S503): Slurry Mixing Tank TK-501 Bottom Suction Manifold to P-501 / P-502 -->
        <path d="M 600 470 L 600 570 L 850 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("503")} stroke-width="4" />
        <path d="M 790 570 L 790 650 L 850 650" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("503")} stroke-width="3" stroke-dasharray="5,3" />
        <text x="640" y="560" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">2"-SS150-SLR-5005 (5D Sweeps)</text>
        ${this.renderStreamBadge("503", 710, 570)}

        <!-- Seal Flush Water Tie-in (Tungsten Carbide Mechanical Seals) -->
        <path d="M 875 515 L 875 550" class="pipeline pipe-process-water" stroke-width="2" stroke-dasharray="3,2" />
        <text x="890" y="530" fill="var(--text-tertiary)" font-size="8" font-family="var(--font-mono)">Flush Water (WC Seal)</text>

        <!-- 2"-SS150-SLR-5006 (S504): P-501 / P-502 Discharge Manifold to Hydrocyclone HC-501 -->
        <path d="M 902 570 L 1140 570 L 1140 270 L 1185 270" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("504")} stroke-width="4" />
        <path d="M 902 650 L 970 650 L 970 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("504")} stroke-width="3" stroke-dasharray="5,3" />
        <text x="980" y="560" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">2"-SS150-SLR-5006 (&ge; 1.5 m/s)</text>
        ${this.renderStreamBadge("504", 1045, 570)}

        <!-- 2"-SS150-SLR-5009 (S506): Hydrocyclone HC-501 Top Overflow to Area 600 Leaching -->
        <path d="M 1220 200 L 1220 125 L 1480 125" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("506")} stroke-width="4.5" />
        <text x="1235" y="115" fill="var(--text-cyan)" font-size="11" font-weight="700" font-family="var(--font-mono)">2"-SS150-SLR-5009 &rarr; To Area 600 (S506)</text>
        ${this.renderStreamBadge("506", 1320, 125)}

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
          <text x="150" y="90" class="equipment-name-label" font-size="10">Wet Grinding Mill</text>
        </g>

        <!-- Centrifugal Slurry Pump P-501 (Duty) & P-502 (Installed Standby) -->
        <g class="equipment-group" data-tag="P-501" transform="translate(850, 540)" style="cursor: pointer;">
          <path d="M 25 0 C 42 0, 52 14, 52 30 C 52 46, 38 56, 22 56 C 6 56, 0 42, 0 28 L 0 0 Z" class="equipment-body" />
          <circle cx="22" cy="28" r="9" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <rect x="-18" y="14" width="18" height="26" rx="2" class="equipment-motor" />
          <text x="25" y="72" class="equipment-tag-label" font-size="10">P-501 (Duty)</text>
        </g>

        <g class="equipment-group status-standby" data-tag="P-501" transform="translate(850, 622)" style="cursor: pointer; opacity: 0.85;">
          <path d="M 25 0 C 42 0, 52 14, 52 30 C 52 46, 38 56, 22 56 C 6 56, 0 42, 0 28 L 0 0 Z" class="equipment-body" />
          <circle cx="22" cy="28" r="9" fill="var(--bg-surface-3)" stroke="var(--border-strong)" />
          <rect x="-18" y="14" width="18" height="26" rx="2" class="equipment-motor" />
          <text x="25" y="72" class="equipment-tag-label" font-size="9">P-502 (Standby)</text>
        </g>

        <!-- Hydrocyclone Classifier HC-501 -->
        <g class="equipment-group" data-tag="HC-501" transform="translate(1170, 200)" style="cursor: pointer;">
          <rect x="15" y="20" width="70" height="40" class="equipment-body" />
          <polygon points="15,60 85,60 58,150 42,150" class="equipment-body" />
          <rect x="42" y="0" width="16" height="45" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="2" />
          <text x="50" y="75" class="equipment-tag-label" font-size="12">HC-501</text>
          <text x="50" y="93" class="equipment-name-label" font-size="8">D80 &lt; 75 &mu;m</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- DIC-501 Slurry Density Controller (HC-501 Overflow) -->
        <g class="instrument-bubble" data-tag="DIC-501" transform="translate(1320, 200)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">DIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">501</text>
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-DIC-501" class="instrument-val-text" font-size="9">1.45 SG</text>
        </g>

        <!-- LIC-501 Slurry Tank Level -->
        <g class="instrument-bubble" data-tag="LIC-501" transform="translate(720, 230)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">LIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">501</text>
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-LIC-501" class="instrument-val-text" font-size="9">62.4 %</text>
        </g>

        <!-- SIC-501 Slurry Pump P-501 VFD Speed Controller -->
        <g class="instrument-bubble" data-tag="SIC-501" transform="translate(770, 505)" style="cursor: pointer;">
          <line x1="20" y1="0" x2="70" y2="45" stroke="var(--border-strong)" stroke-width="1.2" stroke-dasharray="3,2" />
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">SIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">501</text>
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-SIC-501" class="instrument-val-text" font-size="9">1450 rpm</text>
        </g>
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
        <path d="M 40 220 L 380 220 L 380 275" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("601A")} stroke-width="4.5" />
        <use href="#control-valve-sym" x="220" y="220" />
        <text x="245" y="210" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">FV-601</text>
        <text x="50" y="205" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">1"-CS150-SL-6001 (From A-500)</text>
        ${this.renderStreamBadge("601A", 140, 220)}

        <!-- 1"-CPVC-FRP-HCl-6002 (S601): HCl Feed Line from TK-601 via P-601 into R-601 -->
        <path d="M 170 540 L 240 540" class="pipeline pipe-hcl-acid interactive-stream" ${this.getStreamTooltipAttrs("601")} stroke-width="4" />
        <path d="M 290 540 L 340 540 L 340 275" class="pipeline pipe-hcl-acid interactive-stream" ${this.getStreamTooltipAttrs("601")} stroke-width="4" />
        <use href="#control-valve-sym" x="320" y="440" transform="rotate(-90 320 440)" />
        <text x="350" y="445" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">FV-602</text>
        <text x="200" y="565" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">1"-CPVC-FRP-HCl-6002</text>
        ${this.renderStreamBadge("601", 340, 360)}

        <!-- 1"-CS-RL-SL-6003 (S602): Leaching Slurry Transfer from R-601 to R-602 -->
        <path d="M 455 450 L 455 570 L 590 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("602")} stroke-width="4" />
        <path d="M 640 570 L 690 570 L 690 275" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("602")} stroke-width="4" />
        <text x="500" y="560" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS-RL-SL-6003</text>
        ${this.renderStreamBadge("602", 520, 570)}

        <!-- 1"-CS-RL-PLP-6004 (S605): Leached Pulp from R-602 via P-603 to FP-601 -->
        <path d="M 805 450 L 805 570 L 940 570" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("605")} stroke-width="4" />
        <path d="M 990 570 L 1040 570 L 1040 340 L 1080 340" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("605")} stroke-width="4" />
        <text x="840" y="560" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-CS-RL-PLP-6004</text>
        ${this.renderStreamBadge("605", 870, 570)}

        <!-- Cake Discharge (S607): Silica Cake into Residue Silo BN-601 -->
        <path d="M 1140 370 L 1140 560" class="pipeline pipe-silica interactive-stream" ${this.getStreamTooltipAttrs("607")} stroke-width="4" stroke-dasharray="5,3" />
        <text x="1150" y="470" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">Silica Cake Chute</text>
        ${this.renderStreamBadge("607", 1140, 430)}

        <!-- 1"-FRP-PLP-6005 (S606): Filtrate Line from FP-601 to P-604 & Tank TK-602 -->
        <path d="M 1200 340 L 1260 340 L 1260 440" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606")} stroke-width="4" />
        <path d="M 1300 440 L 1380 440" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606")} stroke-width="4" />
        <text x="1210" y="325" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1"-FRP-PLP-6005</text>
        ${this.renderStreamBadge("606", 1230, 340)}

        <!-- 1"-FRP-AlCl3-6006 (S606B): Aluminum Chloride Solution Line to Area 700 -->
        <path d="M 1450 480 L 1450 620 L 1580 620" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606B")} stroke-width="4" />
        <use href="#control-valve-sym" x="1480" y="620" />
        <text x="1505" y="610" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">LV-607</text>
        <text x="1460" y="640" fill="var(--text-cyan)" font-size="10" font-weight="700" font-family="var(--font-mono)">1"-FRP-AlCl3-6006 &rarr; To Area 700 (S606B)</text>
        ${this.renderStreamBadge("606B", 1520, 620)}

        <!-- 3"-INC-AG-6007: Acid Gas Vent Header into Scrubber SC-601 -->
        <path d="M 415 280 L 415 130 L 580 130" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("6007")} stroke-width="3" stroke-dasharray="4,2" />
        <path d="M 765 280 L 765 130 L 620 130" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("6007")} stroke-width="3" stroke-dasharray="4,2" />
        <text x="440" y="120" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">3"-INC-AG-6007 Acid Gas Vent</text>

        <!-- Utility Cooling Water Lines 1 1/2"-CS150-CWS-6008 & CWR-6011 -->
        <path d="M 300 640 L 400 640 L 400 460" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("6008")} stroke-width="2.5" stroke-dasharray="4,2" />
        <path d="M 400 640 L 750 640 L 750 460" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("6008")} stroke-width="2.5" stroke-dasharray="4,2" />
        <path d="M 440 460 L 440 670 L 300 670" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("6011")} stroke-width="2.5" stroke-dasharray="4,2" />
        <text x="310" y="630" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1 1/2"-CS150-CWS-6008</text>
        <text x="310" y="690" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">1 1/2"-CS150-CWR-6011</text>
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- TK-601 32% HCl Storage Tank -->
        <g class="equipment-group" data-tag="TK-601" transform="translate(100, 480)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 70 5, 70 15" stroke="var(--pipe-hcl-acid)" stroke-width="2" fill="var(--bg-surface-0)" />
          <rect x="0" y="15" width="70" height="65" stroke="var(--pipe-hcl-acid)" stroke-width="2" fill="var(--bg-surface-0)" />
          <text x="35" y="45" class="equipment-tag-label" font-size="12">TK-601</text>
          <text x="35" y="65" class="equipment-name-label" font-size="9">HCl Tank (32%)</text>
        </g>

        <!-- P-601 HCl Dosing Pump -->
        <g class="equipment-group" data-tag="P-601" transform="translate(240, 520)" style="cursor: pointer;">
          <circle cx="18" cy="18" r="14" class="equipment-body" />
          <text x="18" y="22" class="equipment-tag-label" font-size="8">P-601</text>
        </g>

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
          <text x="80" y="135" class="equipment-name-label" font-size="10">Digester Stage 1 (120°C)</text>
        </g>

        <!-- P-602 Slurry Transfer Pump -->
        <g class="equipment-group" data-tag="P-602" transform="translate(590, 550)" style="cursor: pointer;">
          <circle cx="18" cy="18" r="14" class="equipment-body" />
          <text x="18" y="22" class="equipment-tag-label" font-size="8">P-602</text>
        </g>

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
          <text x="80" y="135" class="equipment-name-label" font-size="10">Digester Stage 2 (120°C)</text>
        </g>

        <!-- P-603 Filter Press Feed Pump -->
        <g class="equipment-group" data-tag="P-603" transform="translate(940, 550)" style="cursor: pointer;">
          <circle cx="18" cy="18" r="14" class="equipment-body" />
          <text x="18" y="22" class="equipment-tag-label" font-size="8">P-603</text>
        </g>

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

        <!-- P-604 Filtrate Pump -->
        <g class="equipment-group" data-tag="P-604" transform="translate(1260, 420)" style="cursor: pointer;">
          <circle cx="18" cy="18" r="14" class="equipment-body" />
          <text x="18" y="22" class="equipment-tag-label" font-size="8">P-604</text>
        </g>

        <!-- TK-602 Filtrate Storage Tank -->
        <g class="equipment-group" data-tag="TK-602" transform="translate(1380, 360)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 80 5, 80 15" class="equipment-dished-head" />
          <rect x="0" y="15" width="80" height="90" class="equipment-body" />
          <text x="40" y="55" class="equipment-tag-label" font-size="12">TK-602</text>
          <text x="40" y="75" class="equipment-name-label" font-size="9">PLP Filtrate Tank</text>
        </g>

        <!-- SC-601 Acid Gas Scrubber -->
        <g class="equipment-group" data-tag="SC-601" transform="translate(580, 80)" style="cursor: pointer;">
          <rect x="0" y="0" width="50" height="60" rx="3" class="equipment-body" />
          <text x="25" y="34" class="equipment-tag-label" font-size="9">SC-601</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- FFIC-601 Acid/Bauxite Ratio Controller -->
        <g class="instrument-bubble" data-tag="FFIC-601" transform="translate(260, 160)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="9">FFIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="9">601</text>
          <rect x="-30" y="24" width="60" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-FFIC-601" class="instrument-val-text" font-size="9">1.95:1</text>
        </g>

        <!-- TIC-605 R-601 Temperature Controller -->
        <g class="instrument-bubble" data-tag="TIC-605" transform="translate(520, 240)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="10">TIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="10">605</text>
          <rect x="-30" y="24" width="60" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-TIC-605" class="instrument-val-text" font-size="10">120.0 °C</text>
        </g>

        <!-- TIC-606 R-602 Temperature Controller -->
        <g class="instrument-bubble" data-tag="TIC-606" transform="translate(870, 240)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="10">TIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="10">606</text>
          <rect x="-30" y="24" width="60" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-TIC-606" class="instrument-val-text" font-size="10">120.0 °C</text>
        </g>
      </g>

      <!-- INTERLOCKS & SIS LAYER -->
      <g class="layer-interlocks" style="display: ${this.layers.interlocks ? 'inline' : 'none'};">
        <path d="M 520 218 L 520 70 L 340 70 L 340 430" fill="none" stroke="var(--color-rose)" stroke-width="2" stroke-dasharray="6,4" />
        <polygon points="430,60 440,70 430,80 420,70" fill="var(--color-rose)" stroke="var(--color-rose)" stroke-width="1.5" />
        <text x="430" y="73" fill="#ffffff" font-size="7" font-weight="900" text-anchor="middle">I-01</text>
        <text x="430" y="93" fill="var(--text-rose)" font-size="9" font-weight="700" text-anchor="middle">SIS TRIP TAHH-605 &gt; 140°C</text>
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
        <path d="M 40 280 L 100 280" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("701")} stroke-width="4" />
        <path d="M 170 320 L 360 320" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("701")} stroke-width="4" />
        <use href="#control-valve-sym" x="240" y="320" />
        <text x="265" y="310" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">CV-702</text>
        <text x="50" y="265" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-mono)">2"-PTFE150-PLP-7001 (From A-600)</text>
        ${this.renderStreamBadge("701", 120, 280)}

        <!-- 2"-PTFE150-CAA-7002 (S702): Calcium Aluminate Powder Feeder into R-701 -->
        <path d="M 440 180 L 440 280" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("702")} stroke-width="3.5" stroke-dasharray="5,2" />
        <text x="450" y="210" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-CAA-7002</text>
        ${this.renderStreamBadge("702", 440, 230)}

        <!-- 2"-PTFE150-PAC-7004 (S704): Basified Solution from R-701 to Pump P-701 -->
        <path d="M 440 450 L 440 520 L 580 520" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("704")} stroke-width="4" />
        <text x="450" y="510" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7004</text>
        ${this.renderStreamBadge("704", 510, 520)}

        <!-- 2"-PTFE150-PAC-7005 (S705): Pump P-701 Discharge into Filter FP-701 -->
        <path d="M 630 520 L 680 520 L 680 470" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("705")} stroke-width="4" />
        <text x="635" y="505" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7005</text>
        ${this.renderStreamBadge("705", 655, 520)}

        <!-- 2"-PTFE150-PAC-7006 (S706): Filtered PAC into Maturation Vessel R-702 -->
        <path d="M 750 420 L 800 420 L 800 320 L 860 320" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("706")} stroke-width="4" />
        <text x="755" y="410" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7006</text>
        ${this.renderStreamBadge("706", 800, 370)}

        <!-- 2"-PTFE150-PAC-7007 (S707): Aging Tank R-702 to Pump P-702 -->
        <path d="M 945 450 L 945 520 L 1080 520" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("707")} stroke-width="4" />
        <text x="955" y="510" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7007</text>
        ${this.renderStreamBadge("707", 1010, 520)}

        <!-- 2"-PTFE150-PAC-7008 (S708): Pump P-702 to Product Cooler E-701 -->
        <path d="M 1130 520 L 1180 520 L 1180 460" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("708")} stroke-width="4" />
        <text x="1135" y="505" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7008</text>
        ${this.renderStreamBadge("708", 1155, 520)}

        <!-- 2"-PTFE150-PAC-7009 (S709): Cooled PAC into Product Storage TK-702 -->
        <path d="M 1230 420 L 1300 420 L 1300 320 L 1360 320" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("709")} stroke-width="4" />
        <text x="1235" y="410" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-PTFE150-PAC-7009</text>
        ${this.renderStreamBadge("709", 1300, 370)}

        <!-- 2"-PTFE150-PAC-7010 (S710): Tanker Loadout Line from TK-702 -->
        <path d="M 1480 480 L 1480 620 L 1580 620" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("710")} stroke-width="4" />
        <text x="1410" y="610" fill="var(--text-cyan)" font-size="11" font-weight="700" font-family="var(--font-mono)">2"-PTFE150-PAC-7010 &rarr; Product Tanker Loadout (S710)</text>
        ${this.renderStreamBadge("710", 1520, 620)}

        <!-- Utility Cooling Water Lines to E-701 -->
        <path d="M 1205 320 L 1205 395" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("7010")} stroke-width="2.5" stroke-dasharray="4,2" />
        <text x="1215" y="350" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-CWS-7010</text>
        <path d="M 1205 445 L 1205 500" class="pipeline pipe-cooling-water interactive-stream" ${this.getStreamTooltipAttrs("7011")} stroke-width="2.5" stroke-dasharray="4,2" />
        <text x="1215" y="480" fill="var(--text-tertiary)" font-size="9" font-family="var(--font-mono)">2"-CS150-CWR-7011</text>
      </g>

      <!-- EQUIPMENT LAYER (ISO 10628-2) -->
      <g class="layer-equipment" style="display: ${this.layers.equipment ? 'inline' : 'none'};">
        <!-- AlCl3 Feed Tank TK-701 -->
        <g class="equipment-group" data-tag="TK-701" transform="translate(100, 260)" style="cursor: pointer;">
          <path d="M 0 15 C 0 5, 70 5, 70 15" class="equipment-dished-head" />
          <rect x="0" y="15" width="70" height="90" class="equipment-body" />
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
          <text x="90" y="145" class="equipment-name-label" font-size="9">Target Basicity: 48.5%</text>
        </g>

        <!-- Reactor Discharge Pump P-701 -->
        <g class="equipment-group" data-tag="P-701" transform="translate(580, 500)" style="cursor: pointer;">
          <circle cx="18" cy="18" r="14" class="equipment-body" />
          <text x="18" y="22" class="equipment-tag-label" font-size="8">P-701</text>
        </g>

        <!-- Clarification Filter FP-701 -->
        <g class="equipment-group" data-tag="FP-701" transform="translate(680, 390)" style="cursor: pointer;">
          <rect x="0" y="0" width="70" height="70" class="equipment-body" />
          <line x1="15" y1="10" x2="15" y2="60" stroke="var(--border-strong)" stroke-width="2" />
          <line x1="35" y1="10" x2="35" y2="60" stroke="var(--border-strong)" stroke-width="2" />
          <line x1="55" y1="10" x2="55" y2="60" stroke="var(--border-strong)" stroke-width="2" />
          <text x="35" y="40" class="equipment-tag-label" font-size="10">FP-701</text>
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
          <text x="90" y="145" class="equipment-name-label" font-size="9">60°C Ageing (2 Hours)</text>
        </g>

        <!-- Product Pump P-702 -->
        <g class="equipment-group" data-tag="P-702" transform="translate(1080, 500)" style="cursor: pointer;">
          <circle cx="18" cy="18" r="14" class="equipment-body" />
          <text x="18" y="22" class="equipment-tag-label" font-size="8">P-702</text>
        </g>

        <!-- Shell & Tube Product Cooler E-701 -->
        <g class="equipment-group" data-tag="E-701" transform="translate(1180, 395)" style="cursor: pointer;">
          <circle cx="25" cy="25" r="25" class="equipment-body" />
          <line x1="0" y1="25" x2="50" y2="25" stroke="var(--color-cyan)" stroke-width="3" />
          <line x1="25" y1="0" x2="25" y2="18" stroke="var(--color-blue)" stroke-width="2" />
          <line x1="25" y1="32" x2="25" y2="50" stroke="var(--color-blue)" stroke-width="2" />
          <text x="25" y="65" class="equipment-tag-label" font-size="10">E-701</text>
        </g>

        <!-- Finished PAC Product Storage Tank TK-702 -->
        <g class="equipment-group" data-tag="TK-702" transform="translate(1360, 270)" style="cursor: pointer;">
          <path d="M 0 30 C 0 10, 180 10, 180 30" class="equipment-dished-head" stroke="var(--color-cyan)" stroke-width="2.5" />
          <rect x="0" y="30" width="180" height="190" class="equipment-body" style="stroke: var(--color-cyan); stroke-width: 2.5;" />
          <line x1="165" y1="40" x2="165" y2="210" stroke="var(--text-secondary)" stroke-width="2" />
          <rect x="10" y="90" width="160" height="125" fill="rgba(6, 182, 212, 0.18)" />
          <text x="90" y="115" class="equipment-tag-label" font-size="16">TK-702</text>
          <text x="90" y="135" class="equipment-name-label" font-size="11" style="fill: var(--color-cyan); font-weight: 800;">Finished PAC Storage</text>
          <text x="90" y="155" class="equipment-name-label" font-size="10">30,000 TPA Design (18% Al2O3)</text>
        </g>
      </g>

      <!-- INSTRUMENTATION LAYER -->
      <g class="layer-instrumentation" style="display: ${this.layers.instrumentation ? 'inline' : 'none'};">
        <!-- pHIC-701 Basification pH Controller -->
        <g class="instrument-bubble" data-tag="pHIC-701" transform="translate(380, 210)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="22" class="instrument-circle" />
          <line x1="-22" y1="0" x2="22" y2="0" class="instrument-divider" />
          <text x="0" y="-5" class="instrument-tag-text" font-size="9">pHIC</text>
          <text x="0" y="12" class="instrument-tag-text" font-size="10">701</text>
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-pHIC-701" class="instrument-val-text" font-size="10">4.10 pH</text>
        </g>

        <!-- TIC-701 Basification Temp -->
        <g class="instrument-bubble" data-tag="TIC-701" transform="translate(560, 220)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">TIC</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">701</text>
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-TIC-701" class="instrument-val-text" font-size="9">65.0 °C</text>
        </g>

        <!-- LT-701 Storage Tank Level -->
        <g class="instrument-bubble" data-tag="LT-701" transform="translate(1500, 230)" style="cursor: pointer;">
          <circle cx="0" cy="0" r="20" class="instrument-circle" />
          <line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" />
          <text x="0" y="-4" class="instrument-tag-text" font-size="9">LT</text>
          <text x="0" y="11" class="instrument-tag-text" font-size="9">701</text>
          <rect x="-28" y="24" width="56" height="16" rx="4" fill="var(--bg-surface-0)" stroke="var(--border-medium)" />
          <text x="0" y="36" id="val-LT-701" class="instrument-val-text" font-size="9">78.5 %</text>
        </g>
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

    // 6. Zoom Controls
    const zoomInBtn = this.container.querySelector("#pid-zoom-in");
    const zoomOutBtn = this.container.querySelector("#pid-zoom-out");
    const zoomResetBtn = this.container.querySelector("#pid-zoom-reset");
    if (zoomInBtn) zoomInBtn.addEventListener("click", () => this.zoomIn());
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => this.zoomOut());
    if (zoomResetBtn) zoomResetBtn.addEventListener("click", () => this.resetView());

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
        el.textContent = `${inst.pv.toFixed(1)} ${inst.engineeringUnits || ''}`;
      }
    }
  }
}
