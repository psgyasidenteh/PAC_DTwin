/**
 * ISO 10628-2 & DIN 28004 CHEMICAL ENGINEERING GRAPHICAL EQUIPMENT SYMBOLS
 * Standardized High-Fidelity Vector SVG Symbols with Exact Nozzle Coordinates,
 * Cyber-Physical Operational States, Live Impeller Motion, and Thermal Glows.
 * 
 * Standards Compliance:
 * - ISO 10628-2: Diagrams for the chemical and petrochemical industry — Graphical symbols
 * - DIN 28004: Flowsheets and diagrams of process plants
 * - ANSI/ISA-101: High-Performance HMI Visual Standards
 */

export class IsoEquipmentSymbols {

  /**
   * Helper: Determine operational status class and badge
   */
  static getStatusClass(status = 'RUNNING') {
    switch (String(status).toUpperCase()) {
      case 'RUNNING':
      case 'EXECUTE':
        return 'status-running';
      case 'STARTING':
      case 'HOLDING':
        return 'status-standby';
      case 'TRIP':
      case 'TRIPPED':
      case 'FAULT':
        return 'status-fault';
      case 'STOPPED':
      default:
        return 'status-stopped';
    }
  }

  /**
   * Helper: Temperature-to-color gradient for thermal jackets and kilns
   */
  static getThermalGlow(tempC = 25) {
    if (tempC >= 500) return 'rgba(239, 68, 68, 0.4)';  // Roasting incandescent (red-orange)
    if (tempC >= 120) return 'rgba(249, 115, 22, 0.35)'; // Digestion thermal (amber-orange)
    if (tempC >= 70) return 'rgba(234, 179, 8, 0.25)';  // Maturation warm (yellow)
    if (tempC <= 30) return 'rgba(6, 182, 212, 0.2)';   // Cooled / ambient (cyan)
    return 'rgba(56, 189, 248, 0.15)';
  }

  /**
   * 1. ISO 10628 02-01-01: JAW CRUSHER (CR-101)
   * Heavy reciprocating comminution machine with eccentric shaft,
   * fixed corrugated jaw, swinging jaw, toggle plate, and drive wheel.
   */
  static renderCrusher({ tag = 'CR-101', name = 'Jaw Crusher', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const isRunning = status === 'RUNNING';
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Structural Base & Foundation Chute -->
        <polygon points="5,60 55,60 48,70 12,70" class="equipment-pier" />
        <rect x="18" y="68" width="24" height="6" class="equipment-flange" />

        <!-- Heavy Trapezoidal Cast Steel Frame -->
        <polygon points="5,15 55,10 52,60 8,60" class="equipment-body" />
        
        <!-- Feed Receiving Hopper -->
        <polygon points="12,5 48,5 42,15 18,15" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />

        <!-- Fixed Vertical Jaw Liner (Corrugated) -->
        <line x1="16" y1="16" x2="16" y2="56" stroke="var(--text-primary)" stroke-width="4" stroke-linecap="square" />
        <line x1="14" y1="20" x2="14" y2="52" stroke="var(--border-strong)" stroke-width="1" />

        <!-- Eccentric Pivot Shaft & Drive Flywheel -->
        <circle cx="44" cy="18" r="9" class="equipment-motor" />
        <circle cx="44" cy="18" r="4.5" fill="var(--color-cyan)" />
        <line x1="44" y1="18" x2="44" y2="25" stroke="var(--text-primary)" stroke-width="1.5" class="${isRunning ? 'anim-crusher-flywheel' : ''}" />

        <!-- Moving Swing Jaw (Inclined Crushing V-Cavity) -->
        <line x1="42" y1="22" x2="24" y2="56" stroke="var(--color-cyan)" stroke-width="3.5" stroke-linecap="round" class="${isRunning ? 'anim-crusher-jaw' : ''}" />

        <!-- Toggle Plate & Tension Rod Mechanism -->
        <line x1="33" y1="39" x2="46" y2="48" stroke="var(--text-tertiary)" stroke-width="2.5" />
        <circle cx="46" cy="48" r="2.5" fill="var(--border-strong)" />

        <!-- Nameplate & Tag Labels -->
        <text x="30" y="34" class="equipment-tag-label">${tag}</text>
        <text x="30" y="86" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        feedIn: { x: x + 30, y: y + 5 },
        dischargeOut: { x: x + 30, y: y + 74 }
      }
    };
  }

  /**
   * 2. ISO 10628 01-02-01: SOLIDS STORAGE SILO & DAY BIN (BN-101 / BN-601)
   * Cylindrical shell with dished top, 60-degree mass flow conical hopper,
   * structural skirt legs, and rotary star feeder.
   */
  static renderSilo({ tag = 'BN-101', name = 'Day Bin', x = 0, y = 0, level = 72, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);
    const fillH = Math.max(5, Math.min(42, 42 * (level / 100)));

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Top Dished Torispherical Head -->
        <path d="M 5 20 C 5 8, 55 8, 55 20 Z" class="equipment-dished-head" />
        <!-- Top Vent / Dust Filter -->
        <rect x="25" y="4" width="10" height="7" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <line x1="30" y1="0" x2="30" y2="4" stroke="var(--border-strong)" stroke-width="2" />

        <!-- Straight Cylindrical Shell -->
        <rect x="5" y="20" width="50" height="42" class="equipment-body" />

        <!-- Solids Fill Bed (Simulated Level) -->
        <path d="M 6 ${62 - fillH} L 54 ${62 - fillH} L 54 62 L 6 62 Z" fill="rgba(245, 158, 11, 0.18)" />
        <line x1="6" y1="${62 - fillH}" x2="54" y2="${62 - fillH}" stroke="var(--color-amber)" stroke-width="1" stroke-dasharray="2,2" />

        <!-- 60-Degree Mass Flow Conical Hopper -->
        <polygon points="5,62 55,62 36,92 24,92" class="equipment-body" />
        <polygon points="6,62 54,62 35,91 25,91" fill="rgba(245, 158, 11, 0.22)" />

        <!-- Structural Skirt / Support Legs -->
        <line x1="9" y1="62" x2="9" y2="98" stroke="var(--text-tertiary)" stroke-width="2.5" />
        <line x1="51" y1="62" x2="51" y2="98" stroke="var(--text-tertiary)" stroke-width="2.5" />
        <line x1="9" y1="78" x2="28" y2="86" stroke="var(--border-medium)" stroke-width="1.2" />
        <line x1="51" y1="78" x2="32" y2="86" stroke="var(--border-medium)" stroke-width="1.2" />

        <!-- Rotary Airlock Feeder Valve (Star Feeder) -->
        <circle cx="30" cy="98" r="6" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <line x1="26" y1="98" x2="34" y2="98" stroke="var(--color-cyan)" stroke-width="1.5" />
        <line x1="30" y1="94" x2="30" y2="102" stroke="var(--color-cyan)" stroke-width="1.5" />

        <!-- Nameplate & Tag Labels -->
        <text x="30" y="42" class="equipment-tag-label">${tag}</text>
        <text x="30" y="112" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        feedIn: { x: x + 30, y: y },
        dischargeOut: { x: x + 30, y: y + 104 }
      }
    };
  }

  /**
   * 3. ISO 10628 05-02-03: ROTARY KILN (RK-201)
   * 3-degree inclined cylindrical shell, 2 support riding rings (tires) with
   * trunnion roller bearings, central drive girth gear, burner hood, and axial thermal gradient.
   */
  static renderRotaryKiln({ tag = 'RK-201', name = 'Rotary Kiln', x = 0, y = 0, tempC = 750, status = 'RUNNING' } = {}) {
    const isRunning = status === 'RUNNING';
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <defs>
          <linearGradient id="kiln-thermal-glow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.25" />
            <stop offset="45%" stop-color="#ef4444" stop-opacity="0.55" />
            <stop offset="70%" stop-color="#f97316" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#eab308" stop-opacity="0.25" />
          </linearGradient>
        </defs>

        <!-- Foundation Concrete Piers -->
        <!-- Pier 1 (Inlet End) -->
        <polygon points="40,54 68,54 72,70 36,70" class="equipment-pier" />
        <!-- Trunnion Roller Bearings 1 -->
        <circle cx="46" cy="54" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <circle cx="62" cy="54" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />

        <!-- Pier 2 (Discharge End) -->
        <polygon points="126,59 154,59 158,74 122,74" class="equipment-pier" />
        <!-- Trunnion Roller Bearings 2 -->
        <circle cx="132" cy="59" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <circle cx="148" cy="59" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />

        <!-- Feed End Stationary Breeching Box -->
        <rect x="0" y="2" width="22" height="52" rx="2" class="equipment-motor" />
        <!-- Flue Gas Off-take Hood Nozzle -->
        <rect x="6" y="-6" width="12" height="8" class="equipment-flange" />

        <!-- Main Rotating Tubular Shell (3-degree slope) -->
        <g transform="rotate(2.8 95 28)">
          <!-- Shell Outer Body with Thermal Refractory Gradient -->
          <rect x="20" y="5" width="155" height="46" rx="4" class="equipment-body" fill="url(#kiln-thermal-glow)" />

          <!-- Shell Axial Rolling Seam Indicator -->
          <line x1="22" y1="28" x2="173" y2="28" stroke="rgba(255,255,255,0.12)" stroke-dasharray="12,18" class="${isRunning ? 'anim-kiln-rotation' : ''}" />

          <!-- Riding Ring 1 (Tire) -->
          <rect x="50" y="1" width="10" height="54" rx="2" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.8" />
          
          <!-- Central Drive Girth Gear & Pinion -->
          <rect x="94" y="0" width="8" height="56" rx="1.5" fill="var(--color-cyan)" opacity="0.3" stroke="var(--color-cyan)" stroke-width="1.5" />
          <line x1="98" y1="2" x2="98" y2="54" stroke="#FFF" stroke-width="1" stroke-dasharray="2,2" />

          <!-- Riding Ring 2 (Tire) -->
          <rect x="136" y="1" width="10" height="54" rx="2" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.8" />
        </g>

        <!-- Discharge End Stationary Firing Hood -->
        <path d="M 172 12 L 196 15 L 196 58 L 172 58 Z" class="equipment-motor" />
        <!-- LPG Burner Nozzle Assembly -->
        <rect x="194" y="32" width="12" height="8" rx="2" fill="var(--color-amber)" stroke="var(--border-strong)" stroke-width="1.5" />
        <polygon points="194,36 182,34 182,38" fill="var(--color-rose)" />

        <!-- Discharge Chute Flange -->
        <rect x="176" y="58" width="16" height="8" class="equipment-flange" />

        <!-- Dynamic Temperature Badge -->
        <rect x="74" y="20" width="46" height="16" rx="3" fill="rgba(15, 23, 42, 0.85)" stroke="var(--color-amber)" stroke-width="1" />
        <text x="97" y="31" font-family="var(--font-mono)" font-size="9" font-weight="700" fill="var(--color-amber)" text-anchor="middle">${tempC}°C</text>

        <!-- Nameplate & Tag Labels -->
        <text x="97" y="46" class="equipment-tag-label">${tag}</text>
        <text x="97" y="84" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        feedIn: { x: x + 11, y: y + 2 },
        flueGasOut: { x: x + 12, y: y - 6 },
        burnerIn: { x: x + 206, y: y + 36 },
        dischargeOut: { x: x + 184, y: y + 66 }
      }
    };
  }

  /**
   * 4. ISO 10628 04-01-01: CYCLONE SEPARATOR (CY-301)
   * Tangential rectangular inlet scroll, upper barrel, central vortex finder tube,
   * conical separation cone, and dust apex flap valve.
   */
  static renderCyclone({ tag = 'CY-301', name = 'Gas Cyclone', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Tangential Gas Inlet Duct -->
        <polygon points="0,16 16,12 16,28 0,28" class="equipment-flange" />

        <!-- Cylindrical Barrel Upper Body -->
        <rect x="14" y="10" width="34" height="24" class="equipment-body" />

        <!-- Central Vortex Finder Tube (Clean Gas Overflow) -->
        <rect x="25" y="0" width="12" height="22" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />
        <line x1="25" y1="0" x2="37" y2="0" stroke="var(--color-cyan)" stroke-width="2" />

        <!-- Conical Reduction Section -->
        <polygon points="14,34 48,34 35,68 27,68" class="equipment-body" />

        <!-- Apex Dust Discharge & Flap Valve -->
        <rect x="28" y="68" width="6" height="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <polygon points="26,76 36,76 34,80 28,80" class="equipment-flange" />

        <!-- Internal Vortex Swirl Guide Line -->
        <path d="M 22 24 Q 31 36 31 52" fill="none" stroke="rgba(56, 189, 248, 0.3)" stroke-width="1.5" stroke-dasharray="3,3" />

        <!-- Nameplate & Tag Labels -->
        <text x="31" y="44" class="equipment-tag-label" font-size="10">${tag}</text>
        <text x="31" y="92" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        gasIn: { x: x, y: y + 20 },
        cleanGasOut: { x: x + 31, y: y },
        dustOut: { x: x + 31, y: y + 80 }
      }
    };
  }

  /**
   * 5. ISO 10628 04-02-01: PULSE-JET BAGHOUSE DUST COLLECTOR (BH-301)
   * Modular envelope with tube-sheet, multiple tubular filter elements with wire cages,
   * pulse-jet blowpipe manifold, and bottom pyramid hopper.
   */
  static renderBaghouse({ tag = 'BH-301', name = 'Baghouse Filter', x = 0, y = 0, deltaP = 840, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Top Clean Air Plenum & Pulse-Jet Manifold -->
        <rect x="6" y="8" width="64" height="14" rx="2" class="equipment-motor" />
        <!-- Compressed Air Blowpipe Header -->
        <line x1="12" y1="14" x2="64" y2="14" stroke="var(--color-cyan)" stroke-width="2" />
        <circle cx="22" cy="14" r="2" fill="#FFF" />
        <circle cx="38" cy="14" r="2" fill="#FFF" />
        <circle cx="54" cy="14" r="2" fill="#FFF" />

        <!-- Tube-Sheet Divider Line -->
        <line x1="6" y1="22" x2="70" y2="22" stroke="var(--border-strong)" stroke-width="3" />

        <!-- Main Filter Compartment Housing -->
        <rect x="6" y="22" width="64" height="42" class="equipment-body" />

        <!-- Cylindrical Filter Bags (PTFE Membrane) -->
        <g stroke="var(--border-medium)" stroke-width="1.2" fill="rgba(255,255,255,0.06)">
          <rect x="14" y="22" width="8" height="34" rx="1" />
          <rect x="26" y="22" width="8" height="34" rx="1" />
          <rect x="38" y="22" width="8" height="34" rx="1" />
          <rect x="50" y="22" width="8" height="34" rx="1" />
        </g>

        <!-- Pyramid Hopper Bottom Section -->
        <polygon points="6,64 70,64 45,92 31,92" class="equipment-body" />

        <!-- Rotary Airlock Dust Valve & Trough -->
        <circle cx="38" cy="97" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <rect x="33" y="102" width="10" height="4" class="equipment-flange" />

        <!-- Raw Gas Inlet & Clean Gas Outlet Flanges -->
        <rect x="0" y="46" width="6" height="12" class="equipment-flange" />
        <rect x="52" y="0" width="14" height="8" class="equipment-flange" />

        <!-- Differential Pressure Indicator -->
        <rect x="22" y="32" width="32" height="14" rx="2" fill="rgba(11, 17, 30, 0.85)" stroke="var(--color-cyan)" stroke-width="0.8" />
        <text x="38" y="42" font-family="var(--font-mono)" font-size="8" font-weight="700" fill="var(--color-cyan)" text-anchor="middle">${deltaP}Pa</text>

        <!-- Nameplate & Tag Labels -->
        <text x="38" y="74" class="equipment-tag-label" font-size="10.5">${tag}</text>
        <text x="38" y="116" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        gasIn: { x: x, y: y + 52 },
        cleanGasOut: { x: x + 59, y: y },
        dustOut: { x: x + 38, y: y + 106 }
      }
    };
  }

  /**
   * 6. ISO 10628 03-03-01: PACKED COLUMN SCRUBBER (SC-301)
   * Vertical column with packed absorption bed, spray headers, chevron demister, and sump.
   */
  static renderScrubber({ tag = 'SC-301', name = 'Caustic Scrubber', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Top Dished Head -->
        <path d="M 6 18 C 6 6, 50 6, 50 18 Z" class="equipment-dished-head" />
        <rect x="22" y="0" width="12" height="8" class="equipment-flange" />

        <!-- Chevron Mist Eliminator Pad -->
        <rect x="10" y="20" width="36" height="8" fill="none" stroke="var(--color-cyan)" stroke-width="1.2" stroke-dasharray="3,2" />

        <!-- Liquid Spray Distributor & Nozzles -->
        <line x1="10" y1="34" x2="46" y2="34" stroke="var(--color-cyan)" stroke-width="2" />
        <polygon points="16,34 14,39 18,39" fill="var(--color-cyan)" />
        <polygon points="28,34 26,39 30,39" fill="var(--color-cyan)" />
        <polygon points="40,34 38,39 42,39" fill="var(--color-cyan)" />

        <!-- Column Vertical Shell -->
        <rect x="6" y="18" width="44" height="84" class="equipment-body" />

        <!-- Random Packed Bed Section (Cross-Hatch Hatching) -->
        <g stroke="var(--border-strong)" stroke-width="1">
          <line x1="8" y1="42" x2="48" y2="42" stroke-width="2" />
          <!-- Cross-Hatch Lines -->
          <line x1="12" y1="44" x2="44" y2="76" stroke="rgba(255,255,255,0.18)" />
          <line x1="44" y1="44" x2="12" y2="76" stroke="rgba(255,255,255,0.18)" />
          <line x1="12" y1="56" x2="44" y2="88" stroke="rgba(255,255,255,0.18)" />
          <line x1="44" y1="56" x2="12" y2="88" stroke="rgba(255,255,255,0.18)" />
          <line x1="8" y1="88" x2="48" y2="88" stroke-width="2" />
        </g>

        <!-- Bottom Recirculation Sump (Alkaline Liquor) -->
        <path d="M 6 102 C 6 114, 50 114, 50 102 Z" class="equipment-dished-head" />
        <rect x="7" y="90" width="42" height="14" fill="rgba(6, 182, 212, 0.2)" />
        <line x1="7" y1="92" x2="49" y2="92" stroke="var(--color-cyan)" stroke-width="1" />

        <!-- Gas Inlet & Caustic Liquor Inlet Nozzles -->
        <rect x="0" y="82" width="6" height="10" class="equipment-flange" />
        <rect x="48" y="28" width="8" height="8" class="equipment-flange" />
        <rect x="22" y="112" width="12" height="6" class="equipment-flange" />

        <!-- Nameplate & Tag Labels -->
        <text x="28" y="66" class="equipment-tag-label" font-size="10">${tag}</text>
        <text x="28" y="128" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        gasIn: { x: x, y: y + 87 },
        liquidIn: { x: x + 56, y: y + 32 },
        cleanGasOut: { x: x + 28, y: y },
        effluentOut: { x: x + 28, y: y + 118 }
      }
    };
  }

  /**
   * 7. ISO 10628 04-03-01: HIGH-INTENSITY DRY MAGNETIC SEPARATOR (MS-401)
   * Rotating drum, stationary internal 135-degree permanent magnet arc sector,
   * splitter knife, non-magnetic chute (clean ore), and magnetic concentrate chute.
   */
  static renderMagneticSeparator({ tag = 'MS-401', name = 'Magnetic Drum', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const isRunning = status === 'RUNNING';
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Protective Enclosure Housing -->
        <rect x="2" y="10" width="66" height="54" rx="4" class="equipment-motor" />

        <!-- Feed Chute / Vibratory Feeder Tray -->
        <polygon points="12,0 36,0 32,12 16,12" class="equipment-flange" />

        <!-- Rotating Outer Stainless Drum Shell -->
        <circle cx="34" cy="34" r="18" class="equipment-body" />
        
        <!-- Stationary Internal 135° Permanent Magnet Sector -->
        <path d="M 34 34 L 20 23 A 18 18 0 0 1 48 23 Z" fill="rgba(239, 68, 68, 0.45)" stroke="var(--color-rose)" stroke-width="1.5" />
        <text x="34" y="24" font-family="var(--font-mono)" font-size="7" font-weight="800" fill="#FFF" text-anchor="middle">N-S</text>

        <!-- Center Shaft & Rotation Indicator -->
        <circle cx="34" cy="34" r="4" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.2" />
        <path d="M 28 34 A 6 6 0 0 1 38 30" fill="none" stroke="var(--color-cyan)" stroke-width="1.2" marker-end="url(#arrow-cyan)" class="${isRunning ? 'anim-drum-spin' : ''}" />

        <!-- Splitter Knife Dividing Non-Mags vs. Magnetics -->
        <polygon points="32,54 36,54 34,44" fill="var(--border-strong)" />

        <!-- Dual Discharge Chutes -->
        <!-- Non-Magnetic Clean Ore Chute (Left) -->
        <polygon points="8,64 26,64 24,74 10,74" class="equipment-flange" />
        <!-- Magnetic Byproduct Chute (Right) -->
        <polygon points="42,64 60,64 58,74 44,74" class="equipment-flange" fill="rgba(100, 116, 139, 0.3)" />

        <!-- Nameplate & Tag Labels -->
        <text x="34" y="44" class="equipment-tag-label" font-size="9.5">${tag}</text>
        <text x="34" y="86" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        feedIn: { x: x + 24, y: y },
        nonMagOut: { x: x + 17, y: y + 74 },
        magOut: { x: x + 51, y: y + 74 }
      }
    };
  }

  /**
   * 8. ISO 10628 02-02-01: TUMBLING WET BALL MILL (ML-501)
   * Horizontal cylindrical drum, trunnion bearing pillow blocks, girth gear drive,
   * charging door, and internal tumbling ball charge.
   */
  static renderBallMill({ tag = 'ML-501', name = 'Wet Ball Mill', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const isRunning = status === 'RUNNING';
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Structural Base & Foundation Blocks -->
        <polygon points="2,48 24,48 26,60 0,60" class="equipment-pier" />
        <polygon points="76,48 98,48 100,60 74,60" class="equipment-pier" />

        <!-- Trunnion Inlet Chute Box -->
        <rect x="0" y="20" width="16" height="22" rx="2" class="equipment-flange" />
        <circle cx="10" cy="31" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.2" />

        <!-- Main Cylindrical Grinding Drum Shell -->
        <rect x="16" y="10" width="68" height="42" rx="4" class="equipment-body" />

        <!-- Central Drive Girth Gear Ring -->
        <rect x="46" y="7" width="8" height="48" rx="1.5" fill="var(--color-cyan)" opacity="0.3" stroke="var(--color-cyan)" stroke-width="1.5" />
        <line x1="50" y1="9" x2="50" y2="53" stroke="#FFF" stroke-width="1" stroke-dasharray="2,2" />

        <!-- Internal Grinding Ball Charge Visualization -->
        <g fill="var(--text-tertiary)" opacity="0.6">
          <circle cx="28" cy="42" r="3.5" />
          <circle cx="36" cy="44" r="4" />
          <circle cx="64" cy="43" r="3.5" />
          <circle cx="72" cy="44" r="4" />
          <circle cx="32" cy="36" r="3" />
          <circle cx="68" cy="37" r="3" />
        </g>

        <!-- Trunnion Discharge Screen Box -->
        <rect x="84" y="20" width="16" height="22" rx="2" class="equipment-flange" />
        <circle cx="90" cy="31" r="5" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.2" />

        <!-- Drive Motor & Gearbox Unit -->
        <rect x="38" y="56" width="24" height="12" rx="2" class="equipment-motor" />
        <line x1="50" y1="52" x2="50" y2="56" stroke="var(--border-strong)" stroke-width="3" />

        <!-- Nameplate & Tag Labels -->
        <text x="50" y="29" class="equipment-tag-label">${tag}</text>
        <text x="50" y="78" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        solidsIn: { x: x, y: y + 31 },
        waterIn: { x: x + 8, y: y + 10 },
        dischargeOut: { x: x + 100, y: y + 31 }
      }
    };
  }

  /**
   * 9. ISO 10628 04-01-03: LIQUID HYDROCYCLONE CLASSIFIER (HC-501)
   * Tangential inlet feed chamber, cylindrical vortex finder overflow, and apex spigot underflow.
   */
  static renderHydrocyclone({ tag = 'HC-501', name = 'Hydrocyclone', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Tangential Slurry Feed Inlet -->
        <polygon points="0,14 14,10 14,24 0,24" class="equipment-flange" />

        <!-- Cylindrical Swirl Chamber -->
        <rect x="12" y="8" width="26" height="18" class="equipment-body" />

        <!-- Top Vortex Finder (Overflow: d80 < 75 um) -->
        <rect x="20" y="0" width="10" height="14" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />
        <line x1="20" y1="0" x2="30" y2="0" stroke="var(--color-cyan)" stroke-width="2" />

        <!-- Conical Body Section -->
        <polygon points="12,26 38,26 28,54 22,54" class="equipment-body" />

        <!-- Apex Spigot (Coarse Underflow) -->
        <rect x="22" y="54" width="6" height="8" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.5" />
        <polygon points="20,62 30,62 28,66 22,66" class="equipment-flange" />

        <!-- Nameplate & Tag Labels -->
        <text x="25" y="34" class="equipment-tag-label" font-size="9">${tag}</text>
        <text x="25" y="76" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        feedIn: { x: x, y: y + 17 },
        overflowOut: { x: x + 25, y: y },
        underflowOut: { x: x + 25, y: y + 66 }
      }
    };
  }

  /**
   * 10. ISO 10628 05-01-01: JACKETED AGITATED CSTR REACTOR (R-601 / R-602 / R-701)
   * ASME dished head & bottom, outer thermal jacket with glowing color,
   * explosion-proof electric drive motor, mechanical seal, internal baffles,
   * rotating pitched-blade turbine, and dynamic liquid level.
   */
  static renderCstrReactor({ tag = 'R-601', name = 'Digestion CSTR', x = 0, y = 0, tempC = 130, level = 78, status = 'RUNNING' } = {}) {
    const isRunning = status === 'RUNNING';
    const statusClass = this.getStatusClass(status);
    const thermalGlow = this.getThermalGlow(tempC);
    const liquidH = Math.max(10, Math.min(50, 50 * (level / 100)));

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Top Drive Motor & Speed Reducer Gearbox -->
        <rect x="25" y="0" width="16" height="12" rx="2" class="equipment-motor" />
        <rect x="27" y="12" width="12" height="6" fill="var(--bg-surface-2)" stroke="var(--border-strong)" stroke-width="1.2" />

        <!-- Outer Thermal Heating/Cooling Jacket -->
        <path d="M 6 36 L 4 36 L 4 78 C 4 88, 62 88, 62 78 L 62 36 L 60 36" fill="${thermalGlow}" stroke="var(--color-amber)" stroke-width="2" stroke-dasharray="4,2" />
        <!-- Jacket Utility Nozzles -->
        <rect x="0" y="66" width="6" height="6" class="equipment-flange" />
        <rect x="60" y="40" width="6" height="6" class="equipment-flange" />

        <!-- Top Dished Torispherical Head -->
        <path d="M 8 26 C 8 16, 58 16, 58 26 Z" class="equipment-dished-head" />

        <!-- Top Process Nozzles (Slurry, Acid, Vent) -->
        <rect x="14" y="14" width="8" height="6" class="equipment-flange" />
        <rect x="44" y="14" width="8" height="6" class="equipment-flange" />

        <!-- Main Cylindrical Vessel Shell -->
        <rect x="8" y="26" width="50" height="50" class="equipment-body" />

        <!-- Dynamic Liquid Slurry Fill Level -->
        <g clip-path="url(#cstr-clip-${tag})">
          <rect x="9" y="${76 - liquidH}" width="48" height="${liquidH}" fill="rgba(6, 182, 212, 0.22)" />
          <path d="M 9 ${76 - liquidH} Q 21 ${74 - liquidH}, 33 ${76 - liquidH} T 57 ${76 - liquidH}" fill="none" stroke="var(--color-cyan)" stroke-width="1.2" class="${isRunning ? 'anim-liquid-wave' : ''}" />
        </g>

        <!-- Internal Agitator Shaft & Dual Impellers -->
        <line x1="33" y1="18" x2="33" y2="76" class="equipment-shaft" />
        
        <!-- Upper Pitched Blade Impeller -->
        <g class="${isRunning ? 'anim-agitator-spin' : ''}">
          <line x1="21" y1="46" x2="45" y2="46" stroke="var(--color-cyan)" stroke-width="2.5" stroke-linecap="round" />
          <polygon points="18,44 24,48 20,49" fill="var(--color-cyan)" />
          <polygon points="48,44 42,48 46,49" fill="var(--color-cyan)" />
        </g>

        <!-- Lower Radial / Sweeping Impeller -->
        <g class="${isRunning ? 'anim-agitator-spin' : ''}">
          <line x1="19" y1="68" x2="47" y2="68" stroke="var(--color-cyan)" stroke-width="2.5" stroke-linecap="round" />
          <polygon points="16,66 22,70 18,71" fill="var(--color-cyan)" />
          <polygon points="50,66 44,70 48,71" fill="var(--color-cyan)" />
        </g>

        <!-- Bottom Dished Head -->
        <path d="M 8 76 C 8 88, 58 88, 58 76 Z" class="equipment-dished-head" />

        <!-- Bottom Center Discharge Nozzle -->
        <rect x="29" y="86" width="8" height="6" class="equipment-flange" />

        <!-- Temperature Badge Callout -->
        <rect x="18" y="28" width="30" height="12" rx="2" fill="rgba(11, 17, 30, 0.9)" stroke="var(--color-amber)" stroke-width="0.8" />
        <text x="33" y="37" font-family="var(--font-mono)" font-size="8" font-weight="700" fill="var(--color-amber)" text-anchor="middle">${tempC}°C</text>

        <!-- Nameplate & Tag Labels -->
        <text x="33" y="58" class="equipment-tag-label">${tag}</text>
        <text x="33" y="104" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        slurryIn: { x: x + 18, y: y + 14 },
        acidIn: { x: x + 48, y: y + 14 },
        jacketIn: { x: x, y: y + 69 },
        jacketOut: { x: x + 66, y: y + 43 },
        dischargeOut: { x: x + 33, y: y + 92 }
      }
    };
  }

  /**
   * 11. ISO 10628 04-04-01: MEMBRANE FILTER PRESS (FP-601)
   * Fixed stationary head, movable follower plate, hydraulic ram cylinder,
   * tie bars, parallel vertical recessed plate pack, and cake discharge hopper.
   */
  static renderFilterPress({ tag = 'FP-601', name = 'Filter Press', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Structural Base & Support Legs -->
        <polygon points="4,48 16,48 18,58 2,58" class="equipment-pier" />
        <polygon points="68,48 80,48 82,58 66,58" class="equipment-pier" />

        <!-- Fixed Stationary Head (Left End / Feed Manifold) -->
        <rect x="6" y="12" width="12" height="38" rx="2" class="equipment-body" fill="var(--bg-surface-3)" />
        <rect x="0" y="26" width="6" height="10" class="equipment-flange" />

        <!-- Dual Side Tie Bars / Support Suspension Rails -->
        <line x1="16" y1="16" x2="68" y2="16" stroke="var(--border-strong)" stroke-width="2.5" />
        <line x1="16" y1="46" x2="68" y2="46" stroke="var(--border-strong)" stroke-width="2.5" />

        <!-- Recessed Chamber Filter Plate Pack (14 Parallel Plates) -->
        <g stroke="var(--color-cyan)" stroke-width="1.8" opacity="0.85">
          <line x1="22" y1="18" x2="22" y2="44" />
          <line x1="25" y1="18" x2="25" y2="44" />
          <line x1="28" y1="18" x2="28" y2="44" />
          <line x1="31" y1="18" x2="31" y2="44" />
          <line x1="34" y1="18" x2="34" y2="44" />
          <line x1="37" y1="18" x2="37" y2="44" />
          <line x1="40" y1="18" x2="40" y2="44" />
          <line x1="43" y1="18" x2="43" y2="44" />
          <line x1="46" y1="18" x2="46" y2="44" />
          <line x1="49" y1="18" x2="49" y2="44" />
          <line x1="52" y1="18" x2="52" y2="44" />
          <line x1="55" y1="18" x2="55" y2="44" />
          <line x1="58" y1="18" x2="58" y2="44" />
          <line x1="61" y1="18" x2="61" y2="44" />
        </g>

        <!-- Movable Follower Plate -->
        <rect x="64" y="14" width="8" height="34" rx="1.5" class="equipment-body" fill="var(--bg-surface-3)" />

        <!-- Hydraulic Closing Cylinder & Ram -->
        <rect x="72" y="24" width="16" height="14" rx="2" class="equipment-motor" />
        <line x1="72" y1="31" x2="64" y2="31" stroke="var(--text-primary)" stroke-width="3" />

        <!-- Bottom Cake Collection Hopper -->
        <polygon points="16,50 66,50 56,64 26,64" fill="rgba(148, 163, 184, 0.2)" stroke="var(--border-medium)" stroke-width="1.2" />

        <!-- Filtrate Outlet Flange -->
        <rect x="64" y="8" width="8" height="6" class="equipment-flange" />

        <!-- Nameplate & Tag Labels -->
        <text x="42" y="34" class="equipment-tag-label" font-size="10">${tag}</text>
        <text x="42" y="76" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        slurryIn: { x: x, y: y + 31 },
        filtrateOut: { x: x + 68, y: y + 8 },
        cakeOut: { x: x + 41, y: y + 64 }
      }
    };
  }

  /**
   * 12. ISO 10628 06-01-01: SHELL & TUBE HEAT EXCHANGER / COOLER (E-701)
   */
  static renderCooler({ tag = 'E-701', name = 'Product Cooler', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Cylindrical Outer Shell Body -->
        <circle cx="24" cy="24" r="20" class="equipment-body" />
        
        <!-- Internal Tube Bundle Pass Chevron -->
        <path d="M 8 24 L 20 12 L 28 36 L 40 24" fill="none" stroke="var(--color-cyan)" stroke-width="2.5" stroke-linecap="round" />

        <!-- Cooling Water Nozzles -->
        <rect x="20" y="0" width="8" height="5" class="equipment-flange" />
        <rect x="20" y="43" width="8" height="5" class="equipment-flange" />

        <!-- Process Fluid Nozzles -->
        <rect x="0" y="20" width="5" height="8" class="equipment-flange" />
        <rect x="43" y="20" width="5" height="8" class="equipment-flange" />

        <!-- Nameplate & Tag Labels -->
        <text x="24" y="28" class="equipment-tag-label" font-size="9">${tag}</text>
        <text x="24" y="58" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        processIn: { x: x, y: y + 24 },
        processOut: { x: x + 48, y: y + 24 },
        cwIn: { x: x + 24, y: y + 48 },
        cwOut: { x: x + 24, y: y }
      }
    };
  }

  /**
   * 13. ISO 10628 01-01-01: VERTICAL STORAGE & SUMP TANK (TK-501 / TK-601 / TK-702)
   */
  static renderTank({ tag = 'TK-702', name = 'PAC Storage', x = 0, y = 0, level = 85, status = 'RUNNING' } = {}) {
    const statusClass = this.getStatusClass(status);
    const liquidH = Math.max(5, Math.min(36, 36 * (level / 100)));

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Top Dished Roof -->
        <path d="M 4 14 C 4 6, 56 6, 56 14 Z" class="equipment-dished-head" />
        <!-- Top Vent -->
        <rect x="26" y="2" width="8" height="6" class="equipment-flange" />

        <!-- Cylindrical Tank Shell -->
        <rect x="4" y="14" width="52" height="42" class="equipment-body" />

        <!-- Dynamic Liquid Fill Level -->
        <rect x="5" y="${55 - liquidH}" width="50" height="${liquidH}" fill="rgba(6, 182, 212, 0.22)" />
        <line x1="5" y1="${55 - liquidH}" x2="55" y2="${55 - liquidH}" stroke="var(--color-cyan)" stroke-width="1.2" />

        <!-- Flat Bottom Baseline -->
        <line x1="2" y1="56" x2="58" y2="56" stroke="var(--border-strong)" stroke-width="2.5" />

        <!-- Level Gauge Sight Glass on Wall -->
        <rect x="50" y="18" width="3" height="34" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="0.8" />
        <rect x="50" y="${52 - liquidH * 0.9}" width="3" height="${liquidH * 0.9}" fill="var(--color-cyan)" />

        <!-- Process Inlet & Outlet Flanges -->
        <rect x="10" y="8" width="8" height="6" class="equipment-flange" />
        <rect x="54" y="44" width="6" height="8" class="equipment-flange" />

        <!-- Nameplate & Tag Labels -->
        <text x="30" y="34" class="equipment-tag-label">${tag}</text>
        <text x="30" y="68" class="equipment-name-label">${name}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        inlet: { x: x + 14, y: y + 8 },
        outlet: { x: x + 60, y: y + 48 }
      }
    };
  }

  /**
   * 14. ISO 10628 07-01-01: CENTRIFUGAL PROCESS PUMP (P-501 / P-601 / P-701)
   */
  static renderPump({ tag = 'P-601', name = 'Digestion Feed Pump', x = 0, y = 0, status = 'RUNNING' } = {}) {
    const isRunning = status === 'RUNNING';
    const statusClass = this.getStatusClass(status);

    const svg = `
      <g class="equipment-group iso-unit ${statusClass}" data-tag="${tag}" transform="translate(${x}, ${y})">
        <!-- Tangential Volute Casing -->
        <circle cx="15" cy="15" r="11" class="equipment-body" />
        <path d="M 6 15 L 6 4 L 18 4" fill="none" stroke="var(--border-strong)" stroke-width="1.8" />

        <!-- Central Suction Eye -->
        <circle cx="15" cy="15" r="4" fill="var(--bg-surface-3)" stroke="var(--border-strong)" stroke-width="1.2" />

        <!-- Drive Motor Shell -->
        <polygon points="19,10 27,6 27,24 19,20" class="equipment-motor" />

        <!-- Suction & Discharge Nozzles -->
        <rect x="0" y="11" width="5" height="8" class="equipment-flange" />
        <rect x="11" y="0" width="8" height="5" class="equipment-flange" />

        <!-- Rotation Indicator -->
        <path d="M 12 11 A 4 4 0 0 1 18 15" fill="none" stroke="var(--color-cyan)" stroke-width="1.2" marker-end="url(#arrow-cyan)" class="${isRunning ? 'anim-pump-spin' : ''}" />

        <!-- Nameplate Label -->
        <text x="15" y="32" class="equipment-tag-label" font-size="8.5">${tag}</text>
      </g>
    `;

    return {
      svg,
      nozzles: {
        suction: { x: x, y: y + 15 },
        discharge: { x: x + 15, y: y }
      }
    };
  }

}
