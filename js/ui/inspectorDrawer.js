/**
 * STREAM & EQUIPMENT INSPECTOR DRAWER
 * Clean Tesla-inspired minimalist drawer displaying only key engineering parameters
 * by default, with one-click expandable toggles to inspect the full EDT, PiP,
 * and stream chemical speciation datasets.
 */

const PARAM_META = {
  // EDT keys
  status: { label: 'Operating Status' },
  fsmState: { label: 'ISA-88 State' },
  healthIndex: { label: 'Health Index', unit: '%', dec: 1 },
  motorKw: { label: 'Nameplate Power', unit: 'kW', dec: 1 },
  ratedPowerKw: { label: 'Rated Power', unit: 'kW', dec: 1 },
  activePowerKw: { label: 'Active Power', unit: 'kW', dec: 2 },
  motorCurrentA: { label: 'Motor Current', unit: 'A', dec: 1 },
  powerFactor: { label: 'Power Factor', dec: 2 },
  vfdFrequencyHz: { label: 'VFD Frequency', unit: 'Hz', dec: 1 },
  vfdSpeedPercent: { label: 'VFD Speed', unit: '%', dec: 1 },
  vibrationMmS: { label: 'Vibration Velocity', unit: 'mm/s', dec: 2 },
  vibrationRms: { label: 'Vibration RMS', unit: 'mm/s', dec: 2 },
  vibrationSeverity: { label: 'ISO 10816 Zone' },
  bearingTempC: { label: 'Bearing Temp', unit: '°C', dec: 1 },
  casingTempC: { label: 'Casing Temp', unit: '°C', dec: 1 },
  shellTempC: { label: 'Shell Temp', unit: '°C', dec: 1 },
  wearMetricName: { label: 'Wear Mechanism' },
  wearPercent: { label: 'Component Wear', unit: '%', dec: 1 },
  remainingLinerHours: { label: 'Liner Life Rem.', unit: 'h', dec: 0 },
  linerLifeRemainingHours: { label: 'Liner Life Rem.', unit: 'h', dec: 0 },
  remainingUsefulLifeHours: { label: 'Remaining Useful Life', unit: 'h', dec: 0 },
  lubricationHealthPercent: { label: 'Lubrication Health', unit: '%', dec: 1 },
  ratedThroughputTph: { label: 'Rated Throughput', unit: 't/h', dec: 2 },
  actualThroughputTph: { label: 'Actual Throughput', unit: 't/h', dec: 3 },
  levelPercent: { label: 'Fill Level', unit: '%', dec: 1 },
  storedMassTonnes: { label: 'Stored Mass', unit: 't', dec: 1 },
  storedVolumeM3: { label: 'Stored Volume', unit: 'm³', dec: 2 },
  totalVolumeM3: { label: 'Total Volume', unit: 'm³', dec: 1 },
  volumeM3: { label: 'Vessel Volume', unit: 'm³', dec: 2 },
  bottomStressKPa: { label: 'Bottom Stress', unit: 'kPa', dec: 1 },
  diffPressurePa: { label: 'Diff. Pressure', unit: 'Pa', dec: 0 },
  pressureDropPa: { label: 'Pressure Drop', unit: 'Pa', dec: 0 },
  corrosionRateMmYr: { label: 'Corrosion Rate', unit: 'mm/yr', dec: 3 },
  coolingDutyKw: { label: 'Cooling Duty', unit: 'kW', dec: 1 },
  coolingWaterFlowM3H: { label: 'Cooling Water Flow', unit: 'm³/h', dec: 2 },
  jacketHeatingKw: { label: 'Jacket Heating', unit: 'kW', dec: 1 },
  jacketAreaM2: { label: 'Jacket Area', unit: 'm²', dec: 1 },
  filtrationAreaM2: { label: 'Filtration Area', unit: 'm²', dec: 1 },
  agitatorSpeedRpm: { label: 'Agitator Speed', unit: 'RPM', dec: 0 },
  driveSpeedRpm: { label: 'Drive Speed', unit: 'RPM', dec: 1 },
  drumSpeedRpm: { label: 'Drum Speed', unit: 'RPM', dec: 1 },
  npshAvailableM: { label: 'NPSH Available', unit: 'm', dec: 2 },
  npshRequiredM: { label: 'NPSH Required', unit: 'm', dec: 2 },
  diameterM: { label: 'Diameter', unit: 'm', dec: 2 },
  lengthM: { label: 'Length', unit: 'm', dec: 2 },
  slopePercent: { label: 'Kiln Slope', unit: '%', dec: 1 },
  refractoryThicknessMm: { label: 'Refractory Thickness', unit: 'mm', dec: 0 },
  magneticFieldTesla: { label: 'Magnetic Field', unit: 'T', dec: 2 },
  airToClothMMin: { label: 'Air-to-Cloth Ratio', unit: 'm/min', dec: 2 },
  pulseCleaningIntervalSec: { label: 'Pulse Interval', unit: 's', dec: 0 },
  maxSqueezePressureBar: { label: 'Squeeze Pressure', unit: 'bar', dec: 1 },
  cycleTimeMinutes: { label: 'Cycle Time', unit: 'min', dec: 1 },
  criticalSpeedPercent: { label: 'Critical Speed', unit: '%', dec: 1 },
  ballChargeVolumePercent: { label: 'Ball Charge', unit: '%', dec: 1 },
  beltSpeedMS: { label: 'Belt Speed', unit: 'm/s', dec: 2 },
  beltWidthMm: { label: 'Belt Width', unit: 'mm', dec: 0 },
  drumDiameterM: { label: 'Drum Diameter', unit: 'm', dec: 2 },
  drumWidthM: { label: 'Drum Width', unit: 'm', dec: 2 },
  bagCount: { label: 'Bag Count', dec: 0 },
  plateCount: { label: 'Plate Count', dec: 0 },
  // PiP keys
  massThroughputKgH: { label: 'Mass Throughput', unit: 'kg/h', dec: 1 },
  inletMassKgH: { label: 'Total Inlet Mass', unit: 'kg/h', dec: 2 },
  outletMassKgH: { label: 'Total Outlet Mass', unit: 'kg/h', dec: 2 },
  massBalanceErrorPct: { label: 'Balance Error', unit: '%', dec: 2 },
  heatDutyKw: { label: 'Heat Duty (Q)', unit: 'kW', dec: 2 },
  exchangerDutyKw: { label: 'HX Heat Transfer', unit: 'kW', dec: 2 },
  shaftWorkKw: { label: 'Shaft Work (W)', unit: 'kW', dec: 2 },
  inletEnthalpyKw: { label: 'Inlet Enthalpy (H_in)', unit: 'kW', dec: 2 },
  outletEnthalpyKw: { label: 'Outlet Enthalpy (H_out)', unit: 'kW', dec: 2 },
  energyBalanceErrorKw: { label: 'Energy Error', unit: 'kW', dec: 2 },
  reactorVolumeM3: { label: 'Reactor Volume', unit: 'm³', dec: 3 },
  processTempC: { label: 'Process Temp', unit: '°C', dec: 1 },
  processPressureBara: { label: 'Process Pressure', unit: 'bara', dec: 2 },
  operatingTempC: { label: 'Operating Temp', unit: '°C', dec: 1 },
  operatingPressureBara: { label: 'Operating Pressure', unit: 'bara', dec: 2 },
  residenceTimeMin: { label: 'Residence Time', unit: 'min', dec: 1 },
  residenceTimeHours: { label: 'Residence Time', unit: 'h', dec: 2 },
  solidsResidenceTimeMin: { label: 'Solids Residence Time', unit: 'min', dec: 1 },
  maturationTimeHours: { label: 'Maturation Time', unit: 'h', dec: 2 },
  conversionMetricName: { label: 'Conversion Metric' },
  conversionExtentPercent: { label: 'Conversion Extent', unit: '%', dec: 1 },
  physicalTransformation: { label: 'Transformation' },
  burningZoneTempC: { label: 'Burning Zone Temp', unit: '°C', dec: 1 },
  feedZoneTempC: { label: 'Feed Zone Temp', unit: '°C', dec: 1 },
  basicityRatioPercent: { label: 'Basicity Ratio', unit: '%', dec: 1 },
  kegginAl13ActivePercent: { label: 'Keggin Al13 Active', unit: '%', dec: 1 },
  kegginAlBFraction: { label: 'Al(b) Fraction', dec: 3 },
  monomerAlAFraction: { label: 'Al(a) Fraction', dec: 3 },
  residualColloidAlCFraction: { label: 'Al(c) Fraction', dec: 3 },
  caDosingRateKgH: { label: 'CaAl2O4 Dosing', unit: 'kg/h', dec: 1 },
  freeHclPercent: { label: 'Free HCl', unit: '%', dec: 2 },
  pH: { label: 'pH', dec: 2 },
  reactionHeatGenKw: { label: 'Reaction Heat', unit: 'kW', dec: 1 },
  aluminaConversionStage1: { label: 'Stage 1 Al2O3 Conv.', dec: 3 },
  cumulativeAluminaConversion: { label: 'Cumulative Al2O3 Conv.', dec: 3 },
  gibbsiteDehydrationConversion: { label: 'Gibbsite Dehydration', dec: 3 },
  haematiteReductionConversion: { label: 'Haematite Reduction', dec: 3 },
  activeAl2O3GradePercent: { label: 'Active Al2O3 Grade', unit: '%', dec: 1 },
  collectionEfficiencyPercent: { label: 'Collection Efficiency', unit: '%', dec: 1 },
  particulateCaptureEfficiency: { label: 'PM Capture Efficiency', unit: '%', dec: 2 },
  inletDustLoadingGM3: { label: 'Inlet Dust Load', unit: 'g/m³', dec: 2 },
  outletDustLoadingGM3: { label: 'Outlet Dust Load', unit: 'g/m³', dec: 3 },
  dustKnockoutKgH: { label: 'Dust Knockout', unit: 'kg/h', dec: 1 },
  ironRecoveryPercent: { label: 'Iron Recovery', unit: '%', dec: 1 },
  magnetiteByproductKgH: { label: 'Magnetite Byproduct', unit: 'kg/h', dec: 1 },
  magnetiteProductPurityPercent: { label: 'Magnetite Purity', unit: '%', dec: 1 },
  silicaFilterCakeKgH: { label: 'Silica Filter Cake', unit: 'kg/h', dec: 1 },
  cakeMoisturePercent: { label: 'Cake Moisture', unit: '%', dec: 1 },
  clarifiedPlpFiltrateKgH: { label: 'PLP Filtrate', unit: 'kg/h', dec: 1 },
  filtrateSuspendedSolidsPpm: { label: 'Filtrate TSS', unit: 'ppm', dec: 1 },
  solidsFractionPercent: { label: 'Solids Fraction', unit: '%', dec: 1 },
  slurryDensityKgM3: { label: 'Slurry Density', unit: 'kg/m³', dec: 1 },
  slurryFeedKgH: { label: 'Slurry Feed', unit: 'kg/h', dec: 1 },
  bulkDensityKgM3: { label: 'Bulk Density', unit: 'kg/m³', dec: 0 },
  moisturePercent: { label: 'Moisture', unit: '%', dec: 1 },
  feedSizeD80Mm: { label: 'Feed D80', unit: 'mm', dec: 1 },
  productSizeD80Mm: { label: 'Product D80', unit: 'mm', dec: 1 },
  productD80Microns: { label: 'Product D80', unit: 'µm', dec: 1 },
  reductionRatio: { label: 'Reduction Ratio', dec: 2 },
  specificEnergyKwhT: { label: 'Specific Energy', unit: 'kWh/t', dec: 2 },
  workIndexWi: { label: 'Bond Work Index', unit: 'kWh/t', dec: 1 },
  productSpecificGravity: { label: 'Specific Gravity', dec: 3 },
  liquidDensityGcm3: { label: 'Liquid Density', unit: 'g/cm³', dec: 3 },
  headMeters: { label: 'Discharge Head', unit: 'm', dec: 1 },
  gasInletFlowM3H: { label: 'Gas Inlet Flow', unit: 'm³/h', dec: 1 },
  circulatingLoadPercent: { label: 'Circulating Load', unit: '%', dec: 1 },
  bridgingRiskPercent: { label: 'Bridging Risk', unit: '%', dec: 1 },
  bedFillDegreePercent: { label: 'Bed Fill Degree', unit: '%', dec: 1 },
  beltLoadingKgM: { label: 'Belt Loading', unit: 'kg/m', dec: 2 },
  feedRateKgH: { label: 'Feed Rate', unit: 'kg/h', dec: 1 },
  cqaName: { label: 'CQA Attribute' },
  cqaTarget: { label: 'CQA Target' },
  cqaValue: { label: 'CQA Value' },
  cqaCompliance: { label: 'CQA Compliance' }
};

function formatKeyLabel(key) {
  if (PARAM_META[key]) return PARAM_META[key].label;
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/\b(Kg H|Kw|Mm|Hz|Rpm|Rms|M3 H|M3|C|Bara|Pa|Kpa|Ppm|Pct)\b/gi, (m) => m);
}

function formatParamValue(key, val) {
  if (val === null || val === undefined || val === '') return '—';
  const meta = PARAM_META[key];
  if (typeof val === 'number') {
    const dec = meta && meta.dec !== undefined ? meta.dec : (Math.abs(val) >= 100 ? 1 : (Math.abs(val) >= 1 ? 2 : 3));
    const formatted = val.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return meta && meta.unit ? `${formatted} ${meta.unit}` : formatted;
  }
  return String(val);
}

export class InspectorDrawer {
  constructor(engine) {
    this.engine = engine;
    this.container = null;
    this.isOpen = false;
    this.currentData = null; // { type: 'stream' | 'equipment', id: string }
    this.showAllEdt = false;
    this.showAllPip = false;
    this.showAllStreamComp = false;

    this.createDom();
  }

  createDom() {
    this.container = document.createElement("div");
    this.container.id = "inspector-drawer";
    this.container.className = "drawer-panel";
    document.body.appendChild(this.container);
  }

  inspectStream(streamId) {
    const stream = this.engine.getStream(streamId);
    if (!stream) return;
    this.currentData = { type: 'stream', id: streamId };
    this.showAllStreamComp = false;
    this.renderStream(stream);
    this.open();
  }

  inspectEquipment(tag) {
    const eq = this.engine.equipment[tag];
    if (!eq) return;
    this.currentData = { type: 'equipment', id: tag };
    this.showAllEdt = false;
    this.showAllPip = false;
    this.renderEquipment(eq);
    this.open();
  }

  open() {
    this.isOpen = true;
    this.container.classList.add("open");
  }

  close() {
    this.isOpen = false;
    this.container.classList.remove("open");
    this.currentData = null;
  }

  renderStream(stream) {
    const entries = Object.entries(stream.comp || {}).sort((a, b) => b[1] - a[1]);
    const hasMore = entries.length > 4;
    const visibleEntries = (!hasMore || this.showAllStreamComp) ? entries : entries.slice(0, 4);

    this.container.innerHTML = `
      <div class="drawer-header">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="padding: 2px 7px; border-radius: 4px; background: #f0f0f0; border: 1px solid #d0d1d2; font-family: var(--font-mono); font-weight: 700; font-size: 11.5px; color: #171a20;">S-${stream.id}</span>
            <span class="drawer-title" style="font-size: 14px;">${stream.name}</span>
          </div>
          <div style="font-size: 11px; color: var(--text-secondary); margin-top: 4px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <span>Area ${stream.area}</span>
            <span>&bull;</span>
            <span style="text-transform: uppercase;">${stream.phase}</span>
            ${stream.lineSpec ? `<span>&bull;</span><span style="font-family: var(--font-mono); color: #171a20; background: #f7f7f7; padding: 1px 6px; border-radius: 3px; border: 1px solid #e5e5e5;">${stream.lineSpec}</span>` : ''}
          </div>
          ${stream.fromUnit || stream.toUnit ? `
          <div style="font-size: 10.5px; color: var(--text-tertiary); margin-top: 4px; font-family: var(--font-mono);">
            ${stream.fromUnit || 'Plant Boundary'} &rarr; ${stream.toUnit || 'Process Train'}
          </div>` : ''}
        </div>
        <button class="faceplate-close" id="inspector-close-btn">&times;</button>
      </div>

      <div class="drawer-content">
        <!-- THERMODYNAMIC STATE CARD -->
        <div class="control-card">
          <span class="control-card-title">Thermodynamic State</span>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;">
            <div style="background: #f7f7f7; padding: 9px 10px; border-radius: 4px; border: 1px solid #e5e5e5;">
              <div style="font-size: 10px; color: #75777b; text-transform: uppercase; letter-spacing: 0.04em;">Mass Flow</div>
              <div id="insp-stream-mass" style="font-size: 13.5px; font-weight: 700; color: #171a20; font-family: var(--font-mono); margin-top: 2px;">${stream.massFlowKgH.toFixed(2)} kg/h</div>
              ${stream.volFlowM3H ? `<div style="font-size: 10px; color: #75777b; font-family: var(--font-mono); margin-top: 1px;">${stream.volFlowM3H.toFixed(3)} m³/h</div>` : ''}
            </div>
            <div style="background: #f7f7f7; padding: 9px 10px; border-radius: 4px; border: 1px solid #e5e5e5;">
              <div style="font-size: 10px; color: #75777b; text-transform: uppercase; letter-spacing: 0.04em;">Temperature</div>
              <div id="insp-stream-temp" style="font-size: 13.5px; font-weight: 700; color: #171a20; font-family: var(--font-mono); margin-top: 2px;">${stream.temperatureC.toFixed(1)} °C</div>
            </div>
            <div style="background: #f7f7f7; padding: 9px 10px; border-radius: 4px; border: 1px solid #e5e5e5;">
              <div style="font-size: 10px; color: #75777b; text-transform: uppercase; letter-spacing: 0.04em;">Pressure</div>
              <div style="font-size: 13.5px; font-weight: 700; color: #171a20; font-family: var(--font-mono); margin-top: 2px;">${stream.pressureBara.toFixed(2)} bara</div>
            </div>
            <div style="background: #f7f7f7; padding: 9px 10px; border-radius: 4px; border: 1px solid #e5e5e5;">
              <div style="font-size: 10px; color: #75777b; text-transform: uppercase; letter-spacing: 0.04em;">Density</div>
              <div style="font-size: 13.5px; font-weight: 700; color: #171a20; font-family: var(--font-mono); margin-top: 2px;">${stream.densityKgM3.toFixed(1)} kg/m³</div>
              <div id="insp-stream-enth" style="font-size: 10px; color: #75777b; font-family: var(--font-mono); margin-top: 1px;">${(stream.enthalpyKw ?? 0).toFixed(2)} kW</div>
            </div>
          </div>
        </div>

        <!-- COMPOSITION BREAKDOWN -->
        <div class="control-card">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span class="control-card-title">Chemical Speciation</span>
            <span style="font-size: 10px; color: #75777b; font-family: var(--font-mono);">${entries.length} components</span>
          </div>
          <table class="insp-full-table">
            <thead>
              <tr style="border-bottom: 1px solid #d0d1d2; color: #75777b; text-align: left; font-size: 10px; text-transform: uppercase;">
                <th style="padding-bottom: 5px; font-weight: 600;">Component</th>
                <th style="padding-bottom: 5px; font-weight: 600; text-align: right;">Mass %</th>
                <th style="padding-bottom: 5px; font-weight: 600; text-align: right;">kg/h</th>
              </tr>
            </thead>
            <tbody>
              ${visibleEntries.map(([comp, frac]) => `
                <tr>
                  <td style="font-weight: 600; color: #171a20;">${comp}</td>
                  <td class="insp-full-val">${(frac * 100).toFixed(2)}%</td>
                  <td class="insp-full-val" style="color: #5c5e62;">${(stream.massFlowKgH * frac).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ${hasMore ? `
            <button type="button" class="insp-expand-btn" id="btn-toggle-stream-comp">
              <span>${this.showAllStreamComp ? 'Show key components' : `Show all ${entries.length} components`}</span>
              <span>${this.showAllStreamComp ? '−' : '+'}</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;

    this.attachStreamHandlers(stream);
  }

  renderEquipment(eq) {
    const fsm = this.engine.fsms ? this.engine.fsms[eq.tag] : null;
    const fsmStatus = fsm ? fsm.getStatus() : { state: eq.edt.status, unmetPermissives: [], activeTrips: [] };
    const edt = eq.edt || {};
    const pip = eq.pip || {};

    const stateDotColor = fsmStatus.state === "RUNNING"
      ? "#127a48"
      : fsmStatus.state === "TRIPPED"
      ? "#c91d22"
      : fsmStatus.state === "STARTING"
      ? "#3e6ae1"
      : fsmStatus.state === "INTERLOCK_INHIBITED"
      ? "#b45309"
      : "#75777b";

    const vibVal = edt.vibrationRms ?? edt.vibrationMmS ?? 0;
    const shortZone = (edt.vibrationSeverity || '').split(':')[0] || (vibVal < 2.3 ? 'Zone A' : vibVal < 4.5 ? 'Zone B' : 'Zone C');
    const rulHrs = Math.round(edt.remainingUsefulLifeHours ?? edt.remainingLinerHours ?? 0);

    // Primary mechanical metric (adapt gracefully for non-motorized static vessels)
    let secondaryRowHtml = '';
    if ((edt.ratedPowerKw || 0) > 0) {
      secondaryRowHtml = `
        <div class="insp-kpi-row">
          <span class="insp-kpi-label">Drive Power</span>
          <span class="insp-kpi-val" id="insp-edt-power">${(edt.activePowerKw || 0).toFixed(2)} / ${edt.ratedPowerKw} kW</span>
        </div>`;
    } else if (edt.levelPercent !== undefined) {
      secondaryRowHtml = `
        <div class="insp-kpi-row">
          <span class="insp-kpi-label">Fill Level</span>
          <span class="insp-kpi-val" id="insp-edt-power">${Number(edt.levelPercent).toFixed(1)}%</span>
        </div>`;
    } else if (edt.diffPressurePa !== undefined || edt.pressureDropPa !== undefined) {
      const dp = edt.diffPressurePa ?? edt.pressureDropPa;
      secondaryRowHtml = `
        <div class="insp-kpi-row">
          <span class="insp-kpi-label">Diff. Pressure</span>
          <span class="insp-kpi-val" id="insp-edt-power">${Number(dp).toFixed(0)} Pa</span>
        </div>`;
    } else if (edt.storedMassTonnes !== undefined) {
      secondaryRowHtml = `
        <div class="insp-kpi-row">
          <span class="insp-kpi-label">Stored Mass</span>
          <span class="insp-kpi-val" id="insp-edt-power">${Number(edt.storedMassTonnes).toFixed(1)} t</span>
        </div>`;
    }

    const edtEntries = Object.entries(edt).filter(([k]) => k !== 'activeTrips' && k !== 'unmetPermissives');
    const pipEntries = Object.entries(pip);

    this.container.innerHTML = `
      <div class="drawer-header">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 13px; font-weight: 700; color: #171a20; background: #f0f0f0; border: 1px solid #d0d1d2; border-radius: 4px; padding: 1px 7px; font-family: var(--font-mono);">${eq.tag}</span>
            <span class="drawer-title" style="font-size: 14px;">${eq.name}</span>
          </div>
          <div style="font-size: 11px; color: var(--text-secondary); margin-top: 3px;">Area ${eq.area} &bull; ${eq.type}</div>
        </div>
        <button class="faceplate-close" id="inspector-close-btn">&times;</button>
      </div>

      <div class="drawer-content">
        <!-- ISA-88 OPERATING STATE -->
        <div class="control-card">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span class="control-card-title">Operating State (ISA-88)</span>
            <span class="status-pill" style="font-size: 10px; color: ${stateDotColor}; border-color: #e5e5e5; background: #f7f7f7;">
              <span class="status-dot" style="background: ${stateDotColor};"></span>
              ${fsmStatus.state}
            </span>
          </div>

          <div style="display: flex; gap: 8px;">
            <button class="btn-control btn-primary" id="fsm-start-btn" style="flex: 1; height: 30px; font-size: 11px; justify-content: center;" ${fsmStatus.state === 'RUNNING' || fsmStatus.state === 'STARTING' ? 'disabled' : ''}>Start</button>
            <button class="btn-control" id="fsm-stop-btn" style="flex: 1; height: 30px; font-size: 11px; justify-content: center;" ${fsmStatus.state === 'STOPPED' ? 'disabled' : ''}>Stop</button>
            <button class="btn-control btn-danger" id="fsm-reset-btn" style="flex: 1; height: 30px; font-size: 11px; justify-content: center;" ${fsmStatus.state !== 'TRIPPED' && fsmStatus.state !== 'INTERLOCK_INHIBITED' ? 'disabled' : ''}>Reset SIS</button>
          </div>

          ${fsmStatus.activeTrips && fsmStatus.activeTrips.length > 0 ? `
            <div style="padding: 8px 10px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px; font-size: 11px; color: #c91d22;">
              <strong>Active Trip Interlock</strong>
              ${fsmStatus.activeTrips.map(t => `<div style="margin-top: 2px;">&bull; ${t.description}</div>`).join('')}
            </div>
          ` : ''}

          ${fsmStatus.unmetPermissives && fsmStatus.unmetPermissives.length > 0 ? `
            <div style="padding: 8px 10px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 4px; font-size: 11px; color: #b45309;">
              <strong>Unmet Start Permissives</strong>
              ${fsmStatus.unmetPermissives.map(p => `<div style="margin-top: 2px;">&bull; ${p.description}</div>`).join('')}
            </div>
          ` : ''}
        </div>

        <!-- EQUIPMENT DIGITAL TWIN (EDT) — KEY PARAMETERS -->
        <div class="control-card">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span class="control-card-title">Equipment Twin (EDT)</span>
            <span style="font-size: 10px; color: #75777b; font-family: var(--font-mono);">Mechanical</span>
          </div>

          <div class="insp-kpi-list">
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Health Index</span>
              <span class="insp-kpi-val" id="insp-edt-health">${(edt.healthIndex ?? 95).toFixed(1)}%</span>
            </div>
            ${secondaryRowHtml}
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Vibration (ISO 10816)</span>
              <span class="insp-kpi-val" id="insp-edt-vib">${vibVal.toFixed(2)} mm/s &middot; ${shortZone}</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Bearing Temp</span>
              <span class="insp-kpi-val" id="insp-edt-bearing">${edt.bearingTempC !== undefined ? Number(edt.bearingTempC).toFixed(1) + ' °C' : '—'}</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">
                Component Wear
                ${edt.wearMetricName ? `<span class="insp-kpi-sub">${edt.wearMetricName}</span>` : ''}
              </span>
              <span class="insp-kpi-val" id="insp-edt-wear">${(edt.wearPercent ?? 0).toFixed(1)}% &middot; ${rulHrs.toLocaleString()} h RUL</span>
            </div>
          </div>

          <button type="button" class="insp-expand-btn" id="btn-toggle-edt-all" aria-expanded="${this.showAllEdt}">
            <span>${this.showAllEdt ? 'Hide full parameters' : `Show all parameters (${edtEntries.length})`}</span>
            <span>${this.showAllEdt ? '−' : '+'}</span>
          </button>

          <div class="insp-full-wrap" id="insp-edt-full-wrap" style="display: ${this.showAllEdt ? 'block' : 'none'};">
            <table class="insp-full-table">
              <tbody>
                ${edtEntries.map(([k, v]) => `
                  <tr>
                    <td class="insp-full-key">${formatKeyLabel(k)}</td>
                    <td class="insp-full-val" data-edt-key="${k}">${formatParamValue(k, v)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- PRODUCT-IN-PROCESS (PiP) TWIN — KEY PARAMETERS -->
        <div class="control-card">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span class="control-card-title">Product Twin (PiP)</span>
            <span style="font-size: 10px; color: #75777b; font-family: var(--font-mono);">Process &amp; Quality</span>
          </div>

          <div class="insp-kpi-list">
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Mass Throughput</span>
              <span class="insp-kpi-val" id="insp-pip-mass">${(pip.massThroughputKgH ?? 0).toFixed(1)} kg/h</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Mass Balance</span>
              <span class="insp-kpi-val" id="insp-pip-mbal" style="color: ${(pip.massBalanceErrorPct ?? 0) <= 0.1 ? '#127a48' : '#b45309'};">${(pip.inletMassKgH ?? pip.massThroughputKgH ?? 0).toFixed(1)} in / ${(pip.outletMassKgH ?? pip.massThroughputKgH ?? 0).toFixed(1)} out (${(pip.massBalanceErrorPct ?? 0).toFixed(2)}% diff)</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Energy Balance</span>
              <span class="insp-kpi-val" id="insp-pip-ebal" style="font-size: 11px; color: ${(pip.energyBalanceErrorKw ?? 0) <= 0.1 ? '#127a48' : '#b45309'};">${(pip.inletEnthalpyKw ?? 0).toFixed(1)} ${((pip.heatDutyKw ?? 0) + (pip.shaftWorkKw ?? 0)) >= 0 ? '+' : '−'} ${Math.abs((pip.heatDutyKw ?? 0) + (pip.shaftWorkKw ?? 0)).toFixed(1)} = ${(pip.outletEnthalpyKw ?? 0).toFixed(1)} kW (${(pip.energyBalanceErrorKw ?? 0).toFixed(2)} diff)</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">Operating Conditions</span>
              <span class="insp-kpi-val" id="insp-pip-cond">${pip.processTempC !== undefined ? Number(pip.processTempC).toFixed(1) : '—'} °C &middot; ${pip.processPressureBara !== undefined ? Number(pip.processPressureBara).toFixed(2) : '—'} bara</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">${pip.conversionMetricName || 'Conversion'}</span>
              <span class="insp-kpi-val" id="insp-pip-conv">${pip.conversionExtentPercent !== undefined ? Number(pip.conversionExtentPercent).toFixed(1) + '%' : '—'}</span>
            </div>
            <div class="insp-kpi-row">
              <span class="insp-kpi-label">
                ${pip.cqaName || 'GWCL CQA'}
                ${pip.cqaTarget ? `<span class="insp-kpi-sub">Target: ${pip.cqaTarget}</span>` : ''}
              </span>
              <span class="insp-kpi-val" id="insp-pip-cqa">${pip.cqaValue || '—'}${pip.cqaCompliance ? ` &middot; <span style="color: ${pip.cqaCompliance === 'COMPLIANT' ? '#127a48' : '#b45309'};">${pip.cqaCompliance}</span>` : ''}</span>
            </div>
          </div>

          <button type="button" class="insp-expand-btn" id="btn-toggle-pip-all" aria-expanded="${this.showAllPip}">
            <span>${this.showAllPip ? 'Hide full parameters' : `Show all parameters (${pipEntries.length})`}</span>
            <span>${this.showAllPip ? '−' : '+'}</span>
          </button>

          <div class="insp-full-wrap" id="insp-pip-full-wrap" style="display: ${this.showAllPip ? 'block' : 'none'};">
            <table class="insp-full-table">
              <tbody>
                ${pipEntries.map(([k, v]) => `
                  <tr>
                    <td class="insp-full-key">${formatKeyLabel(k)}</td>
                    <td class="insp-full-val" data-pip-key="${k}">${formatParamValue(k, v)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    this.attachEquipmentHandlers(eq.tag, edtEntries.length, pipEntries.length);
  }

  attachHandlers() {
    const closeBtn = this.container.querySelector("#inspector-close-btn");
    if (closeBtn) closeBtn.addEventListener("click", () => this.close());
  }

  attachStreamHandlers(stream) {
    this.attachHandlers();
    const toggleBtn = this.container.querySelector("#btn-toggle-stream-comp");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        this.showAllStreamComp = !this.showAllStreamComp;
        this.renderStream(stream);
      });
    }
  }

  attachEquipmentHandlers(tag, edtCount, pipCount) {
    this.attachHandlers();

    const edtToggle = this.container.querySelector("#btn-toggle-edt-all");
    const edtWrap = this.container.querySelector("#insp-edt-full-wrap");
    if (edtToggle && edtWrap) {
      edtToggle.addEventListener("click", () => {
        this.showAllEdt = !this.showAllEdt;
        edtWrap.style.display = this.showAllEdt ? "block" : "none";
        edtToggle.setAttribute("aria-expanded", String(this.showAllEdt));
        edtToggle.innerHTML = `<span>${this.showAllEdt ? 'Hide full parameters' : `Show all parameters (${edtCount})`}</span><span>${this.showAllEdt ? '−' : '+'}</span>`;
      });
    }

    const pipToggle = this.container.querySelector("#btn-toggle-pip-all");
    const pipWrap = this.container.querySelector("#insp-pip-full-wrap");
    if (pipToggle && pipWrap) {
      pipToggle.addEventListener("click", () => {
        this.showAllPip = !this.showAllPip;
        pipWrap.style.display = this.showAllPip ? "block" : "none";
        pipToggle.setAttribute("aria-expanded", String(this.showAllPip));
        pipToggle.innerHTML = `<span>${this.showAllPip ? 'Hide full parameters' : `Show all parameters (${pipCount})`}</span><span>${this.showAllPip ? '−' : '+'}</span>`;
      });
    }

    const fsm = this.engine.fsms ? this.engine.fsms[tag] : null;
    if (!fsm) return;

    const fsmContext = {
      instruments: this.engine.instruments,
      equipment: this.engine.equipment,
      streams: this.engine.streams,
      fsms: this.engine.fsms
    };

    const startBtn = this.container.querySelector("#fsm-start-btn");
    if (startBtn) {
      startBtn.addEventListener("click", () => {
        fsm.start(fsmContext);
        this.renderEquipment(this.engine.equipment[tag]);
      });
    }

    const stopBtn = this.container.querySelector("#fsm-stop-btn");
    if (stopBtn) {
      stopBtn.addEventListener("click", () => {
        fsm.stop();
        this.renderEquipment(this.engine.equipment[tag]);
      });
    }

    const resetBtn = this.container.querySelector("#fsm-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        fsm.reset(fsmContext);
        this.renderEquipment(this.engine.equipment[tag]);
      });
    }
  }

  update() {
    if (!this.isOpen || !this.currentData) return;
    if (this.currentData.type === 'stream') {
      const s = this.engine.getStream(this.currentData.id);
      if (s) {
        const massEl = this.container.querySelector("#insp-stream-mass");
        const tempEl = this.container.querySelector("#insp-stream-temp");
        const enthEl = this.container.querySelector("#insp-stream-enth");
        if (massEl) massEl.textContent = `${s.massFlowKgH.toFixed(2)} kg/h`;
        if (tempEl) tempEl.textContent = `${s.temperatureC.toFixed(1)} °C`;
        if (enthEl) enthEl.textContent = `${(s.enthalpyKw ?? 0).toFixed(2)} kW`;
      }
    } else if (this.currentData.type === 'equipment') {
      const eq = this.engine.equipment[this.currentData.id];
      if (!eq) return;
      const edt = eq.edt || {};
      const pip = eq.pip || {};

      const healthEl = this.container.querySelector("#insp-edt-health");
      if (healthEl && edt.healthIndex !== undefined) healthEl.textContent = `${edt.healthIndex.toFixed(1)}%`;

      const powerEl = this.container.querySelector("#insp-edt-power");
      if (powerEl) {
        if ((edt.ratedPowerKw || 0) > 0) {
          powerEl.textContent = `${(edt.activePowerKw || 0).toFixed(2)} / ${edt.ratedPowerKw} kW`;
        } else if (edt.levelPercent !== undefined) {
          powerEl.textContent = `${Number(edt.levelPercent).toFixed(1)}%`;
        }
      }

      const vibVal = edt.vibrationRms ?? edt.vibrationMmS;
      const vibEl = this.container.querySelector("#insp-edt-vib");
      if (vibEl && vibVal !== undefined) {
        const shortZone = (edt.vibrationSeverity || '').split(':')[0] || (vibVal < 2.3 ? 'Zone A' : vibVal < 4.5 ? 'Zone B' : 'Zone C');
        vibEl.textContent = `${vibVal.toFixed(2)} mm/s · ${shortZone}`;
      }

      const bearingEl = this.container.querySelector("#insp-edt-bearing");
      if (bearingEl && edt.bearingTempC !== undefined) bearingEl.textContent = `${Number(edt.bearingTempC).toFixed(1)} °C`;

      const wearEl = this.container.querySelector("#insp-edt-wear");
      if (wearEl) {
        const rulHrs = Math.round(edt.remainingUsefulLifeHours ?? edt.remainingLinerHours ?? 0);
        wearEl.textContent = `${(edt.wearPercent ?? 0).toFixed(1)}% · ${rulHrs.toLocaleString()} h RUL`;
      }

      const massEl = this.container.querySelector("#insp-pip-mass");
      if (massEl && pip.massThroughputKgH !== undefined) massEl.textContent = `${pip.massThroughputKgH.toFixed(1)} kg/h`;

      const mbalEl = this.container.querySelector("#insp-pip-mbal");
      if (mbalEl && pip.inletMassKgH !== undefined && pip.outletMassKgH !== undefined) {
        const err = pip.massBalanceErrorPct ?? 0;
        mbalEl.textContent = `${pip.inletMassKgH.toFixed(1)} in / ${pip.outletMassKgH.toFixed(1)} out (${err.toFixed(2)}% diff)`;
        mbalEl.style.color = err <= 0.1 ? '#127a48' : '#b45309';
      }

      const ebalEl = this.container.querySelector("#insp-pip-ebal");
      if (ebalEl && pip.inletEnthalpyKw !== undefined && pip.outletEnthalpyKw !== undefined) {
        const qw = (pip.heatDutyKw ?? 0) + (pip.shaftWorkKw ?? 0);
        const eerr = pip.energyBalanceErrorKw ?? 0;
        ebalEl.textContent = `${pip.inletEnthalpyKw.toFixed(1)} ${qw >= 0 ? '+' : '−'} ${Math.abs(qw).toFixed(1)} = ${pip.outletEnthalpyKw.toFixed(1)} kW (${eerr.toFixed(2)} diff)`;
        ebalEl.style.color = eerr <= 0.1 ? '#127a48' : '#b45309';
      }

      const condEl = this.container.querySelector("#insp-pip-cond");
      if (condEl && pip.processTempC !== undefined && pip.processPressureBara !== undefined) {
        condEl.textContent = `${Number(pip.processTempC).toFixed(1)} °C · ${Number(pip.processPressureBara).toFixed(2)} bara`;
      }

      const convEl = this.container.querySelector("#insp-pip-conv");
      if (convEl && pip.conversionExtentPercent !== undefined) convEl.textContent = `${Number(pip.conversionExtentPercent).toFixed(1)}%`;

      // Update expanded full parameter tables if visible
      if (this.showAllEdt) {
        this.container.querySelectorAll("[data-edt-key]").forEach((cell) => {
          const k = cell.getAttribute("data-edt-key");
          if (edt[k] !== undefined) cell.textContent = formatParamValue(k, edt[k]);
        });
      }
      if (this.showAllPip) {
        this.container.querySelectorAll("[data-pip-key]").forEach((cell) => {
          const k = cell.getAttribute("data-pip-key");
          if (pip[k] !== undefined) cell.textContent = formatParamValue(k, pip[k]);
        });
      }
    }
  }

  /**
   * Renders a minimalist mechanical vendor datasheet card for auxiliary 3D plant units
   * that are not part of the 26 primary Aspen simulation Dual-Twin records.
   */
  inspectVendorAsset(spec) {
    if (!spec) return;
    this.currentData = { type: 'vendor', id: spec.tag };

    const streamPills = (spec.streams || []).map((sid) => `
      <button class="insp-stream-pill" data-sid="${sid}" style="font-family: var(--font-mono); font-size: 11px; padding: 3px 8px; border-radius: 4px; border: 1px solid #d0d1d2; background: #f7f7f7; color: #171a20; cursor: pointer;">S-${sid}</button>
    `).join('');

    this.container.innerHTML = `
      <div class="drawer-header">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="padding: 2px 7px; border-radius: 4px; background: #171a20; color: #ffffff; font-family: var(--font-mono); font-weight: 700; font-size: 11.5px;">${spec.tag}</span>
            <span class="drawer-title" style="font-size: 14px;">${spec.name}</span>
          </div>
          <div style="font-size: 11px; color: var(--text-secondary); margin-top: 4px; font-family: var(--font-mono);">
            ${spec.area.toUpperCase()} &bull; 1:1 Vendor Mechanical Datasheet
          </div>
        </div>
        <button class="faceplate-close" id="inspector-close-btn">&times;</button>
      </div>
      <div class="drawer-content">
        <div class="control-card">
          <span class="control-card-title">Engineering Specification</span>
          <div style="display: grid; grid-template-columns: 1fr; gap: 8px; font-size: 12px;">
            <div style="display:flex; justify-content:space-between; gap:12px; border-bottom:1px solid #ececec; padding-bottom:6px;">
              <span style="color:#5c5e62;">Vendor Basis</span>
              <span style="font-family:var(--font-mono); font-weight:600; color:#171a20; text-align:right;">${spec.vendorModel || '—'}</span>
            </div>
            <div style="display:flex; justify-content:space-between; gap:12px; border-bottom:1px solid #ececec; padding-bottom:6px;">
              <span style="color:#5c5e62;">Design Standard</span>
              <span style="font-family:var(--font-mono); font-weight:600; color:#171a20; text-align:right;">${spec.standard || '—'}</span>
            </div>
            <div style="display:flex; justify-content:space-between; gap:12px; border-bottom:1px solid #ececec; padding-bottom:6px;">
              <span style="color:#5c5e62;">1:1 Dimensions</span>
              <span style="font-family:var(--font-mono); font-weight:600; color:#171a20; text-align:right;">${spec.dimensionsText || '—'}</span>
            </div>
            <div style="display:flex; justify-content:space-between; gap:12px;">
              <span style="color:#5c5e62;">Material (MOC)</span>
              <span style="font-family:var(--font-mono); font-weight:600; color:#171a20; text-align:right;">${spec.moc || '—'}</span>
            </div>
          </div>
        </div>
        ${spec.notes ? `
        <div class="control-card">
          <span class="control-card-title">Design Notes</span>
          <div style="font-size: 12px; line-height: 1.5; color: #393c41;">${spec.notes}</div>
        </div>` : ''}
        ${streamPills ? `
        <div class="control-card">
          <span class="control-card-title">Connected Streams</span>
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">${streamPills}</div>
        </div>` : ''}
      </div>
    `;

    this.container.querySelector('#inspector-close-btn')?.addEventListener('click', () => this.close());
    this.container.querySelectorAll('.insp-stream-pill').forEach((btn) => {
      btn.addEventListener('click', () => this.inspectStream(btn.getAttribute('data-sid')));
    });
    this.open();
  }
}
