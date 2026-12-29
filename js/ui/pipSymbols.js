/**
 * PIP PIC001 / ISA-5.1 / ISO 10628-2 / IEC 62424 REUSABLE SVG SYMBOL LIBRARY
 * Generated directly from the repository's `PIP P&ID symbols (PIC001)` SVG suite.
 * Every `<symbol>` shares `viewBox="0 0 96 64"` with pipe centerline at `(48, 32)`.
 *
 * Uses explicit presentation attributes wired to CSS custom properties
 * (`--pip-stroke`, `--pip-fill`, `--pip-mask`, `--pip-break`, `--pip-dome`)
 * so fills and strokes inherit cleanly across SVG `<use>` shadow trees.
 */

export class PipSymbols {
  /**
   * Raw inner SVG markup for all 35 PIP PIC001 symbols.
   * Shared by both `getDefs()` (`<symbol>`) and `renderLegendIcon()` (inline `<svg>`).
   */
  static SYMBOL_BODIES = {
    'pip-control-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 32V16" />
      <path d="M32 16A16 11 0 0 1 64 16Z" fill="var(--pip-mask, #ffffff)" stroke="var(--pip-dome, #171a20)" class="pip-mask pip-control-dome" />
    `,
    'pip-shutdown-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <circle cx="48" cy="32" r="7" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 32V20" />
      <rect x="34" y="2" width="28" height="18" rx="1" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="11" font-size="9" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">ESD</text>
    `,
    'pip-gate-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
    `,
    'pip-ball-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <circle cx="48" cy="32" r="7" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
    `,
    'pip-diaphragm-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M28 20Q48 4 68 20" />
    `,
    'pip-butterfly-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 16V48" />
      <circle cx="48" cy="16" r="2.2" fill="var(--pip-fill, #171a20)" class="pip-fill" />
      <circle cx="48" cy="48" r="2.2" fill="var(--pip-fill, #171a20)" class="pip-fill" />
    `,
    'pip-check-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-fill, #171a20)" class="pip-fill" />
      <path d="M38 12H58M52 8L58 12L52 16" />
    `,
    'pip-hand-operated-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 32V14" /><path d="M36 14H60" />
    `,
    'pip-motor-operated-valve': `
      <rect x="20" y="24" width="56" height="16" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H22" /><path d="M74 32H92" />
      <path d="M22 18L48 32L22 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 32V20" />
      <circle cx="48" cy="12" r="9" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="12" font-size="10" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">M</text>
    `,
    'pip-pressure-safety-valve': `
      <path d="M48 64V54" /><path d="M74 32H92" />
      <path d="M34 54L48 32L62 54Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M74 18L48 32L74 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 32V22L40 19L56 13L40 7L48 4" />
    `,
    'pip-rupture-disc': `
      <rect x="38" y="20" width="22" height="24" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H40" /><path d="M58 32H92" />
      <path d="M40 18V46M58 18V46" />
      <path d="M44 18Q56 32 44 46" />
    `,
    'pip-flange': `
      <rect x="43" y="22" width="10" height="20" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H44" /><path d="M52 32H92" />
      <path d="M44 20V44M52 20V44" />
    `,
    'pip-spectacle-blind': `
      <rect x="40" y="22" width="16" height="20" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H42" /><path d="M54 32H92" />
      <path d="M42 20V44M54 20V44" /><path d="M48 25V17" />
      <circle cx="48" cy="32" r="7" fill="var(--pip-fill, #171a20)" class="pip-fill" />
      <circle cx="48" cy="11" r="6" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="54" font-size="9" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">NC</text>
    `,
    'pip-y-strainer': `
      <path d="M4 32H92" />
      <path d="M40 32L58 54" />
      <path d="M52 58L64 50" stroke-width="3" />
      <path d="M44 32L60 50" stroke-dasharray="3 3" />
    `,
    'pip-concentric-reducer': `
      <rect x="33" y="22" width="30" height="20" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H34" /><path d="M62 32H92" />
      <path d="M34 18L62 26V38L34 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
    `,
    'pip-eccentric-reducer': `
      <rect x="33" y="20" width="30" height="22" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 25H34" /><path d="M62 25H92" />
      <path d="M34 18H62V32L34 46Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="56" font-size="9" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">FOT</text>
    `,
    'pip-flame-arrestor': `
      <rect x="30" y="20" width="36" height="24" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H32" /><path d="M64 32H92" />
      <rect x="32" y="20" width="32" height="24" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M32 20L64 44M64 20L32 44" />
    `,
    'pip-sight-glass': `
      <rect x="33" y="20" width="30" height="24" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H34" /><path d="M62 32H92" />
      <circle cx="48" cy="32" r="14" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <circle cx="48" cy="32" r="5" fill="none" />
    `,
    'pip-magnetic-flow-meter': `
      <rect x="31" y="20" width="34" height="24" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H32" /><path d="M64 32H92" />
      <circle cx="48" cy="32" r="16" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="32" font-size="13" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">M</text>
    `,
    'pip-orifice-plate': `
      <rect x="43" y="20" width="10" height="24" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H44" /><path d="M52 32H92" />
      <path d="M44 18V46M52 18V46" />
      <text x="48" y="56" font-size="10" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">FE</text>
    `,
    'pip-thermowell': `
      <path d="M4 32H92" /><path d="M48 32V18" />
      <circle cx="48" cy="12" r="6" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="50" font-size="10" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">TW</text>
    `,
    'pip-level-gauge': `
      <path d="M10 4V60" /><path d="M10 12H40M10 52H40" />
      <rect x="40" y="8" width="12" height="48" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M46 14V50" stroke-dasharray="3 3" />
      <text x="72" y="32" font-size="11" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">LG</text>
    `,
    'pip-vent': `
      <path d="M24 32H72" /><path d="M48 32V22" />
      <path d="M42 22H54L48 16Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 16V4" /><path d="M42 4H54" />
    `,
    'pip-drain': `
      <path d="M24 32H72" /><path d="M48 32V42" />
      <path d="M42 42H54L48 48Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 48V52" /><path d="M38 52H58L52 62H44Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
    `,
    'pip-pressure-gauge': `
      <path d="M48 62V47" />
      <circle cx="48" cy="30" r="17" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="25" font-size="12" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">PI</text>
      <text x="48" y="38" font-size="9" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">G</text>
    `,
    'pip-interlock': `
      <path d="M48 10L68 30L48 50L28 30Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="30" font-size="12" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">I</text>
    `,
    'pip-centrifugal-pump': `
      <rect x="28" y="18" width="40" height="32" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 34H32" />
      <circle cx="48" cy="34" r="16" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 18H76" />
      <path d="M38 48L34 58H62L58 48" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <polygon points="40,26 40,42 58,34" fill="var(--pip-fill, #171a20)" opacity="0.22" stroke="var(--pip-stroke, #171a20)" class="pip-fill" />
    `,
    'pip-shell-and-tube-heat-exchanger': `
      <path d="M16 20H80Q88 20 88 32Q88 44 80 44H16Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M16 16V48" />
      <path d="M4 26H16M4 38H16" />
      <path d="M16 26H70Q76 26 76 32Q76 38 70 38H16" />
      <path d="M36 20V10M60 44V54" />
    `,
    'pip-fan': `
      <rect x="28" y="14" width="40" height="36" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H30" /><path d="M66 32H92" />
      <circle cx="48" cy="32" r="18" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 32Q40 20 48 16M48 32Q60 28 62 38M48 32Q44 46 36 42" />
    `,
    'pip-filter': `
      <rect x="26" y="14" width="44" height="36" fill="var(--pip-break, #ffffff)" stroke="none" class="pip-break" />
      <path d="M4 32H28" /><path d="M68 32H92" />
      <path d="M48 12L68 32L48 52L28 32Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 12V52" stroke-dasharray="4 3" />
    `,
    'pip-agitator': `
      <circle cx="48" cy="10" r="8" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <text x="48" y="10" font-size="9" text-anchor="middle" dominant-baseline="central" fill="var(--pip-stroke, #171a20)" stroke="none" font-family="var(--font-hud)" font-weight="700">M</text>
      <path d="M48 18V50" />
      <path d="M34 46L48 50L62 46M34 54L48 50L62 54" />
    `,
    'pip-cyclone': `
      <path d="M32 10H64V26L52 56H44L32 26Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M48 2V18" /><path d="M4 16H32" /><path d="M48 56V64" />
    `,
    'pip-silo': `
      <path d="M26 4H70V36L54 54H42L26 36Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
      <path d="M42 54V62M54 54V62" />
    `,
    'pip-cone-roof-tank': `
      <path d="M18 22L48 8L78 22V60H18Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
    `,
    'pip-vertical-vessel': `
      <path d="M34 14Q34 4 48 4Q62 4 62 14V50Q62 60 48 60Q34 60 34 50Z" fill="var(--pip-mask, #ffffff)" class="pip-mask" />
    `
  };

  /**
   * Returns all 35 reusable PIP PIC001 `<symbol>` definitions for embedding in `<defs>`.
   */
  static getDefs() {
    return Object.entries(this.SYMBOL_BODIES)
      .map(
        ([id, body]) =>
          `<symbol id="${id}" viewBox="0 0 96 64" fill="none" stroke="var(--pip-stroke, #171a20)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</symbol>`
      )
      .join('\n');
  }

  /**
   * Renders a crisp standalone inline SVG icon for legend panes (no `<use>` shadow tree).
   */
  static renderLegendIcon(symbolId, cls = '') {
    const body = this.SYMBOL_BODIES[symbolId] || '';
    return `<svg class="pip-instance ${cls}" viewBox="0 0 96 64" width="34" height="22" style="--pip-break: transparent;" fill="none" stroke="var(--pip-stroke, #171a20)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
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
   * - 'sis': DCS square+circle styled in safety red (SIS / interlock loop)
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
    const lineStroke = accent || (isSis ? '#c91d22' : '#3e6ae1');

    const leadSvg = connectPath
      ? `<path d="${connectPath}" fill="none" stroke="${lineStroke}" stroke-width="1.3" ${strokeDash ? `stroke-dasharray="${strokeDash}"` : ''} />`
      : '';

    const boxSvg = isDcs
      ? `<rect x="-20" y="-20" width="40" height="40" class="instrument-dcs-box" ${accent ? `style="stroke:${accent};"` : ''} />`
      : '';

    const barSvg = hasBar
      ? `<line x1="-20" y1="0" x2="20" y2="0" class="instrument-divider" ${accent ? `style="stroke:${accent};"` : ''} />`
      : '';

    const pvPill = pvText
      ? `<rect x="-32" y="23" width="64" height="16" rx="3" fill="#ffffff" stroke="${isSis ? '#c91d22' : '#d0d1d2'}" stroke-width="1" />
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
        <polygon points="0,-14 14,0 0,14 -14,0" fill="#ffffff" stroke="#c91d22" stroke-width="1.8" />
        <text x="0" y="3.5" fill="#c91d22" font-family="var(--font-alarm)" font-size="8.5" font-weight="700" text-anchor="middle">${code}</text>
        ${caption ? `<text x="0" y="${captionDy}" fill="#c91d22" font-family="var(--font-alarm)" font-size="9" font-weight="700" text-anchor="middle">${caption}</text>` : ''}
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
   * Standard ISO 5457 CAD Sheet Border & Alphanumeric Reference Grid (1–8, A–D).
   * Legend & Title Block now live in the toggleable Right Sheet Pane (`renderSheetSidePane`).
   */
  static renderCadFrame({ width = 1600, height = 900 } = {}) {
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

    return `
      <g class="cad-sheet-frame" pointer-events="none">
        <rect x="${pad}" y="${pad}" width="${innerW}" height="${innerH}" class="cad-frame-outer" />
        <rect x="${pad + 3}" y="${pad + 3}" width="${innerW - 6}" height="${innerH - 6}" class="cad-frame-inner" />
        ${gridTicks.join('')}
      </g>
    `;
  }

  /**
   * Standard ISO 7200 / PIP PIC001 Vertical Right Sheet Pane containing:
   * General Notes, ASME A13.1 Line Service Key, PIP PIC001 Symbol Legend,
   * Revision Control Table, and Full Unwrapped Engineering Title Block.
   */
  static renderSheetSidePane({
    dwgNo = 'PAC-PID-000-001',
    title = 'Process Flow Diagram',
    rev = '02',
    sheetType = 'P&ID',
    isOpen = true,
    showAsmeLegend = true
  } = {}) {
    const legendItems = [
      { code: 'FCV', name: 'Control Valve', svg: this.renderLegendIcon('pip-control-valve', 'pip-control') },
      { code: 'ESD', name: 'Shutdown Valve', svg: this.renderLegendIcon('pip-shutdown-valve', 'pip-safety') },
      { code: 'NRV', name: 'Check Valve', svg: this.renderLegendIcon('pip-check-valve') },
      { code: 'GATE', name: 'Gate Valve', svg: this.renderLegendIcon('pip-gate-valve') },
      { code: 'DIAPH', name: 'Diaphragm Valve', svg: this.renderLegendIcon('pip-diaphragm-valve') },
      { code: 'PSV', name: 'Relief Valve', svg: this.renderLegendIcon('pip-pressure-safety-valve', 'pip-safety') },
      { code: 'PSE', name: 'Rupture Disc', svg: this.renderLegendIcon('pip-rupture-disc', 'pip-safety') },
      { code: 'MAG', name: 'Mag Flowmeter', svg: this.renderLegendIcon('pip-magnetic-flow-meter') },
      { code: 'FA', name: 'Flame Arrestor', svg: this.renderLegendIcon('pip-flame-arrestor') },
      { code: 'SG', name: 'Sight Glass', svg: this.renderLegendIcon('pip-sight-glass') },
      {
        code: 'DCS',
        name: 'Shared Display',
        svg: `<svg viewBox="0 0 40 26" width="34" height="22"><rect x="10" y="3" width="20" height="20" fill="#ffffff" stroke="#3e6ae1" stroke-width="1.3" /><circle cx="20" cy="13" r="9.5" fill="#ffffff" stroke="#3e6ae1" stroke-width="1.3" /><line x1="10" y1="13" x2="30" y2="13" stroke="#3e6ae1" stroke-width="1" /></svg>`
      },
      {
        code: 'FIELD',
        name: 'Local Instrument',
        svg: `<svg viewBox="0 0 40 26" width="34" height="22"><circle cx="20" cy="13" r="9.5" fill="#ffffff" stroke="#3e6ae1" stroke-width="1.3" /></svg>`
      },
      {
        code: 'SIS',
        name: 'Safety Interlock',
        svg: `<svg viewBox="0 0 40 26" width="34" height="22"><polygon points="20,2 31,13 20,24 9,13" fill="#ffffff" stroke="#c91d22" stroke-width="1.6" /><text x="20" y="16" font-size="8" font-weight="700" fill="#c91d22" text-anchor="middle" font-family="var(--font-alarm)">I</text></svg>`
      },
      {
        code: 'OPC',
        name: 'Off-Page Link',
        svg: `<svg viewBox="0 0 40 26" width="34" height="22"><polygon points="4,7 29,7 36,13 29,19 4,19" fill="#ffffff" stroke="#171a20" stroke-width="1.3" /></svg>`
      }
    ];

    const asmeHtml = showAsmeLegend
      ? `
        <div class="sheet-section">
          <div class="sheet-section-title">Line Service Key (ASME A13.1)</div>
          <div class="sheet-asme-grid">
            <div class="sheet-asme-item"><span class="sheet-asme-swatch" style="background: var(--pipe-bauxite-slurry);"></span>Ore / Slurry</div>
            <div class="sheet-asme-item"><span class="sheet-asme-swatch" style="background: var(--pipe-hcl-acid);"></span>32% HCl / LPG</div>
            <div class="sheet-asme-item"><span class="sheet-asme-swatch" style="background: var(--pipe-process-water);"></span>Process Water</div>
            <div class="sheet-asme-item"><span class="sheet-asme-swatch" style="background: var(--pipe-cooling-water);"></span>Cooling / ETP</div>
            <div class="sheet-asme-item"><span class="sheet-asme-swatch" style="background: var(--pipe-pac-product);"></span>PAC Product</div>
            <div class="sheet-asme-item"><span class="sheet-asme-swatch" style="background: var(--pipe-flue-gas);"></span>Flue Gas / Air</div>
          </div>
        </div>
      `
      : '';

    return `
      <aside class="pid-sheet-pane ${isOpen ? '' : 'collapsed'}" id="pid-sheet-pane" aria-label="Drawing Sheet Legend and Title Block">
        <div class="sheet-pane-header">
          <span class="sheet-pane-header-title">Drawing Sheet Data</span>
          <button type="button" class="faceplate-close" id="sheet-pane-close-btn" title="Hide Sheet Block" style="min-width: 24px; min-height: 24px; font-size: 15px;">&times;</button>
        </div>

        <div class="sheet-section">
          <div class="sheet-section-title">General Notes</div>
          <ol class="sheet-notes-list">
            <li>1. ALL INSTRUMENTATION PER ANSI/ISA-5.1.</li>
            <li>2. SYMBOLS PER PIP PIC001 / ISO 10628-2.</li>
            <li>3. LINE COLOR CODING PER ASME A13.1.</li>
            <li>4. BASIS: 30,000 TPA PAC (AWASO, GHANA).</li>
          </ol>
        </div>

        ${asmeHtml}

        <div class="sheet-section">
          <div class="sheet-section-title">PIP PIC001 Symbol Legend</div>
          <div class="sheet-legend-grid">
            ${legendItems
              .map(
                (item) => `
                  <div class="sheet-legend-item">
                    <div class="sheet-legend-icon">${item.svg}</div>
                    <div class="sheet-legend-meta">
                      <span class="sheet-legend-code">${item.code}</span>
                      <span class="sheet-legend-name">${item.name}</span>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="sheet-section">
          <div class="sheet-section-title">Revision History</div>
          <table class="sheet-rev-table">
            <thead>
              <tr>
                <th style="width: 30px;">REV</th>
                <th style="width: 60px;">DATE</th>
                <th>DESCRIPTION</th>
                <th style="width: 36px;">BY</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>00</td>
                <td>2026-07</td>
                <td>Initial Basis Issue</td>
                <td>ENG</td>
              </tr>
              <tr>
                <td>01</td>
                <td>2026-10</td>
                <td>Aspen H&amp;MB Sync</td>
                <td>ENG</td>
              </tr>
              <tr>
                <td><strong>${rev}</strong></td>
                <td><strong>2026-12</strong></td>
                <td><strong>PIP PIC001 FEED Issue</strong></td>
                <td><strong>DT</strong></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="sheet-title-block">
          <div class="tb-row">
            <div class="tb-cell">
              <div class="tb-label">Project / Facility</div>
              <div class="tb-project">30,000 TPA PAC Chemical Plant</div>
              <div class="tb-site">Awaso, Western North, Ghana</div>
            </div>
          </div>
          <div class="tb-row">
            <div class="tb-cell">
              <div class="tb-label">Drawing Title</div>
              <div class="tb-dwg-title">${title}</div>
            </div>
          </div>
          <div class="tb-row tb-row-2">
            <div class="tb-cell">
              <div class="tb-label">Discipline</div>
              <div class="tb-val">PROCESS / ${sheetType}</div>
            </div>
            <div class="tb-cell">
              <div class="tb-label">Standards</div>
              <div class="tb-val">PIP PIC001 &bull; ISA-5.1</div>
            </div>
          </div>
          <div class="tb-row tb-row-3">
            <div class="tb-cell">
              <div class="tb-label">Drawing No.</div>
              <div class="tb-dwg-no">${dwgNo}</div>
            </div>
            <div class="tb-cell">
              <div class="tb-label">Rev</div>
              <div class="tb-dwg-no">${rev}</div>
            </div>
            <div class="tb-cell">
              <div class="tb-label">Sheet</div>
              <div class="tb-dwg-no">1 / 1</div>
            </div>
          </div>
          <div class="tb-row tb-row-2">
            <div class="tb-cell">
              <div class="tb-label">Scale</div>
              <div class="tb-val">NTS</div>
            </div>
            <div class="tb-cell">
              <div class="tb-label">Status</div>
              <div class="tb-val">ISSUED FOR FEED</div>
            </div>
          </div>
        </div>
      </aside>
    `;
  }
}
