/**
 * INTERACTIVE MASTER PROCESS FLOW DIAGRAM (PFD) RENDERER
 * Vector SVG Canvas with ISO 10628-2 Standard Chemical Engineering Symbols,
 * Two-Row Site-Aligned Layout (matching layout_16.07.26.pdf & 3D Plant Twin),
 * Central Pipe Rack Corridor, Bunded HCl Containment, & ASME A13.1 Color Coding.
 */

import { IsoEquipmentSymbols } from './isoEquipmentSymbols.js';
import { PipSymbols } from './pipSymbols.js?v=3.2.0';

export class PfdRenderer {
  constructor(containerId, engine, onSelectStream, onSelectEquipment) {
    this.container = document.getElementById(containerId);
    this.engine = engine;
    this.onSelectStream = onSelectStream;
    this.onSelectEquipment = onSelectEquipment;

    const isMobile = window.innerWidth <= 768;
    this.showSheetPane = window.innerWidth > 1024;
    this.zoom = isMobile ? 0.5 : 1.0;
    this.panX = isMobile ? 10 : 0;
    this.panY = isMobile ? 20 : 0;
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;

    this.initSvg();
    this.setupInteractions();
    if (isMobile) this.updateTransform();
  }

  getStreamTooltipBody(s) {
    const compText = s.comp ? Object.entries(s.comp).slice(0, 3).map(([c, f]) => `${c}: ${(f * 100).toFixed(1)}%`).join(', ') : '';
    return `
      <div style="font-family: var(--font-mono); font-size: 11px; line-height: 1.5;">
        <div><strong>Spec:</strong> ${s.lineSpec || 'N/A'}</div>
        <div><strong>Flow:</strong> ${s.massFlowKgH ? s.massFlowKgH.toFixed(1) : '—'} kg/h (${s.volFlowM3H ? s.volFlowM3H.toFixed(2) + ' m³/h' : ''})</div>
        <div><strong>Temp / Press:</strong> ${s.temperatureC ? s.temperatureC.toFixed(1) : '—'} °C / ${s.pressureBara ? s.pressureBara.toFixed(2) : '—'} bara</div>
        <div><strong>Enthalpy (H):</strong> ${s.enthalpyKw !== undefined ? s.enthalpyKw.toFixed(2) : '—'} kW</div>
        <div><strong>Route:</strong> ${s.fromUnit || 'Plant Boundary'} &rarr; ${s.toUnit || 'Next Area'}</div>
        ${compText ? `<div><strong>Major:</strong> ${compText}</div>` : ''}
        <div style="color: var(--color-cyan); margin-top: 4px; font-size: 10px;">&bull; Click to inspect stream in side drawer</div>
      </div>
    `;
  }

  getStreamTooltipAttrs(streamId) {
    const s = this.engine ? this.engine.getStream(streamId) : null;
    if (!s) return `data-stream="${streamId}"`;
    const title = `Stream S-${s.id}: ${s.name}`;
    const cat = `${(s.phase || 'Process').toUpperCase()} | Area ${s.area} | ${s.lineSpec || ''}`;
    const body = this.getStreamTooltipBody(s).replace(/"/g, '&quot;');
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

  initSvg() {
    // =========================================================================
    // NORTH ROW (West -> East): Areas 100 -> 200 -> 300 -> 400
    // =========================================================================
    const crusher = IsoEquipmentSymbols.renderCrusher({ tag: 'CR-101', name: 'Jaw Crusher', x: 95, y: 125 });
    const dayBin = IsoEquipmentSymbols.renderSilo({ tag: 'BN-101', name: 'Bauxite Day Bin', x: 225, y: 105, level: 75 });
    const kiln = IsoEquipmentSymbols.renderRotaryKiln({ tag: 'RK-201', name: 'Rotary Calciner (870°C)', x: 385, y: 170, tempC: 870 });
    const cyclone = IsoEquipmentSymbols.renderCyclone({ tag: 'CY-301', name: 'Gas Cyclone', x: 785, y: 95 });
    const baghouse = IsoEquipmentSymbols.renderBaghouse({ tag: 'BH-301', name: 'Pulse-Jet Baghouse', x: 905, y: 85, deltaP: 250 });
    const scrubber = IsoEquipmentSymbols.renderScrubber({ tag: 'SC-301', name: 'Caustic Scrubber', x: 1035, y: 65 });
    const magSep = IsoEquipmentSymbols.renderMagneticSeparator({ tag: 'MS-401', name: 'Magnetic Drum', x: 1345, y: 145 });

    // =========================================================================
    // SOUTH ROW (West -> East): Area 500 -> Area 600 -> HCl Bund -> Area 700
    // =========================================================================
    const sump = IsoEquipmentSymbols.renderTank({ tag: 'TK-501', name: 'Slurry Mixing Tank', x: 90, y: 555, level: 68 });
    const pump501 = IsoEquipmentSymbols.renderPump({ tag: 'P-501', name: 'Slurry Pump', x: 195, y: 585 });
    const hydrocyclone = IsoEquipmentSymbols.renderHydrocyclone({ tag: 'HC-501', name: 'Hydrocyclone', x: 285, y: 495 });
    const ballMill = IsoEquipmentSymbols.renderBallMill({ tag: 'ML-501', name: 'Wet Grinding Mill', x: 240, y: 695 });

    const r601 = IsoEquipmentSymbols.renderCstrReactor({ tag: 'R-601', name: 'Digester 1 (120°C)', x: 505, y: 540, tempC: 120, level: 76 });
    const r602 = IsoEquipmentSymbols.renderCstrReactor({ tag: 'R-602', name: 'Digester 2 (120°C)', x: 635, y: 540, tempC: 120, level: 74 });
    const filterPress = IsoEquipmentSymbols.renderFilterPress({ tag: 'FP-601', name: 'Membrane Filter Press', x: 770, y: 550 });
    const silicaSilo = IsoEquipmentSymbols.renderSilo({ tag: 'BN-601', name: 'Silica Cake Bin', x: 770, y: 715, level: 52 });
    const acidTank = IsoEquipmentSymbols.renderTank({ tag: 'TK-601', name: '32% HCl Storage', x: 965, y: 615, level: 82 });

    const hopper = IsoEquipmentSymbols.renderSilo({ tag: 'H-701', name: 'Aluminate Hopper', x: 1135, y: 430, level: 65 });
    const r701 = IsoEquipmentSymbols.renderCstrReactor({ tag: 'R-701', name: 'Basification Reactor', x: 1135, y: 565, tempC: 70, level: 80 });
    const r702 = IsoEquipmentSymbols.renderCstrReactor({ tag: 'R-702', name: 'Maturation (Al13)', x: 1265, y: 565, tempC: 75, level: 85 });
    const cooler = IsoEquipmentSymbols.renderCooler({ tag: 'E-701', name: 'Product Cooler', x: 1385, y: 590 });
    const pacTank = IsoEquipmentSymbols.renderTank({ tag: 'TK-702', name: 'Finished PAC (3,580 kg/h)', x: 1495, y: 555, level: 88 });

    // Exact Nozzle Coordinates for Crisp Orthogonal Snapping
    const nCR = crusher.nozzles;
    const nBN = dayBin.nozzles;
    const nRK = kiln.nozzles;
    const nCY = cyclone.nozzles;
    const nBH = baghouse.nozzles;
    const nSC = scrubber.nozzles;
    const nMS = magSep.nozzles;
    const nTK5 = sump.nozzles;
    const nP5 = pump501.nozzles;
    const nHC = hydrocyclone.nozzles;
    const nML = ballMill.nozzles;
    const nTK6 = acidTank.nozzles;
    const nR61 = r601.nozzles;
    const nR62 = r602.nozzles;
    const nFP = filterPress.nozzles;
    const nBN6 = silicaSilo.nozzles;
    const nH7 = hopper.nozzles;
    const nR71 = r701.nozzles;
    const nR72 = r702.nozzles;
    const nE7 = cooler.nozzles;
    const nTK7 = pacTank.nozzles;

    this.container.innerHTML = `
      <div class="pfd-workspace" style="display: flex; flex-direction: column; width: 100%; height: 100%; position: relative; overflow: hidden;">
        <!-- MINIMALIST PFD SUB-HEADER & CONTROLS -->
        <div class="pid-toolbar" style="height: 48px; min-height: 48px; background: #ffffff; border-bottom: 1px solid #e5e5e5; display: flex; align-items: center; justify-content: space-between; padding-inline: var(--space-4); z-index: 10;">
          <div style="display: flex; align-items: center; gap: var(--space-3); min-width: 0;">
            <span style="font-size: 12.5px; font-weight: 600; color: var(--text-primary); font-family: var(--font-display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Master Plant Process Flow Diagram (Areas 100–700)</span>
          </div>
          <div style="display: flex; gap: 4px; align-items: center;">
            <button id="pfd-zoom-in" class="btn-control" style="height: 28px; width: 28px; min-height: 28px; padding: 0; justify-content: center; font-size: 13px;">+</button>
            <button id="pfd-zoom-out" class="btn-control" style="height: 28px; width: 28px; min-height: 28px; padding: 0; justify-content: center; font-size: 13px;">-</button>
            <button id="pfd-zoom-reset" class="btn-control" style="height: 28px; min-height: 28px; padding-inline: 8px; font-size: 10.5px;">Reset</button>
            <button id="pfd-toggle-sheet-pane" class="btn-control ${this.showSheetPane ? 'btn-primary' : ''}" style="height: 28px; min-height: 28px; padding-inline: 10px; font-size: 10.5px;">Sheet Block</button>
          </div>
        </div>

        <div class="flowsheet-sheet-layout">
          <div class="flowsheet-svg-container flowsheet-canvas-area" id="pfd-canvas-wrap">
            <svg id="pfd-svg" class="flowsheet-svg" viewBox="0 0 1860 910" preserveAspectRatio="xMidYMid meet">
              <defs>
                <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" class="svg-grid-pattern" />
                </pattern>
                <marker id="arrow-bauxite" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pipe-bauxite-slurry)" />
                </marker>
                <marker id="arrow-calcined" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pipe-calcined-ore)" />
                </marker>
                <marker id="arrow-yellow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#eab308" />
                </marker>
                <marker id="arrow-pac" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pipe-pac-product)" />
                </marker>
                <marker id="arrow-gas" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--pipe-flue-gas)" />
                </marker>
                <marker id="arrow-water" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#16a34a" />
                </marker>
                <marker id="arrow-effluent" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
                </marker>
                <marker id="arrow-cyan" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-cyan)" />
                </marker>

                ${PipSymbols.getDefs()}
              </defs>

              <rect width="100%" height="100%" fill="url(#grid-pattern)" />

              <g id="pfd-transform-group">
                ${PipSymbols.renderCadFrame({ width: 1860, height: 910 })}

                <g id="pfd-sheet-content" transform="translate(96, 16)">
                <!-- SITE ZONING LAYER (Minimal Monochrome Drafting Boxes) -->
                <g id="pfd-zones-layer">
                  <!-- North Row Zones -->
                  <rect x="35" y="40" width="285" height="275" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="50" y="60" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 100: RAW ORE COMMINUTION</text>

                  <rect x="340" y="40" width="320" height="275" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="355" y="60" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 200: PYRO-PROCESSING</text>

                  <rect x="680" y="40" width="500" height="275" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="695" y="60" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 300: FLUE GAS &amp; SCRUBBING</text>

                  <rect x="1200" y="40" width="380" height="275" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="1215" y="60" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 400: MAGNETIC SEPARATION</text>

                  <!-- Central Pipe Rack & Access Spine Corridor -->
                  <rect x="35" y="335" width="1545" height="58" rx="4" fill="#fafafa" stroke="#d0d1d2" stroke-width="1" />
                  <text x="810" y="352" fill="#5c5e62" font-family="var(--font-hud)" font-size="10.5" font-weight="700" letter-spacing="0.06em" text-anchor="middle">CENTRAL PIPE RACK &amp; INTER-AREA UTILITY CORRIDOR</text>

                  <!-- South Row Zones -->
                  <rect x="35" y="410" width="415" height="455" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="50" y="430" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 500: WET GRINDING &amp; CLASSIFICATION</text>

                  <rect x="470" y="410" width="435" height="455" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="485" y="430" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 600: LEACHING &amp; FILTRATION</text>

                  <!-- Bunded 32% HCl Containment Zone -->
                  <rect x="920" y="410" width="160" height="455" rx="4" fill="rgba(180, 83, 9, 0.03)" stroke="#b45309" stroke-width="1.2" stroke-dasharray="6,3" />
                  <text x="1000" y="430" fill="#b45309" font-family="var(--font-alarm)" font-size="10" font-weight="700" letter-spacing="0.04em" text-anchor="middle">HCl BUND (110%)</text>
                  <rect x="942" y="595" width="116" height="125" rx="3" fill="rgba(180, 83, 9, 0.04)" stroke="#b45309" stroke-width="1.2" />
                  <text x="1000" y="712" fill="#b45309" font-family="var(--font-alarm)" font-size="9" font-weight="700" text-anchor="middle">ACID DIKE WALL</text>

                  <rect x="1095" y="410" width="490" height="455" rx="4" fill="rgba(23, 26, 32, 0.015)" stroke="#d0d1d2" stroke-width="1" stroke-dasharray="6,4" />
                  <text x="1110" y="430" fill="#5c5e62" font-family="var(--font-hud)" font-size="11.5" font-weight="700" letter-spacing="0.04em">AREA 700: BASIFICATION, COOLING &amp; PAC STORAGE</text>
                </g>

            <!-- PIPELINES LAYER (Strict Orthogonal Nozzle-Snapped Routing) -->
            <g id="pfd-pipelines-layer">
              <!-- S101: Raw Bauxite Storage -> CR-101 -->
              <path d="M 45 130 L ${nCR.feedIn.x} ${nCR.feedIn.y}" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("101")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M 45 130 L ${nCR.feedIn.x} ${nCR.feedIn.y}" class="pipeline-flow pipe-bauxite-ore" stroke-width="4" />

              <!-- S102: CR-101 Discharge -> Day Bin BN-101 -->
              <path d="M ${nCR.dischargeOut.x} ${nCR.dischargeOut.y} L ${nCR.dischargeOut.x} 240 L 190 240 L 190 95 L ${nBN.feedIn.x} 95 L ${nBN.feedIn.x} ${nBN.feedIn.y}" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("102")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nCR.dischargeOut.x} ${nCR.dischargeOut.y} L ${nCR.dischargeOut.x} 240 L 190 240 L 190 95 L ${nBN.feedIn.x} 95 L ${nBN.feedIn.x} ${nBN.feedIn.y}" class="pipeline-flow pipe-bauxite-ore" stroke-width="4" />

              <!-- S104: BN-101 -> Rotary Kiln RK-201 Feed End -->
              <path d="M ${nBN.dischargeOut.x} ${nBN.dischargeOut.y} L ${nBN.dischargeOut.x} 250 L 360 250 L 360 ${nRK.feedIn.y} L ${nRK.feedIn.x} ${nRK.feedIn.y}" class="pipeline pipe-bauxite-ore interactive-stream" ${this.getStreamTooltipAttrs("104")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nBN.dischargeOut.x} ${nBN.dischargeOut.y} L ${nBN.dischargeOut.x} 250 L 360 250 L 360 ${nRK.feedIn.y} L ${nRK.feedIn.x} ${nRK.feedIn.y}" class="pipeline-flow pipe-bauxite-ore" stroke-width="4" />

              <!-- S201: LPG Fuel Gas Supply (ASME Yellow) -> Kiln Burner -->
              <path d="M 645 275 L ${nRK.burnerIn.x} 275 L ${nRK.burnerIn.x} ${nRK.burnerIn.y}" class="pipeline interactive-stream" style="stroke: #eab308;" ${this.getStreamTooltipAttrs("201")} stroke-width="3.5" marker-end="url(#arrow-yellow)" />
              ${PipSymbols.use('pip-flame-arrestor', 628, 275, { scale: 0.36, label: 'FA-201', labelDy: -14 })}
              ${PipSymbols.use('pip-shutdown-valve', nRK.burnerIn.x, 256, { scale: 0.36, rotate: -90, cls: 'pip-safety', label: 'SDV-201', labelDx: -30, labelDy: 3 })}
              ${PipSymbols.use('pip-control-valve', nRK.burnerIn.x, 226, { scale: 0.36, rotate: -90, cls: 'pip-control', label: 'FV-201', labelDx: -28, labelDy: 3 })}

              <!-- S202: Combustion Air -> Kiln Burner -->
              <path d="M 645 206 L ${nRK.burnerIn.x} ${nRK.burnerIn.y}" class="pipeline pipe-process-water interactive-stream" style="stroke: #38bdf8;" ${this.getStreamTooltipAttrs("202")} stroke-width="3" marker-end="url(#arrow-cyan)" />

              <!-- S203: Hot Kiln Exhaust -> Gas Cooler/Condenser CL-301 -->
              <path d="M ${nRK.flueGasOut.x} ${nRK.flueGasOut.y} L ${nRK.flueGasOut.x} 115 L 690 115 L 690 132" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("203")} stroke-width="4" marker-end="url(#arrow-gas)" />
              <path d="M ${nRK.flueGasOut.x} ${nRK.flueGasOut.y} L ${nRK.flueGasOut.x} 115 L 690 115 L 690 132" class="pipeline-flow pipe-flue-gas" stroke-width="4" />

              <!-- S3012: CL-301 Bottom Condensate Drain (CONDENSA 153.2 kg/h) -->
              <path d="M 714 198 L 714 268 L 760 268" class="pipeline interactive-stream" style="stroke: #0284c7;" ${this.getStreamTooltipAttrs("3012")} stroke-width="3" marker-end="url(#arrow-effluent)" />
              ${PipSymbols.use('pip-drain', 738, 268, { scale: 0.34 })}

              <!-- S302: Cooled Dry Flue Gas CL-301 -> Cyclone CY-301 -->
              <path d="M 738 158 L 760 158 L 760 ${nCY.gasIn.y} L ${nCY.gasIn.x} ${nCY.gasIn.y}" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("302")} stroke-width="4" marker-end="url(#arrow-gas)" />
              <path d="M 738 158 L 760 158 L 760 ${nCY.gasIn.y} L ${nCY.gasIn.x} ${nCY.gasIn.y}" class="pipeline-flow pipe-flue-gas" stroke-width="4" />

              <!-- S303: CY-301 Clean Vortex -> Baghouse BH-301 -->
              <path d="M ${nCY.cleanGasOut.x} ${nCY.cleanGasOut.y} L ${nCY.cleanGasOut.x} 75 L 880 75 L 880 ${nBH.gasIn.y} L ${nBH.gasIn.x} ${nBH.gasIn.y}" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("303")} stroke-width="4" marker-end="url(#arrow-gas)" />
              <path d="M ${nCY.cleanGasOut.x} ${nCY.cleanGasOut.y} L ${nCY.cleanGasOut.x} 75 L 880 75 L 880 ${nBH.gasIn.y} L ${nBH.gasIn.x} ${nBH.gasIn.y}" class="pipeline-flow pipe-flue-gas" stroke-width="4" />

              <!-- S3015: Pulse-Jet Instrument Air -> Baghouse BH-301 -->
              <path d="M 940 50 L 940 85" class="pipeline pipe-process-water interactive-stream" style="stroke: #38bdf8;" ${this.getStreamTooltipAttrs("3015")} stroke-width="2.5" stroke-dasharray="4,2" marker-end="url(#arrow-cyan)" />

              <!-- S304: CY-301 Knockout Dust -->
              <path d="M ${nCY.dustOut.x} ${nCY.dustOut.y} L ${nCY.dustOut.x} 230 L 775 230" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("304")} stroke-width="2.5" stroke-dasharray="4,2" marker-end="url(#arrow-calcined)" />

              <!-- S305: BH-301 Clean Plenum -> Scrubber SC-301 -->
              <path d="M ${nBH.cleanGasOut.x} ${nBH.cleanGasOut.y} L ${nBH.cleanGasOut.x} 62 L 1010 62 L 1010 ${nSC.gasIn.y} L ${nSC.gasIn.x} ${nSC.gasIn.y}" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("305")} stroke-width="4" marker-end="url(#arrow-gas)" />
              <path d="M ${nBH.cleanGasOut.x} ${nBH.cleanGasOut.y} L ${nBH.cleanGasOut.x} 62 L 1010 62 L 1010 ${nSC.gasIn.y} L ${nSC.gasIn.x} ${nSC.gasIn.y}" class="pipeline-flow pipe-flue-gas" stroke-width="4" />

              <!-- S306: BH-301 Recovered Dust -->
              <path d="M ${nBH.dustOut.x} ${nBH.dustOut.y} L ${nBH.dustOut.x} 230 L 980 230" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("306")} stroke-width="2.5" stroke-dasharray="4,2" marker-end="url(#arrow-calcined)" />

              <!-- S3013: Scrubber Water Supply (ASME Green) -->
              <path d="M 1140 ${nSC.liquidIn.y} L ${nSC.liquidIn.x} ${nSC.liquidIn.y}" class="pipeline interactive-stream" style="stroke: #16a34a;" ${this.getStreamTooltipAttrs("3013")} stroke-width="3" marker-end="url(#arrow-water)" />

              <!-- S3014: Scrubber Effluent -> ETP (Blue) -->
              <path d="M ${nSC.effluentOut.x} ${nSC.effluentOut.y} L ${nSC.effluentOut.x} 245 L 1145 245" class="pipeline interactive-stream" style="stroke: #0284c7;" ${this.getStreamTooltipAttrs("3014")} stroke-width="3" marker-end="url(#arrow-effluent)" />

              <!-- S310: Scrubber SC-301 Stack Emission -->
              <path d="M ${nSC.cleanGasOut.x} ${nSC.cleanGasOut.y} L ${nSC.cleanGasOut.x} 18 L 1140 18" class="pipeline pipe-flue-gas interactive-stream" ${this.getStreamTooltipAttrs("310")} stroke-width="4" marker-end="url(#arrow-gas)" />
              <path d="M ${nSC.cleanGasOut.x} ${nSC.cleanGasOut.y} L ${nSC.cleanGasOut.x} 18 L 1140 18" class="pipeline-flow pipe-flue-gas" stroke-width="4" />

              <!-- S205: Calcined Ore from Kiln -> Area 400 MS-401 (Routed cleanly below Area 300) -->
              <path d="M ${nRK.dischargeOut.x} ${nRK.dischargeOut.y} L ${nRK.dischargeOut.x} 298 L 1280 298 L 1280 120 L ${nMS.feedIn.x} 120 L ${nMS.feedIn.x} ${nMS.feedIn.y}" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("205")} stroke-width="4" marker-end="url(#arrow-calcined)" />
              <path d="M ${nRK.dischargeOut.x} ${nRK.dischargeOut.y} L ${nRK.dischargeOut.x} 298 L 1280 298 L 1280 120 L ${nMS.feedIn.x} 120 L ${nMS.feedIn.x} ${nMS.feedIn.y}" class="pipeline-flow pipe-calcined-solids" stroke-width="4" />

              <!-- S404: MS-401 Magnetite Byproduct -->
              <path d="M ${nMS.magOut.x} ${nMS.magOut.y} L ${nMS.magOut.x} 270 L 1510 270" class="pipeline pipe-magnetite interactive-stream" ${this.getStreamTooltipAttrs("404")} stroke-width="3.5" marker-end="url(#arrow-calcined)" />

              <!-- S403: MS-401 Non-Mag Clean Ore -> Central Pipe Rack Corridor -> Area 500 TK-501 -->
              <path d="M ${nMS.nonMagOut.x} ${nMS.nonMagOut.y} L ${nMS.nonMagOut.x} 366 L 62 366 L 62 595 L 90 595" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("403")} stroke-width="4" marker-end="url(#arrow-calcined)" />
              <path d="M ${nMS.nonMagOut.x} ${nMS.nonMagOut.y} L ${nMS.nonMagOut.x} 366 L 62 366 L 62 595 L 90 595" class="pipeline-flow pipe-calcined-solids" stroke-width="4" />

              <!-- S502: Process Water (ASME Green) -> TK-501 -->
              <path d="M ${nTK5.inlet.x} 465 L ${nTK5.inlet.x} ${nTK5.inlet.y}" class="pipeline interactive-stream" style="stroke: #16a34a;" ${this.getStreamTooltipAttrs("502")} stroke-width="3" marker-end="url(#arrow-water)" />
              ${PipSymbols.use('pip-control-valve', nTK5.inlet.x, 530, { scale: 0.42, rotate: 90, cls: 'pip-control', label: '500-CV-501', labelDx: 40, labelDy: 3 })}

              <!-- S503: TK-501 -> Centrifugal Slurry Pump P-501 -->
              <path d="M ${nTK5.outlet.x} ${nTK5.outlet.y} L ${nP5.suction.x} ${nP5.suction.y}" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("503")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nTK5.outlet.x} ${nTK5.outlet.y} L ${nP5.suction.x} ${nP5.suction.y}" class="pipeline-flow pipe-slurry" stroke-width="4" />

              <!-- S504: P-501 -> Hydrocyclone HC-501 -->
              <path d="M ${nP5.discharge.x} ${nP5.discharge.y} L ${nP5.discharge.x} ${nHC.feedIn.y} L ${nHC.feedIn.x} ${nHC.feedIn.y}" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("504")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nP5.discharge.x} ${nP5.discharge.y} L ${nP5.discharge.x} ${nHC.feedIn.y} L ${nHC.feedIn.x} ${nHC.feedIn.y}" class="pipeline-flow pipe-slurry" stroke-width="4" />
              ${PipSymbols.use('pip-check-valve', nP5.discharge.x, 552, { scale: 0.40, rotate: -90, label: 'NRV-501', labelDx: -30, labelDy: 3 })}

              <!-- S507: HC-501 Underflow -> Wet Grinding Mill ML-501 -->
              <path d="M ${nHC.underflowOut.x} ${nHC.underflowOut.y} L ${nHC.underflowOut.x} 675 L 220 675 L 220 ${nML.solidsIn.y} L ${nML.solidsIn.x} ${nML.solidsIn.y}" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("507")} stroke-width="3" stroke-dasharray="4,2" marker-end="url(#arrow-bauxite)" />

              <!-- S505: ML-501 Discharge -> Recycle to TK-501 -->
              <path d="M ${nML.dischargeOut.x} ${nML.dischargeOut.y} L 385 ${nML.dischargeOut.y} L 385 810 L 120 810 L 120 620" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("505")} stroke-width="3.5" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nML.dischargeOut.x} ${nML.dischargeOut.y} L 385 ${nML.dischargeOut.y} L 385 810 L 120 810 L 120 620" class="pipeline-flow pipe-slurry" stroke-width="3.5" />

              <!-- S506: HC-501 Overflow -> Area 600 R-601 -->
              <path d="M ${nHC.overflowOut.x} ${nHC.overflowOut.y} L ${nHC.overflowOut.x} 460 L ${nR61.slurryIn.x} 460 L ${nR61.slurryIn.x} ${nR61.slurryIn.y}" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("506")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nHC.overflowOut.x} ${nHC.overflowOut.y} L ${nHC.overflowOut.x} 460 L ${nR61.slurryIn.x} 460 L ${nR61.slurryIn.x} ${nR61.slurryIn.y}" class="pipeline-flow pipe-slurry" stroke-width="4" />

              <!-- S601: 32% HCl (ASME Yellow) from Bunded TK-601 -> R-601 -->
              <path d="M ${nTK6.outlet.x} ${nTK6.outlet.y} L 1055 ${nTK6.outlet.y} L 1055 480 L ${nR61.acidIn.x} 480 L ${nR61.acidIn.x} ${nR61.acidIn.y}" class="pipeline interactive-stream" style="stroke: #eab308;" ${this.getStreamTooltipAttrs("601")} stroke-width="4" marker-end="url(#arrow-yellow)" />
              <path d="M ${nTK6.outlet.x} ${nTK6.outlet.y} L 1055 ${nTK6.outlet.y} L 1055 480 L ${nR61.acidIn.x} 480 L ${nR61.acidIn.x} ${nR61.acidIn.y}" class="pipeline-flow" style="stroke: #fef08a;" stroke-width="4" />
              ${PipSymbols.use('pip-shutdown-valve', 890, 480, { scale: 0.44, cls: 'pip-safety', label: 'SDV-601', labelDy: -22 })}
              ${PipSymbols.use('pip-control-valve', 830, 480, { scale: 0.44, cls: 'pip-control', label: 'FCV-601', labelDy: -22 })}

              <!-- R-601 / R-602 Overhead Pressure Safety Valves -->
              <path d="M 562 554 L 562 538" class="pipeline" stroke="#dc2626" stroke-width="2" />
              ${PipSymbols.use('pip-pressure-safety-valve', 562, 526, { scale: 0.36, cls: 'pip-safety', label: 'PSV-601', labelDx: 12, labelDy: -18 })}
              <path d="M 692 554 L 692 538" class="pipeline" stroke="#dc2626" stroke-width="2" />
              ${PipSymbols.use('pip-pressure-safety-valve', 692, 526, { scale: 0.36, cls: 'pip-safety', label: 'PSV-602', labelDx: 12, labelDy: -18 })}

              <!-- S602: R-601 -> R-602 -->
              <path d="M ${nR61.dischargeOut.x} ${nR61.dischargeOut.y} L ${nR61.dischargeOut.x} 660 L 615 660 L 615 ${nR62.slurryIn.y} L ${nR62.slurryIn.x} ${nR62.slurryIn.y}" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("602")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nR61.dischargeOut.x} ${nR61.dischargeOut.y} L ${nR61.dischargeOut.x} 660 L 615 660 L 615 ${nR62.slurryIn.y} L ${nR62.slurryIn.x} ${nR62.slurryIn.y}" class="pipeline-flow pipe-slurry" stroke-width="4" />

              <!-- S605: R-602 -> Filter Press FP-601 -->
              <path d="M ${nR62.dischargeOut.x} ${nR62.dischargeOut.y} L ${nR62.dischargeOut.x} 660 L 745 660 L 745 ${nFP.slurryIn.y} L ${nFP.slurryIn.x} ${nFP.slurryIn.y}" class="pipeline pipe-slurry interactive-stream" ${this.getStreamTooltipAttrs("605")} stroke-width="4" marker-end="url(#arrow-bauxite)" />
              <path d="M ${nR62.dischargeOut.x} ${nR62.dischargeOut.y} L ${nR62.dischargeOut.x} 660 L 745 660 L 745 ${nFP.slurryIn.y} L ${nFP.slurryIn.x} ${nFP.slurryIn.y}" class="pipeline-flow pipe-slurry" stroke-width="4" />

              <!-- S607: FP-601 Filter Cake -> Silica Bin BN-601 -->
              <path d="M ${nFP.cakeOut.x} ${nFP.cakeOut.y} L ${nFP.cakeOut.x} 675 L ${nBN6.feedIn.x} 675 L ${nBN6.feedIn.x} ${nBN6.feedIn.y}" class="pipeline pipe-silica interactive-stream" ${this.getStreamTooltipAttrs("607")} stroke-width="3.5" marker-end="url(#arrow-calcined)" />

              <!-- S606: Clarified PLP Filtrate -> Area 700 R-701 -->
              <path d="M ${nFP.filtrateOut.x} ${nFP.filtrateOut.y} L 890 ${nFP.filtrateOut.y} L 890 515 L ${nR71.slurryIn.x} 515 L ${nR71.slurryIn.x} ${nR71.slurryIn.y}" class="pipeline pipe-plp-liquor interactive-stream" ${this.getStreamTooltipAttrs("606")} stroke-width="4" marker-end="url(#arrow-pac)" />
              <path d="M ${nFP.filtrateOut.x} ${nFP.filtrateOut.y} L 890 ${nFP.filtrateOut.y} L 890 515 L ${nR71.slurryIn.x} 515 L ${nR71.slurryIn.x} ${nR71.slurryIn.y}" class="pipeline-flow pipe-plp-liquor" stroke-width="4" />

              <!-- S702: Calcium Aluminate Hopper H-701 -> R-701 -->
              <path d="M ${nH7.dischargeOut.x} ${nH7.dischargeOut.y} L ${nH7.dischargeOut.x} 550 L ${nR71.acidIn.x} 550 L ${nR71.acidIn.x} ${nR71.acidIn.y}" class="pipeline pipe-calcined-solids interactive-stream" ${this.getStreamTooltipAttrs("702")} stroke-width="3" marker-end="url(#arrow-calcined)" />

              <!-- S705: R-701 -> Maturation R-702 -->
              <path d="M ${nR71.dischargeOut.x} ${nR71.dischargeOut.y} L ${nR71.dischargeOut.x} 685 L 1245 685 L 1245 ${nR72.slurryIn.y} L ${nR72.slurryIn.x} ${nR72.slurryIn.y}" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("705")} stroke-width="4" marker-end="url(#arrow-pac)" />
              <path d="M ${nR71.dischargeOut.x} ${nR71.dischargeOut.y} L ${nR71.dischargeOut.x} 685 L 1245 685 L 1245 ${nR72.slurryIn.y} L ${nR72.slurryIn.x} ${nR72.slurryIn.y}" class="pipeline-flow pipe-pac-product" stroke-width="4" />

              <!-- S708: R-702 -> Product Cooler E-701 -->
              <path d="M ${nR72.dischargeOut.x} ${nR72.dischargeOut.y} L ${nR72.dischargeOut.x} 685 L 1365 685 L 1365 ${nE7.processIn.y} L ${nE7.processIn.x} ${nE7.processIn.y}" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("708")} stroke-width="4" marker-end="url(#arrow-pac)" />
              <path d="M ${nR72.dischargeOut.x} ${nR72.dischargeOut.y} L ${nR72.dischargeOut.x} 685 L 1365 685 L 1365 ${nE7.processIn.y} L ${nE7.processIn.x} ${nE7.processIn.y}" class="pipeline-flow pipe-pac-product" stroke-width="4" />

              <!-- S709: E-701 -> Finished PAC Storage TK-702 -->
              <path d="M ${nE7.processOut.x} ${nE7.processOut.y} L 1465 ${nE7.processOut.y} L 1465 ${nTK7.inlet.y} L ${nTK7.inlet.x} ${nTK7.inlet.y}" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("709")} stroke-width="4" marker-end="url(#arrow-pac)" />
              <path d="M ${nE7.processOut.x} ${nE7.processOut.y} L 1465 ${nE7.processOut.y} L 1465 ${nTK7.inlet.y} L ${nTK7.inlet.x} ${nTK7.inlet.y}" class="pipeline-flow pipe-pac-product" stroke-width="4" />

              <!-- S710: Finished PAC Product -> Commercial Dispatch -->
              <path d="M ${nTK7.outlet.x} ${nTK7.outlet.y} L 1616 ${nTK7.outlet.y}" class="pipeline pipe-pac-product interactive-stream" ${this.getStreamTooltipAttrs("710")} stroke-width="4.5" marker-end="url(#arrow-pac)" />
              <path d="M ${nTK7.outlet.x} ${nTK7.outlet.y} L 1616 ${nTK7.outlet.y}" class="pipeline-flow pipe-pac-product" stroke-width="4.5" />
              ${PipSymbols.use('pip-control-valve', 1584, nTK7.outlet.y, { scale: 0.40, cls: 'pip-control', label: 'LCV-701', labelDy: -20 })}
            </g>

            <!-- EQUIPMENT LAYER -->
            <g id="pfd-equipment-layer">
              ${crusher.svg}
              ${dayBin.svg}
              ${kiln.svg}
              <!-- CL-301 Gas Cooler & Condenser (Area 300) -->
              <g class="equipment-group status-running" data-tag="CL-301" transform="translate(690, 132)" style="cursor: pointer;">
                <rect x="0" y="0" width="48" height="66" rx="4" fill="#ffffff" stroke="#171a20" stroke-width="2" />
                <line x1="14" y1="10" x2="14" y2="56" stroke="#0284c7" stroke-width="2" stroke-dasharray="3,2" />
                <line x1="34" y1="10" x2="34" y2="56" stroke="#0284c7" stroke-width="2" stroke-dasharray="3,2" />
                <text x="24" y="32" text-anchor="middle" fill="#171a20" font-size="9.5" font-weight="700" font-family="var(--font-mono)">CL-301</text>
                <text x="24" y="46" text-anchor="middle" fill="#5c5e62" font-size="6.8" font-family="var(--font-mono)">30°C</text>
                <text x="24" y="-6" text-anchor="middle" fill="#171a20" font-size="8.5" font-weight="700" font-family="var(--font-display)">Gas Cooler</text>
              </g>
              ${cyclone.svg}
              ${baghouse.svg}
              ${scrubber.svg}
              ${magSep.svg}
              ${sump.svg}
              ${pump501.svg}
              ${hydrocyclone.svg}
              ${ballMill.svg}
              ${acidTank.svg}
              ${r601.svg}
              ${r602.svg}
              ${filterPress.svg}
              ${silicaSilo.svg}
              ${hopper.svg}
              ${r701.svg}
              ${r702.svg}
              ${cooler.svg}
              ${pacTank.svg}
            </g>

            <!-- STREAM BADGES LAYER -->
            <g id="pfd-badges-layer">
              ${this.renderStreamBadge("101", 65, 112)}
              ${this.renderStreamBadge("102", 160, 240)}
              ${this.renderStreamBadge("104", 315, 250)}
              ${this.renderStreamBadge("201", 615, 295)}
              ${this.renderStreamBadge("202", 625, 190)}
              ${this.renderStreamBadge("203", 550, 115)}
              ${this.renderStreamBadge("3012", 714, 240)}
              ${this.renderStreamBadge("302", 760, 148)}
              ${this.renderStreamBadge("303", 848, 75)}
              ${this.renderStreamBadge("3015", 940, 50)}
              ${this.renderStreamBadge("304", 795, 230)}
              ${this.renderStreamBadge("305", 990, 62)}
              ${this.renderStreamBadge("306", 965, 230)}
              ${this.renderStreamBadge("3013", 1120, 82)}
              ${this.renderStreamBadge("3014", 1115, 245)}
              ${this.renderStreamBadge("310", 1110, 22)}
              ${this.renderStreamBadge("205", 920, 298)}
              ${this.renderStreamBadge("404", 1465, 270)}
              ${this.renderStreamBadge("403", 720, 366)}
              ${this.renderStreamBadge("502", 104, 490)}
              ${this.renderStreamBadge("503", 172, 622)}
              ${this.renderStreamBadge("504", 232, 512)}
              ${this.renderStreamBadge("507", 270, 675)}
              ${this.renderStreamBadge("505", 250, 810)}
              ${this.renderStreamBadge("506", 425, 460)}
              ${this.renderStreamBadge("601", 760, 480)}
              ${this.renderStreamBadge("602", 580, 660)}
              ${this.renderStreamBadge("605", 705, 660)}
              ${this.renderStreamBadge("607", 811, 675)}
              ${this.renderStreamBadge("606", 990, 515)}
              ${this.renderStreamBadge("702", 1185, 535)}
              ${this.renderStreamBadge("705", 1210, 685)}
              ${this.renderStreamBadge("708", 1335, 685)}
              ${this.renderStreamBadge("709", 1465, 585)}
              ${this.renderStreamBadge("710", 1584, 628)}
            </g>

            <!-- BOUNDARY OFF-PAGE CONNECTORS (PIP PIC001) -->
            <g id="pfd-opc-layer">
              ${PipSymbols.renderOffPageConnector(-73, 130, { direction: 'right', line1: 'FROM ROM', line2: 'BAUXITE (S101)' })}
              ${PipSymbols.renderOffPageConnector(1140, 18, { direction: 'right', line1: 'TO ATMOSPHERE', line2: 'STACK (S310)' })}
              ${PipSymbols.renderOffPageConnector(1145, 245, { direction: 'right', line1: 'TO ETP', line2: 'EFFLUENT (S3014)' })}
              ${PipSymbols.renderOffPageConnector(1510, 270, { direction: 'right', line1: 'MAGNETITE', line2: 'BYPRODUCT (S404)' })}
              ${PipSymbols.renderOffPageConnector(1616, nTK7.outlet.y, { direction: 'right', line1: 'TO DISPATCH', line2: 'GANTRY (S710)' })}
            </g>
            </g>
          </g>
        </svg>
      </div>
          ${PipSymbols.renderSheetSidePane({
            dwgNo: 'PAC-PFD-000-001',
            title: 'Master Plant Process Flow Diagram (Areas 100–700)',
            sheetType: 'PFD',
            isOpen: this.showSheetPane
          })}
        </div>
      </div>
    `;

    this.svg = document.getElementById("pfd-svg");
    this.transformGroup = document.getElementById("pfd-transform-group");
  }

  setupInteractions() {
    // 0. Toolbar Zoom & Right Sheet Pane Toggle
    const zoomInBtn = this.container.querySelector("#pfd-zoom-in");
    const zoomOutBtn = this.container.querySelector("#pfd-zoom-out");
    const zoomResetBtn = this.container.querySelector("#pfd-zoom-reset");
    const togglePaneBtn = this.container.querySelector("#pfd-toggle-sheet-pane");
    const closePaneBtn = this.container.querySelector("#sheet-pane-close-btn");
    const sheetPane = this.container.querySelector(".pid-sheet-pane");
    const canvasWrap = this.container.querySelector("#pfd-canvas-wrap") || this.container;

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

    // 3. Pan and Zoom Handlers (scoped to canvasWrap so right sheet pane scrolls cleanly)
    canvasWrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const rect = canvasWrap.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const newZoom = Math.min(Math.max(this.zoom * zoomFactor, 0.35), 3.5);
      this.panX = mouseX - (mouseX - this.panX) * (newZoom / this.zoom);
      this.panY = mouseY - (mouseY - this.panY) * (newZoom / this.zoom);
      this.zoom = newZoom;
      this.updateTransform();
    }, { passive: false });

    canvasWrap.addEventListener("mousedown", (e) => {
      if (e.target.closest(".stream-badge") || e.target.closest(".equipment-group") || e.target.closest(".pipeline")) return;
      this.isDragging = true;
      this.startX = e.clientX - this.panX;
      this.startY = e.clientY - this.panY;
    });

    window.addEventListener("mousemove", (e) => {
      if (!this.isDragging) return;
      this.panX = e.clientX - this.startX;
      this.panY = e.clientY - this.startY;
      this.updateTransform();
    });

    window.addEventListener("mouseup", () => {
      this.isDragging = false;
    });

    // Mobile Touch Gesture Support (Pinch-to-zoom & Single-finger Drag)
    let initialPinchDistance = null;
    let initialPinchZoom = 1.0;

    canvasWrap.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        if (e.target.closest(".stream-badge") || e.target.closest(".equipment-group") || e.target.closest(".pipeline")) return;
        this.isDragging = true;
        this.startX = e.touches[0].clientX - this.panX;
        this.startY = e.touches[0].clientY - this.panY;
      } else if (e.touches.length === 2) {
        this.isDragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDistance = Math.hypot(dx, dy);
        initialPinchZoom = this.zoom;
      }
    }, { passive: false });

    canvasWrap.addEventListener("touchmove", (e) => {
      if (e.touches.length === 1 && this.isDragging) {
        e.preventDefault();
        this.panX = e.touches[0].clientX - this.startX;
        this.panY = e.touches[0].clientY - this.startY;
        this.updateTransform();
      } else if (e.touches.length === 2 && initialPinchDistance) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const currentDist = Math.hypot(dx, dy);
        const scale = currentDist / initialPinchDistance;
        this.zoom = Math.min(Math.max(initialPinchZoom * scale, 0.35), 3.5);
        this.updateTransform();
      }
    }, { passive: false });

    canvasWrap.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) {
        this.isDragging = false;
        initialPinchDistance = null;
      } else if (e.touches.length === 1) {
        this.isDragging = true;
        this.startX = e.touches[0].clientX - this.panX;
        this.startY = e.touches[0].clientY - this.panY;
        initialPinchDistance = null;
      }
    });

    canvasWrap.addEventListener("touchcancel", () => {
      this.isDragging = false;
      initialPinchDistance = null;
    });
  }

  updateTransform() {
    if (this.transformGroup) {
      this.transformGroup.setAttribute(
        "transform",
        `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`
      );
    }
  }

  resetView() {
    const isMobile = window.innerWidth <= 768;
    this.zoom = isMobile ? 0.5 : 1.0;
    this.panX = isMobile ? 10 : 0;
    this.panY = isMobile ? 20 : 0;
    this.updateTransform();
  }

  zoomIn() {
    this.zoom = Math.min(this.zoom * 1.2, 3.0);
    this.updateTransform();
  }

  zoomOut() {
    this.zoom = Math.max(this.zoom * 0.8, 0.35);
    this.updateTransform();
  }

  update() {
    if (!this.engine) return;

    const equipmentMap = {
      'CR-101': 'CR-101',
      'RK-201': 'RK-201',
      'CL-301': 'CL-301',
      'CY-301': 'CY-301',
      'BH-301': 'BH-301',
      'SC-301': 'SC-301',
      'MS-401': 'MS-401',
      'ML-501': 'ML-501',
      'P-501': 'P-501',
      'R-601': 'R-601',
      'R-602': 'R-602',
      'FP-601': 'FP-601',
      'R-701': 'R-701',
      'R-702': 'R-702'
    };

    for (const [tag] of Object.entries(equipmentMap)) {
      const eqEl = this.container.querySelector(`.equipment-group[data-tag="${tag}"]`);
      if (eqEl) {
        const state = this.engine.getEquipmentState ? this.engine.getEquipmentState(tag) : null;
        if (state && state.status) {
          eqEl.classList.remove('status-running', 'status-standby', 'status-fault', 'status-stopped');
          eqEl.classList.add(IsoEquipmentSymbols.getStatusClass(state.status));
        }
      }
    }

    // Refresh stream hover tooltips so they match live simulationEngine mass flows
    this.container.querySelectorAll('[data-stream][data-tooltip]').forEach((el) => {
      const streamId = el.getAttribute('data-stream');
      const s = this.engine.getStream(streamId);
      if (s) {
        el.setAttribute('data-tooltip', this.getStreamTooltipBody(s));
      }
    });
  }
}
