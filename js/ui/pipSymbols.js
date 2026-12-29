/**
 * PIP PIC001 / ISA-5.1 / ISO 10628-2 / IEC 62424 REUSABLE SVG SYMBOL LIBRARY
 * Generated directly from the repository's `PIP P&ID symbols (PIC001)` SVG suite.
 * Every `<symbol>` shares `viewBox="0 0 96 64"` with pipe centerline at `(48, 32)`.
 */

export class PipSymbols {
  /**
   * Returns all reusable PIP PIC001 `<symbol>` definitions for embedding in `<defs>`.
   * Inline valve and fitting symbols include a `.pip-break` mask so thick colored
   * process pipes break cleanly at valve flanges without bleeding through the body.
   */
  static getDefs() {
    return `
      <!-- ==================== VALVES & SAFETY RELIEF (PIP PIC001) ==================== -->
      <symbol id="pip-control-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <path d="M48 32V16" />
        <path d="M32 16A16 11 0 0 1 64 16Z" class="pip-mask pip-control-dome" />
      </symbol>

      <symbol id="pip-shutdown-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <circle cx="48" cy="32" r="7" class="pip-mask" />
        <path d="M48 32V20" />
        <rect x="34" y="2" width="28" height="18" rx="1" class="pip-mask" />
        <text x="48" y="11" font-size="9" text-anchor="middle" dominant-baseline="central">ESD</text>
      </symbol>

      <symbol id="pip-gate-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
      </symbol>

      <symbol id="pip-ball-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <circle cx="48" cy="32" r="7" class="pip-mask" />
      </symbol>

      <symbol id="pip-diaphragm-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <path d="M28 20Q48 4 68 20" />
      </symbol>

      <symbol id="pip-butterfly-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <path d="M48 16V48" />
        <circle cx="48" cy="16" r="2.2" class="pip-fill" />
        <circle cx="48" cy="48" r="2.2" class="pip-fill" />
      </symbol>

      <symbol id="pip-check-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-fill" />
        <path d="M38 12H58M52 8L58 12L52 16" />
      </symbol>

      <symbol id="pip-hand-operated-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <path d="M48 32V14" /><path d="M36 14H60" />
      </symbol>

      <symbol id="pip-motor-operated-valve" viewBox="0 0 96 64">
        <rect x="20" y="24" width="56" height="16" class="pip-break" />
        <path d="M4 32H22" /><path d="M74 32H92" />
        <path d="M22 18L48 32L22 46Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <path d="M48 32V20" />
        <circle cx="48" cy="12" r="9" class="pip-mask" />
        <text x="48" y="12" font-size="10" text-anchor="middle" dominant-baseline="central">M</text>
      </symbol>

      <symbol id="pip-pressure-safety-valve" viewBox="0 0 96 64">
        <path d="M48 64V54" /><path d="M74 32H92" />
        <path d="M34 54L48 32L62 54Z" class="pip-mask" />
        <path d="M74 18L48 32L74 46Z" class="pip-mask" />
        <path d="M48 32V22L40 19L56 13L40 7L48 4" />
      </symbol>

      <symbol id="pip-rupture-disc" viewBox="0 0 96 64">
        <rect x="38" y="20" width="22" height="24" class="pip-break" />
        <path d="M4 32H40" /><path d="M58 32H92" />
        <path d="M40 18V46M58 18V46" />
        <path d="M44 18Q56 32 44 46" />
      </symbol>

      <!-- ==================== PIPING SPECIALTIES & INLINE ELEMENTS ==================== -->
      <symbol id="pip-flange" viewBox="0 0 96 64">
        <rect x="43" y="22" width="10" height="20" class="pip-break" />
        <path d="M4 32H44" /><path d="M52 32H92" />
        <path d="M44 20V44M52 20V44" />
      </symbol>

      <symbol id="pip-spectacle-blind" viewBox="0 0 96 64">
        <rect x="40" y="22" width="16" height="20" class="pip-break" />
        <path d="M4 32H42" /><path d="M54 32H92" />
        <path d="M42 20V44M54 20V44" /><path d="M48 25V17" />
        <circle cx="48" cy="32" r="7" class="pip-fill" />
        <circle cx="48" cy="11" r="6" class="pip-mask" />
        <text x="48" y="54" font-size="9" text-anchor="middle" dominant-baseline="central">NC</text>
      </symbol>

      <symbol id="pip-y-strainer" viewBox="0 0 96 64">
        <path d="M4 32H92" />
        <path d="M40 32L58 54" />
        <path d="M52 58L64 50" stroke-width="3" />
        <path d="M44 32L60 50" stroke-dasharray="3 3" />
      </symbol>

      <symbol id="pip-concentric-reducer" viewBox="0 0 96 64">
        <rect x="33" y="22" width="30" height="20" class="pip-break" />
        <path d="M4 32H34" /><path d="M62 32H92" />
        <path d="M34 18L62 26V38L34 46Z" class="pip-mask" />
      </symbol>

      <symbol id="pip-eccentric-reducer" viewBox="0 0 96 64">
        <rect x="33" y="20" width="30" height="22" class="pip-break" />
        <path d="M4 25H34" /><path d="M62 25H92" />
        <path d="M34 18H62V32L34 46Z" class="pip-mask" />
        <text x="48" y="56" font-size="9" text-anchor="middle" dominant-baseline="central">FOT</text>
      </symbol>

      <symbol id="pip-flame-arrestor" viewBox="0 0 96 64">
        <rect x="30" y="20" width="36" height="24" class="pip-break" />
        <path d="M4 32H32" /><path d="M64 32H92" />
        <rect x="32" y="20" width="32" height="24" class="pip-mask" />
        <path d="M32 20L64 44M64 20L32 44" />
      </symbol>

      <symbol id="pip-sight-glass" viewBox="0 0 96 64">
        <rect x="33" y="20" width="30" height="24" class="pip-break" />
        <path d="M4 32H34" /><path d="M62 32H92" />
        <circle cx="48" cy="32" r="14" class="pip-mask" />
        <circle cx="48" cy="32" r="5" />
      </symbol>

      <symbol id="pip-magnetic-flow-meter" viewBox="0 0 96 64">
        <rect x="31" y="20" width="34" height="24" class="pip-break" />
        <path d="M4 32H32" /><path d="M64 32H92" />
        <circle cx="48" cy="32" r="16" class="pip-mask" />
        <text x="48" y="32" font-size="13" text-anchor="middle" dominant-baseline="central">M</text>
      </symbol>

      <symbol id="pip-orifice-plate" viewBox="0 0 96 64">
        <rect x="43" y="20" width="10" height="24" class="pip-break" />
        <path d="M4 32H44" /><path d="M52 32H92" />
        <path d="M44 18V46M52 18V46" />
        <text x="48" y="56" font-size="10" text-anchor="middle" dominant-baseline="central">FE</text>
      </symbol>

      <symbol id="pip-thermowell" viewBox="0 0 96 64">
        <path d="M4 32H92" /><path d="M48 32V18" />
        <circle cx="48" cy="12" r="6" class="pip-mask" />
        <text x="48" y="50" font-size="10" text-anchor="middle" dominant-baseline="central">TW</text>
      </symbol>

      <symbol id="pip-level-gauge" viewBox="0 0 96 64">
        <path d="M10 4V60" /><path d="M10 12H40M10 52H40" />
        <rect x="40" y="8" width="12" height="48" class="pip-mask" />
        <path d="M46 14V50" stroke-dasharray="3 3" />
        <text x="72" y="32" font-size="11" text-anchor="middle" dominant-baseline="central">LG</text>
      </symbol>

      <symbol id="pip-vent" viewBox="0 0 96 64">
        <path d="M24 32H72" /><path d="M48 32V22" />
        <path d="M42 22H54L48 16Z" class="pip-mask" />
        <path d="M48 16V4" /><path d="M42 4H54" />
      </symbol>

      <symbol id="pip-drain" viewBox="0 0 96 64">
        <path d="M24 32H72" /><path d="M48 32V42" />
        <path d="M42 42H54L48 48Z" class="pip-mask" />
        <path d="M48 48V52" /><path d="M38 52H58L52 62H44Z" class="pip-mask" />
      </symbol>

      <symbol id="pip-pressure-gauge" viewBox="0 0 96 64">
        <path d="M48 62V47" />
        <circle cx="48" cy="30" r="17" class="pip-mask" />
        <text x="48" y="25" font-size="12" text-anchor="middle" dominant-baseline="central">PI</text>
        <text x="48" y="38" font-size="9" text-anchor="middle" dominant-baseline="central">G</text>
      </symbol>

      <symbol id="pip-interlock" viewBox="0 0 96 64">
        <path d="M48 10L68 30L48 50L28 30Z" class="pip-mask" />
        <text x="48" y="30" font-size="12" text-anchor="middle" dominant-baseline="central">I</text>
      </symbol>

      <!-- ==================== STANDARD EQUIPMENT SYMBOLS (PIP PIC001) ==================== -->
      <symbol id="pip-centrifugal-pump" viewBox="0 0 96 64">
        <rect x="28" y="18" width="40" height="32" class="pip-break" />
        <path d="M4 34H32" />
        <circle cx="48" cy="34" r="16" class="pip-mask" />
        <path d="M48 18H76" />
        <path d="M38 48L34 58H62L58 48" class="pip-mask" />
        <polygon points="40,26 40,42 58,34" class="pip-fill" opacity="0.22" />
      </symbol>

      <symbol id="pip-shell-and-tube-heat-exchanger" viewBox="0 0 96 64">
        <path d="M16 20H80Q88 20 88 32Q88 44 80 44H16Z" class="pip-mask" />
        <path d="M16 16V48" />
        <path d="M4 26H16M4 38H16" />
        <path d="M16 26H70Q76 26 76 32Q76 38 70 38H16" />
        <path d="M36 20V10M60 44V54" />
      </symbol>

      <symbol id="pip-fan" viewBox="0 0 96 64">
        <rect x="28" y="14" width="40" height="36" class="pip-break" />
        <path d="M4 32H30" /><path d="M66 32H92" />
        <circle cx="48" cy="32" r="18" class="pip-mask" />
        <path d="M48 32Q40 20 48 16M48 32Q60 28 62 38M48 32Q44 46 36 42" />
      </symbol>

      <symbol id="pip-filter" viewBox="0 0 96 64">
        <rect x="26" y="14" width="44" height="36" class="pip-break" />
        <path d="M4 32H28" /><path d="M68 32H92" />
        <path d="M48 12L68 32L48 52L28 32Z" class="pip-mask" />
        <path d="M48 12V52" stroke-dasharray="4 3" />
      </symbol>

      <symbol id="pip-agitator" viewBox="0 0 96 64">
        <circle cx="48" cy="10" r="8" class="pip-mask" />
        <text x="48" y="10" font-size="9" text-anchor="middle" dominant-baseline="central">M</text>
        <path d="M48 18V50" />
        <path d="M34 46L48 50L62 46M34 54L48 50L62 54" />
      </symbol>

      <symbol id="pip-cyclone" viewBox="0 0 96 64">
        <path d="M32 10H64V26L52 56H44L32 26Z" class="pip-mask" />
        <path d="M48 2V18" /><path d="M4 16H32" /><path d="M48 56V64" />
      </symbol>

      <symbol id="pip-silo" viewBox="0 0 96 64">
        <path d="M26 4H70V36L54 54H42L26 36Z" class="pip-mask" />
        <path d="M42 54V62M54 54V62" />
      </symbol>

      <symbol id="pip-cone-roof-tank" viewBox="0 0 96 64">
        <path d="M18 22L48 8L78 22V60H18Z" class="pip-mask" />
      </symbol>

      <symbol id="pip-vertical-vessel" viewBox="0 0 96 64">
        <path d="M34 14Q34 4 48 4Q62 4 62 14V50Q62 60 48 60Q34 60 34 50Z" class="pip-mask" />
      </symbol>
    `;
  }

  /**
   * Place any PIP PIC001 symbol centered precisely on pipe coordinates `(x, y)`.
   * Keeps optional tag labels outside the rotation group so vertical valves stay readable.
   */
  static use(symbolId, x, y, { scale = 0.55, rotate = 0, label = '', labelDx = 0, labelDy = -22, cls = '', attrs = '' } = {}) {
    const labelSvg = label
      ? `<text x="${x + labelDx}" y="${y + labelDy}" class="pip-tag-label">${label}</text>`
      : '';
    return `
      <g class="pip-instance ${cls}" transform="translate(${x}, ${y}) rotate(${rotate}) scale(${scale})" ${attrs}>
        <use href="#${symbolId}" width="96" height="64" x="-48" y="-32" />
      </g>
      ${labelSvg}
    `;
  }

  /**
   * Authentic PIP PIC001 pentagon Off-Page Connector (optional click-to-navigate).
   */
  static renderOffPageConnector(x, y, { direction = 'right', line1 = 'TO AREA', line2 = '', targetArea = null } = {}) {
    const isRight = direction === 'right';
    const pts = isRight
      ? '0,-15 104,-15 118,0 104,15 0,15'
      : '14,-15 118,-15 118,15 14,15 0,0';
    const cx = isRight ? 54 : 64;
    const cls = targetArea ? 'opc-link' : 'opc-static';
    const attrs = targetArea ? `data-target-area="${targetArea}"` : '';
    const textSvg = line2
      ? `<text x="${cx}" y="-3" class="opc-text-primary">${line1}</text>
         <text x="${cx}" y="8" class="opc-text-secondary">${line2}</text>`
      : `<text x="${cx}" y="1" class="opc-text-primary">${line1}</text>`;
    const tx = isRight ? x : x - 118;
    return `
      <g class="${cls}" ${attrs} transform="translate(${tx}, ${y})">
        <polygon points="${pts}" class="opc-polygon" />
        ${textSvg}
      </g>
    `;
  }

  /**
   * ISA-5.1 / PIP PIC001 Instrument Bubble:
   * - 'dcs': Square enclosing circle with solid horizontal center bar (DCS shared display)
   * - 'field': Plain circle with no horizontal bar (Field-mounted instrument)
   * - 'panel': Circle with solid horizontal center bar (Local panel mounted)
   * - 'sis': DCS square+circle styled in safety rose (SIS / interlock loop)
   */
  static renderInstrument({
    tag,
    prefix = '',
    num = '',
    x,
    y,
    type = 'dcs',
    pvText = '',
    connectPath = '',
    signal = 'electrical',
    accent = ''
  } = {}) {
    let p = prefix;
    let n = num;
    if (!p && tag && tag.includes('-')) {
      const idx = tag.indexOf('-');
      p = tag.slice(0, idx);
      n = tag.slice(idx + 1);
    }

    const isSis = type === 'sis';
    const isDcs = type === 'dcs' || isSis;
    const hasBar = type === 'dcs' || type === 'panel' || isSis;
    const strokeDash = signal === 'electrical' ? '4,3' : signal === 'pneumatic' ? '6,2,2,2' : '';
    const lineStroke = accent || (isSis ? 'var(--color-rose)' : 'var(--color-cyan)');

    const leadSvg = connectPath
      ? `<path d="${connectPath}" fill="none" stroke="${lineStroke}" stroke-width="1.4" ${strokeDash ? `stroke-dasharray="${strokeDash}"` : ''} />`
      : '';

    const boxSvg = isDcs
      ? `<rect x="-20" y="-20" width="40" height="40" class="instrument-dcs-box" ${accent ? `style="stroke:${accent};"` : ''} />`
      : '';

    const barSvg = hasBar
      ? `<line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" ${accent ? `style="stroke:${accent};"` : ''} />`
      : '';

    const pvPill = pvText
      ? `<rect x="-32" y="23" width="64" height="16" rx="4" fill="var(--bg-surface-0)" stroke="${isSis ? 'var(--color-rose)' : 'var(--border-medium)'}" stroke-width="1" />
         <text x="0" y="34.5" id="val-${tag}" class="instrument-val-text" font-size="9">${pvText}</text>`
      : '';

    return `
      ${leadSvg}
      <g class="instrument-bubble ${isSis ? 'sis-loop' : ''}" data-tag="${tag}" transform="translate(${x}, ${y})" style="cursor: pointer;">
        ${boxSvg}
        <circle cx="0" cy="0" r="20" class="instrument-circle" ${accent ? `style="stroke:${accent};"` : ''} />
        ${barSvg}
        <text x="0" y="${hasBar ? '-8' : '-5'}" class="instrument-tag-text" font-size="9" ${accent ? `style="fill:${accent};"` : ''}>${p}</text>
        <text x="0" y="${hasBar ? '10' : '9'}" class="instrument-tag-text" font-size="9" ${accent ? `style="fill:${accent};"` : ''}>${n}</text>
        ${pvPill}
      </g>
    `;
  }

  /**
   * PIP PIC001 Safety Interlock Diamond (e.g., I-01, I-02, I-04).
   */
  static renderInterlockDiamond(x, y, code, caption = '', { captionDy = 26 } = {}) {
    return `
      <g class="pip-interlock-node" transform="translate(${x}, ${y})">
        <polygon points="0,-14 14,0 0,14 -14,0" fill="var(--bg-surface-0)" stroke="var(--color-rose)" stroke-width="2" />
        <text x="0" y="3.5" fill="var(--text-rose)" font-family="var(--font-alarm)" font-size="8.5" font-weight="700" text-anchor="middle">${code}</text>
        ${caption ? `<text x="0" y="${captionDy}" fill="var(--text-rose)" font-family="var(--font-alarm)" font-size="9" font-weight="700" text-anchor="middle">${caption}</text>` : ''}
      </g>
    `;
  }

  /**
   * Composite PIP PIC001 Centrifugal Pump Assembly with optional suction isolation valve,
   * discharge check valve, discharge isolation valve, and local pressure gauge (PI).
   */
  static renderPumpAssembly({
    tag,
    name = '',
    x,
    y,
    scale = 0.72,
    isStandby = false,
    showHookup = true,
    valveType = 'gate',
    piTag = ''
  } = {}) {
    const valveSym = valveType === 'diaphragm' ? 'pip-diaphragm-valve' : 'pip-gate-valve';
    const hookupSvg = showHookup
      ? `
        ${this.use(valveSym, -44, 1, { scale: 0.34, cls: 'pip-hookup' })}
        ${this.use('pip-check-valve', 42, -10, { scale: 0.34, cls: 'pip-hookup' })}
        ${this.use(valveSym, 74, -10, { scale: 0.34, cls: 'pip-hookup' })}
        ${piTag ? `
          <g class="pip-instance" transform="translate(24, -27) scale(0.34)">
            <use href="#pip-pressure-gauge" width="96" height="64" x="-48" y="-32" />
          </g>
          <text x="24" y="-42" class="pip-tag-label" font-size="7.5">${piTag}</text>
        ` : ''}
      `
      : '';

    return `
      <g class="equipment-group ${isStandby ? 'status-standby' : ''}" data-tag="${tag}" transform="translate(${x}, ${y})" style="cursor: pointer; ${isStandby ? 'opacity: 0.85;' : ''}">
        ${hookupSvg}
        <g class="pip-instance pip-pump-body" transform="scale(${scale})">
          <use href="#pip-centrifugal-pump" width="96" height="64" x="-48" y="-32" />
        </g>
        <text x="0" y="34" class="equipment-tag-label" font-size="10">${tag}${isStandby ? ' (SB)' : ''}</text>
        ${name ? `<text x="0" y="45" class="equipment-name-label" font-size="8.5">${name}</text>` : ''}
      </g>
    `;
  }

  /**
   * Standard EPC/CAD Sheet Frame, Alphanumeric Grid Reference, Bottom-Left PIP Legend Strip,
   * and Bottom-Right Engineering Title Block.
   */
  static renderCadFrame({
    dwgNo,
    title,
    subtitle = '30,000 TPA PAC PLANT — AWASO, GHANA',
    rev = '02',
    width = 1600,
    height = 900,
    showLegend = true
  } = {}) {
    const pad = 12;
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;
    const cols = 8;
    const rows = 4;
    const colLetters = ['1', '2', '3', '4', '5', '6', '7', '8'];
    const rowLetters = ['A', 'B', 'C', 'D'];

    const gridTicks = [];
    for (let i = 0; i < cols; i++) {
      const gx = pad + (innerW / cols) * (i + 0.5);
      gridTicks.push(`<text x="${gx}" y="${pad - 3}" class="cad-grid-label">${colLetters[i]}</text>`);
      gridTicks.push(`<text x="${gx}" y="${height - 2}" class="cad-grid-label">${colLetters[i]}</text>`);
      if (i > 0) {
        const lx = pad + (innerW / cols) * i;
        gridTicks.push(`<line x1="${lx}" y1="${pad}" x2="${lx}" y2="${pad + 6}" class="cad-grid-tick" />`);
        gridTicks.push(`<line x1="${lx}" y1="${height - pad}" x2="${lx}" y2="${height - pad - 6}" class="cad-grid-tick" />`);
      }
    }
    for (let j = 0; j < rows; j++) {
      const gy = pad + (innerH / rows) * (j + 0.5);
      gridTicks.push(`<text x="${pad / 2}" y="${gy + 3}" class="cad-grid-label">${rowLetters[j]}</text>`);
      gridTicks.push(`<text x="${width - pad / 2}" y="${gy + 3}" class="cad-grid-label">${rowLetters[j]}</text>`);
      if (j > 0) {
        const ly = pad + (innerH / rows) * j;
        gridTicks.push(`<line x1="${pad}" y1="${ly}" x2="${pad + 6}" y2="${ly}" class="cad-grid-tick" />`);
        gridTicks.push(`<line x1="${width - pad}" y1="${ly}" x2="${width - pad - 6}" y2="${ly}" class="cad-grid-tick" />`);
      }
    }

    const tbW = 430;
    const tbH = 60;
    const tbX = width - pad - tbW;
    const tbY = height - pad - tbH;

    const legX = pad + 8;
    const legY = height - pad - 44;
    const legW = Math.min(820, tbX - legX - 14);
    const legendSvg = showLegend
      ? `
        <g class="cad-legend-box" transform="translate(${legX}, ${legY})">
          <rect x="0" y="0" width="${legW}" height="38" rx="3" class="cad-box-bg" />
          <text x="8" y="12" class="cad-meta-kicker">PIP PIC001 SYMBOLS</text>
          ${this.use('pip-control-valve', 42, 26, { scale: 0.30, cls: 'pip-control' })}
          <text x="58" y="29" class="cad-legend-txt">FCV</text>
          ${this.use('pip-shutdown-valve', 96, 26, { scale: 0.30, cls: 'pip-safety' })}
          <text x="114" y="29" class="cad-legend-txt">ESD</text>
          ${this.use('pip-check-valve', 152, 26, { scale: 0.30 })}
          <text x="169" y="29" class="cad-legend-txt">NRV</text>
          ${this.use('pip-gate-valve', 208, 26, { scale: 0.30 })}
          <text x="226" y="29" class="cad-legend-txt">GATE</text>
          ${this.use('pip-diaphragm-valve', 270, 26, { scale: 0.30 })}
          <text x="288" y="29" class="cad-legend-txt">DIAPH</text>
          ${this.use('pip-pressure-safety-valve', 340, 25, { scale: 0.30, cls: 'pip-safety' })}
          <text x="358" y="29" class="cad-legend-txt">PSV</text>
          ${this.use('pip-magnetic-flow-meter', 398, 26, { scale: 0.30 })}
          <text x="415" y="29" class="cad-legend-txt">MAG</text>
          ${this.use('pip-flame-arrestor', 456, 26, { scale: 0.30 })}
          <text x="474" y="29" class="cad-legend-txt">FA</text>
          ${this.use('pip-sight-glass', 506, 26, { scale: 0.30 })}
          <text x="524" y="29" class="cad-legend-txt">SG</text>
          <rect x="556" y="17" width="14" height="14" class="instrument-dcs-box" />
          <circle cx="563" cy="24" r="7" class="instrument-circle" />
          <line x1="556" y1="24" x2="570" y2="24" class="instrument-divider" />
          <text x="575" y="28" class="cad-legend-txt">DCS</text>
          <circle cx="614" cy="24" r="7" class="instrument-circle" />
          <text x="625" y="28" class="cad-legend-txt">FIELD</text>
          <polygon points="676,17 683,24 676,31 669,24" fill="var(--bg-surface-0)" stroke="var(--color-rose)" stroke-width="1.5" />
          <text x="688" y="28" class="cad-legend-txt" fill="var(--text-rose)">SIS</text>
          <polygon points="722,19 742,19 748,24 742,29 722,29" class="opc-polygon" />
          <text x="754" y="28" class="cad-legend-txt">OPC</text>
        </g>
      `
      : '';

    return `
      <g class="cad-sheet-frame" pointer-events="none">
        <rect x="${pad}" y="${pad}" width="${innerW}" height="${innerH}" class="cad-frame-outer" />
        <rect x="${pad + 3}" y="${pad + 3}" width="${innerW - 6}" height="${innerH - 6}" class="cad-frame-inner" />
        ${gridTicks.join('')}
        ${legendSvg}
        <g class="cad-title-box" transform="translate(${tbX}, ${tbY})">
          <rect x="0" y="0" width="${tbW}" height="${tbH}" class="cad-box-bg" />
          <line x1="0" y1="22" x2="${tbW}" y2="22" class="cad-tb-line" />
          <line x1="305" y1="22" x2="305" y2="${tbH}" class="cad-tb-line" />
          <line x1="378" y1="22" x2="378" y2="${tbH}" class="cad-tb-line" />
          <text x="10" y="14" class="cad-meta-kicker">${subtitle}</text>
          <text x="${tbW - 10}" y="14" class="cad-std-txt" text-anchor="end">PIP PIC001 &bull; ISA-5.1 &bull; ISO 10628-2</text>
          <text x="10" y="40" class="cad-title-main">${title.slice(0, 48)}</text>
          <text x="10" y="53" class="cad-meta-sub">ISSUED FOR DIGITAL TWIN / FEED</text>
          <text x="313" y="34" class="cad-meta-kicker">DWG NO.</text>
          <text x="313" y="50" class="cad-dwg-no">${dwgNo}</text>
          <text x="386" y="34" class="cad-meta-kicker">REV</text>
          <text x="394" y="50" class="cad-dwg-no">${rev}</text>
        </g>
      </g>
    `;
  }
}
