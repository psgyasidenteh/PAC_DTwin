/**
 * ROTARY KILN PYRO-PROCESSING PHYSICS KERNEL
 * Reconciled to Aspen Plus V14.0 (ENRTL-RK) hierarchy RK-201 (RSTOIC + MISC screen).
 * Combines counter-current Sullivan-Friedman-Maier solids transport with exact
 * 3-reaction stoichiometry at 870.0°C, 1.013 bara (Q = -241.57 kW).
 *
 * Reactions (RK-201 RSTOIC):
 *   (1) 3 Fe2O3(s) + CO(g)   -> 2 Fe3O4(s) + CO2(g)   [X_Fe2O3 = 0.950]
 *   (2) 2 Al(OH)3(s)         -> Al2O3(s)   + 3 H2O(g) [X_Al(OH)3 = 0.980]
 *   (3) 2 CO(g)    + O2(g)   -> 2 CO2(g)              [X_O2 = 1.000]
 *
 * Screen / Elutriation Split (MISC):
 *   7.6964% fines (46.361 / 602.371 kg/h) entrained into flue gas S-203 / S-301.
 *   92.3036% coarse calcined ore (556.010 kg/h) discharged via S-205 -> CL-201.
 */

export class KilnPhysics {
  constructor() {
    this.L = 22.0;            // Kiln length (m)
    this.D = 1.6;             // Shell inner diameter (m)
    this.slope = 0.025;       // Slope (m/m, 2.5%)
    this.theta = 38.0;        // Dynamic angle of repose (deg)
    this.deltaH_dehydration = 1050000; // J/kg Al(OH)3 (endothermic)
    this.Cp_gas = 1120;       // J/kg-K
    this.Cp_solids = 1080;    // J/kg-K

    // Exact Aspen Plus V14.0 nominal feed & fines split
    this.finesSplitFraction = 46.361 / 602.371; // 0.0769642

    // Molecular weights (kg/kmol)
    this.MW = {
      "Al(OH)3": 78.0036,
      "Al2O3": 101.9613,
      "Fe2O3": 159.6882,
      "Fe3O4": 231.5326,
      "SiO2": 60.0843,
      "TiO2": 79.8658,
      "K2O": 94.1960,
      "Na2O": 61.9789,
      "MgO": 40.3044,
      "CO": 28.0101,
      "CO2": 44.0095,
      "O2": 31.9988,
      "N2": 28.0134,
      "H2O": 18.0153
    };
  }

  _normalize(obj) {
    const total = Object.values(obj).reduce((a, b) => a + Math.max(0, b), 0);
    if (total <= 0) return {};
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v > 1e-5) out[k] = Number((v / total).toFixed(4));
    }
    return out;
  }

  /**
   * Calculates solids residence time, exact Aspen RSTOIC conversion & mass balance,
   * fines elutriation split, and axial temperature profile.
   */
  solve({
    feedOreKgH = 755.987,
    fuelGasKgH = 471.713,
    combustionAirKgH = 506.686,
    kilnRpm = 1.5,
    burningZoneTempTargetC = 870.0,
    oreComp = null
  }) {
    // 1. Sullivan-Friedman-Maier Residence Time (minutes)
    const tauMin = (1.77 * this.L * Math.pow(this.theta, 0.5)) / (this.slope * 100 * this.D * kilnRpm);

    // 2. Feed component mass flows (exact Aspen S-101 defaults)
    const oreFrac = oreComp || {
      "Al(OH)3": 0.5970,
      "SiO2": 0.3512,
      "TiO2": 0.0286,
      "Fe2O3": 0.0159,
      "K2O": 0.0053,
      "Na2O": 0.0016,
      "MgO": 0.0004
    };
    const mAlOH3_in = feedOreKgH * (oreFrac["Al(OH)3"] ?? 0.5970);
    const mFe2O3_in = feedOreKgH * (oreFrac["Fe2O3"] ?? 0.0159);
    const mSiO2_in  = feedOreKgH * (oreFrac["SiO2"] ?? 0.3512);
    const mTiO2_in  = feedOreKgH * (oreFrac["TiO2"] ?? 0.0286);
    const mK2O_in   = feedOreKgH * (oreFrac["K2O"] ?? 0.0053);
    const mNa2O_in  = feedOreKgH * (oreFrac["Na2O"] ?? 0.0016);
    const mMgO_in   = feedOreKgH * (oreFrac["MgO"] ?? 0.0004);
    const mOtherOre = Math.max(0, feedOreKgH - (mAlOH3_in + mFe2O3_in + mSiO2_in + mTiO2_in + mK2O_in + mNa2O_in + mMgO_in));

    // Syngas S-201 (63.057% CO, 36.943% CO2) & Combustion Air S-202 (73.629% N2, 26.371% O2)
    const mCO_in  = fuelGasKgH * (297.447 / 471.713);
    const mCO2_in = fuelGasKgH - mCO_in;
    const mN2_in  = combustionAirKgH * (373.066 / 506.686);
    const mO2_in  = combustionAirKgH - mN2_in;

    // 3. Temperature & thermal scaling anchored to Aspen RK-201 (870.0°C, Q = -241.57 kW)
    const airFuelRatio = combustionAirKgH / Math.max(1e-3, fuelGasKgH);
    const nominalRatio = 506.686 / 471.713; // 1.074
    const fuelToOreRatio = fuelGasKgH / Math.max(1e-3, feedOreKgH);
    const nominalFuelToOre = 471.713 / 755.987; // 0.624

    const tempShift = (fuelToOreRatio - nominalFuelToOre) * 380.0 - (airFuelRatio - nominalRatio) * 35.0;
    const solidsDischargeTempC = Math.min(Math.max(burningZoneTempTargetC + tempShift, 450.0), 1050.0);
    const exhaustGasTempC = solidsDischargeTempC; // RK-201 isothermal RSTOIC outlet

    // Heat release & duty (negative = exothermic heat removed)
    const heatInputBurnerKw = (mCO_in * 10.10 * 1000) / 3600; // LHV CO ~ 10.1 MJ/kg
    const dehydrationDemandKw = (mAlOH3_in * this.deltaH_dehydration) / (3600 * 1000);
    const heatDutyKw = -241.57 * (feedOreKgH / 755.987);

    // 4. Exact RSTOIC reaction conversions
    const gibbsiteConversion = solidsDischargeTempC >= 750.0
      ? 0.980
      : Math.min(0.980, Math.max(0.20, 0.980 * (solidsDischargeTempC / 750.0)));
    const haematiteConversion = solidsDischargeTempC >= 800.0
      ? 0.950
      : Math.min(0.950, Math.max(0.15, 0.950 * (solidsDischargeTempC / 800.0)));

    // Convert to kmol/h for exact stoichiometry
    const nFe2O3_in = mFe2O3_in / this.MW["Fe2O3"];
    const nAlOH3_in = mAlOH3_in / this.MW["Al(OH)3"];
    const nCO_in    = mCO_in / this.MW["CO"];
    const nCO2_in   = mCO2_in / this.MW["CO2"];
    const nO2_in    = mO2_in / this.MW["O2"];

    // Reaction 1: 3 Fe2O3 + CO -> 2 Fe3O4 + CO2
    const ext1 = Math.min((haematiteConversion * nFe2O3_in) / 3.0, nCO_in);
    // Reaction 2: 2 Al(OH)3 -> Al2O3 + 3 H2O
    const ext2 = (gibbsiteConversion * nAlOH3_in) / 2.0;
    // Reaction 3: 2 CO + O2 -> 2 CO2
    const nCO_rem = Math.max(0, nCO_in - ext1);
    const ext3 = Math.min(nO2_in, nCO_rem / 2.0);

    // Exact post-reaction solids (stream 3A, 602.371 kg/h at nominal)
    const solids3A = {
      "AL2O3": ext2 * this.MW["Al2O3"],
      "SIO2": mSiO2_in + mOtherOre,
      "TIO2": mTiO2_in,
      "FE3O4": 2.0 * ext1 * this.MW["Fe3O4"],
      "AL(OH)3": Math.max(0, nAlOH3_in - 2.0 * ext2) * this.MW["Al(OH)3"],
      "K2O": mK2O_in,
      "NA2O": mNa2O_in,
      "FE2O3": Math.max(0, nFe2O3_in - 3.0 * ext1) * this.MW["Fe2O3"],
      "MGO": mMgO_in
    };
    const totalSolids3A = Object.values(solids3A).reduce((a, b) => a + b, 0);

    // Exact post-reaction gas (FLUE-HOT, 1132.015 kg/h at nominal)
    const gasHot = {
      "CO2": (nCO2_in + ext1 + 2.0 * ext3) * this.MW["CO2"],
      "N2": mN2_in,
      "H2O": 3.0 * ext2 * this.MW["H2O"],
      "CO": Math.max(0, nCO_in - ext1 - 2.0 * ext3) * this.MW["CO"],
      "O2": Math.max(0, nO2_in - ext3) * this.MW["O2"]
    };
    const flueGasOnlyKgH = Object.values(gasHot).reduce((a, b) => a + b, 0);
    const waterLossKgH = gasHot["H2O"];

    // 5. MISC screen split (7.6964% fines entrained into off-gas)
    const f = this.finesSplitFraction;
    const coarseSolids = {};
    const finesSolids = {};
    for (const [k, v] of Object.entries(solids3A)) {
      finesSolids[k] = v * f;
      coarseSolids[k] = v * (1.0 - f);
    }

    const entrainedDustKgH = totalSolids3A * f;
    const calcinedDischargeKgH = totalSolids3A - entrainedDustKgH;
    const exhaustCombined = { ...gasHot };
    for (const [k, v] of Object.entries(finesSolids)) {
      exhaustCombined[k] = (exhaustCombined[k] || 0) + v;
    }
    const exhaustGasKgH = flueGasOnlyKgH + entrainedDustKgH;

    // 6. Axial Temperature Discretization (20 slices along 22m kiln)
    const axialProfile = [];
    const gasPeakC = solidsDischargeTempC + 60.0;
    for (let i = 0; i <= 20; i++) {
      const z = (i / 20) * this.L;
      const frac = i / 20;
      const tBed = 32.2 + (solidsDischargeTempC - 32.2) * Math.pow(frac, 1.35);
      const tGas = 700.0 + (gasPeakC - 700.0) * Math.pow(frac, 0.85);
      const tShell = 50.0 + tBed * 0.17;
      axialProfile.push({
        zMeters: Number(z.toFixed(1)),
        tempBedC: Number(tBed.toFixed(1)),
        tempGasC: Number(tGas.toFixed(1)),
        tempShellC: Number(tShell.toFixed(1))
      });
    }

    return {
      tauMinutes: Number(tauMin.toFixed(1)),
      heatInputBurnerKw: Number(heatInputBurnerKw.toFixed(1)),
      dehydrationDemandKw: Number(dehydrationDemandKw.toFixed(1)),
      heatDutyKw: Number(heatDutyKw.toFixed(2)),
      solidsDischargeTempC: Number(solidsDischargeTempC.toFixed(1)),
      exhaustGasTempC: Number(exhaustGasTempC.toFixed(1)),
      gibbsiteConversion: Number(gibbsiteConversion.toFixed(3)),
      haematiteConversion: Number(haematiteConversion.toFixed(3)),
      calcinedDischargeKgH: Number(calcinedDischargeKgH.toFixed(3)),
      entrainedDustKgH: Number(entrainedDustKgH.toFixed(3)),
      flueGasOnlyKgH: Number(flueGasOnlyKgH.toFixed(3)),
      waterLossKgH: Number(waterLossKgH.toFixed(3)),
      exhaustGasKgH: Number(exhaustGasKgH.toFixed(3)),
      totalSolids3AKgH: Number(totalSolids3A.toFixed(3)),
      calcinedComp: this._normalize(coarseSolids),
      exhaustComp: this._normalize(exhaustCombined),
      dustComp: this._normalize(finesSolids),
      axialProfile
    };
  }

  /**
   * DESIGN SPEC INVERSION:
   * Solves for the required syngas flow (kg/h) to maintain a target burning zone temperature.
   */
  solveRequiredFuelForTargetTemp({ targetTempC = 870.0, feedOreKgH = 755.987, combustionAirRatio = 1.074 }) {
    let fuelGuess = 471.7;
    for (let i = 0; i < 20; i++) {
      const res = this.solve({
        feedOreKgH,
        fuelGasKgH: fuelGuess,
        combustionAirKgH: fuelGuess * combustionAirRatio
      });
      const error = res.solidsDischargeTempC - targetTempC;
      if (Math.abs(error) < 0.5) break;
      fuelGuess = Math.max(100.0, fuelGuess * (1 - error / 900.0));
    }
    return Number(fuelGuess.toFixed(1));
  }
}
