/**
 * 30,000 TPA PAC CHEMICAL PLANT DIGITAL TWIN - MAIN RUNTIME
 * Integrates SCADA flowsheets, physics models, dual-twin registry,
 * ISA-5.1 faceplates, and real-time technoeconomics.
 */

import { SimulationEngine } from './engine/simulationEngine.js?v=2.4.1';
import { HazopSimulator } from './engine/hazopSimulator.js?v=2.4.1';
import { SoftSensorModule } from './engine/softSensors.js?v=2.4.1';
import { EconomicsEngine } from './engine/economicsEngine.js?v=2.4.1';
import { GhanaEsgEngine } from './engine/ghanaEsgEngine.js?v=2.4.1';

import { PfdRenderer } from './ui/pfdRenderer.js?v=3.2.0';
import { PidRenderer } from './ui/pidRenderer.js?v=3.2.0';
import { FaceplateModal } from './ui/faceplateModal.js?v=3.2.0';
import { FeedControlsModal } from './ui/feedControlsModal.js?v=3.2.0';
import { InspectorDrawer } from './ui/inspectorDrawer.js?v=3.2.0';
import { AnalyticsView } from './ui/analyticsView.js?v=3.2.0';
import { TooltipManager } from './ui/tooltipManager.js?v=3.2.0';

class DigitalTwinApp {
  constructor() {
    // 0. Global Industrial Tooltip & Popover Engine
    this.tooltipManager = new TooltipManager();

    // 1. Initialize Simulation & Physics Engines
    this.engine = new SimulationEngine();
    this.hazopSim = new HazopSimulator(this.engine);
    this.softSensors = new SoftSensorModule(this.engine);
    this.econEngine = new EconomicsEngine();
    this.esgEngine = new GhanaEsgEngine();

    // 2. Initialize Modals & Drawers
    this.faceplateModal = new FaceplateModal(this.engine);
    this.feedControlsModal = new FeedControlsModal(this.engine);
    this.inspectorDrawer = new InspectorDrawer(this.engine);

    // 3. Initialize View Renderers
    this.pfdRenderer = new PfdRenderer(
      "pfd-viewport-container",
      this.engine,
      (streamId) => this.inspectorDrawer.inspectStream(streamId),
      (tag) => this.inspectorDrawer.inspectEquipment(tag)
    );

    this.pidRenderer = new PidRenderer(
      "pid-viewport-container",
      this.engine,
      (tag) => this.faceplateModal.open(tag),
      (tag) => this.inspectorDrawer.inspectEquipment(tag),
      (streamId) => this.inspectorDrawer.inspectStream(streamId)
    );

    this.analyticsView = new AnalyticsView(
      "analytics-viewport-container",
      this.engine,
      this.hazopSim,
      this.softSensors,
      this.econEngine,
      this.esgEngine
    );

    this.currentView = "pfd"; // 'pfd' | 'pid' | 'analytics'

    this.initUi();
    this.startEngine();
  }

  initUi() {
    // Mobile Drawer Controls
    const mobileMenuBtn = document.getElementById("btn-mobile-menu");
    const sidebarCloseBtn = document.getElementById("btn-sidebar-close");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");
    const sidebar = document.getElementById("scada-sidebar");

    const openMobileSidebar = () => {
      if (sidebar) sidebar.classList.add("mobile-open");
      if (sidebarBackdrop) sidebarBackdrop.classList.add("active");
    };

    const closeMobileSidebar = () => {
      if (sidebar) sidebar.classList.remove("mobile-open");
      if (sidebarBackdrop) sidebarBackdrop.classList.remove("active");
    };

    if (mobileMenuBtn) mobileMenuBtn.addEventListener("click", openMobileSidebar);
    if (sidebarCloseBtn) sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
    if (sidebarBackdrop) sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    // 1. View Navigation (Sidebar links)
    document.querySelectorAll(".nav-link").forEach(link => {
      link.addEventListener("click", (e) => {
        const view = link.getAttribute("data-view");
        if (!view && link.getAttribute("href")) {
          // Allow standard navigation to dedicated pages (e.g. plant3d.html)
          return;
        }
        e.preventDefault();
        const area = link.getAttribute("data-area");
        const subtab = link.getAttribute("data-subtab");

        document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
        link.classList.add("active");

        closeMobileSidebar();
        this.switchView(view, { area, subtab });
      });
    });

    // 2. Mobile Bottom Navigation Bar (1-Tap Switching)
    document.querySelectorAll(".mobile-nav-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const target = btn.getAttribute("data-mobile-target");
        closeMobileSidebar();

        if (target === "pfd") {
          this.switchView("pfd");
          document.querySelectorAll(".nav-link").forEach(l => {
            l.classList.toggle("active", l.getAttribute("data-view") === "pfd");
          });
        } else if (target === "soft-sensors" || target === "hazop" || target === "economics") {
          this.switchView("analytics", { subtab: target });
          document.querySelectorAll(".nav-link").forEach(l => {
            l.classList.toggle("active", l.getAttribute("data-subtab") === target);
          });
        }
      });
    });

    // 3. Feed Controls Modal Trigger
    const btnFeed = document.getElementById("btn-open-feed-controls");
    if (btnFeed) {
      btnFeed.addEventListener("click", () => this.feedControlsModal.toggle());
    }

    // 4. Clock update
    setInterval(() => {
      const clockEl = document.getElementById("scada-clock");
      if (clockEl) {
        clockEl.textContent = new Date().toUTCString().split(" ").slice(4, 5)[0] + " UTC";
      }
    }, 1000);

    // 5. Alarm Acknowledge
    const btnAck = document.getElementById("btn-ack-alarms");
    if (btnAck) {
      btnAck.addEventListener("click", () => {
        const badge = document.getElementById("alarm-banner-badge");
        if (badge) badge.classList.remove("alarm-priority-trip");
      });
    }

    // 6. Keyboard Shortcuts (F2: Ack, Esc: Close modals)
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.faceplateModal.close();
        this.feedControlsModal.close();
        this.inspectorDrawer.close();
        closeMobileSidebar();
      }
      if (e.key === "F2") {
        if (btnAck) btnAck.click();
      }
    });

    // 7. Hash-based URL Routing & Deep Linking (e.g. #area-100, #pfd, #hazop)
    window.addEventListener("hashchange", () => this.handleHashRoute());
    this.handleHashRoute();

    // 8. Synchronize Sidebar & URL Hash when P&ID Off-Page Connectors navigate areas
    window.addEventListener("pid-area-changed", (e) => {
      const targetArea = e.detail && e.detail.area;
      if (!targetArea) return;
      document.querySelectorAll(".nav-list .nav-link").forEach(l => {
        const isTarget = l.getAttribute("data-view") === "pid" && l.getAttribute("data-area") == targetArea;
        l.classList.toggle("active", isTarget);
      });
      if (window.location.hash !== `#area-${targetArea}`) {
        history.replaceState(null, "", `#area-${targetArea}`);
      }
    });
  }

  handleHashRoute() {
    const hash = (window.location.hash || "").replace(/^#/, '').toLowerCase();
    if (!hash) return;

    const areaMatch = hash.match(/^area-?(\d+)/i);
    if (areaMatch) {
      const area = parseInt(areaMatch[1], 10);
      this.switchView("pid", { area }, false);
      return;
    }

    if (hash === "pfd") {
      this.switchView("pfd", {}, false);
      return;
    }

    if (["soft-sensors", "hazop", "economics", "esg", "dual-twin"].includes(hash)) {
      const subtab = hash === "dual-twin" ? "soft-sensors" : hash;
      this.switchView("analytics", { subtab }, false);
      return;
    }
  }

  switchView(view, options = {}, updateHash = true) {
    this.currentView = view;
    const pfdContainer = document.getElementById("pfd-viewport-container");
    const pidContainer = document.getElementById("pid-viewport-container");
    const analyticsContainer = document.getElementById("analytics-viewport-container");

    pfdContainer.style.display = "none";
    pidContainer.style.display = "none";
    analyticsContainer.style.display = "none";

    if (view === "pfd") {
      pfdContainer.style.display = "block";
      if (updateHash && window.location.hash !== "#pfd") {
        history.replaceState(null, "", "#pfd");
      }
    } else if (view === "pid") {
      pidContainer.style.display = "block";
      const targetArea = options.area || this.pidRenderer.currentArea || 600;
      this.pidRenderer.setArea(targetArea);
      if (updateHash && window.location.hash !== `#area-${targetArea}`) {
        history.replaceState(null, "", `#area-${targetArea}`);
      }
    } else if (view === "analytics") {
      analyticsContainer.style.display = "block";
      const subtab = options.subtab || "soft-sensors";
      this.analyticsView.showTab(subtab);
      if (updateHash && window.location.hash !== `#${subtab}`) {
        history.replaceState(null, "", `#${subtab}`);
      }
    }

    // Synchronize Sidebar active classes
    document.querySelectorAll(".nav-list .nav-link").forEach(l => {
      const lView = l.getAttribute("data-view");
      const lArea = l.getAttribute("data-area");
      const lSub = l.getAttribute("data-subtab");
      if (view === "pfd") {
        l.classList.toggle("active", lView === "pfd");
      } else if (view === "pid") {
        l.classList.toggle("active", lView === "pid" && lArea == (options.area || this.pidRenderer.currentArea));
      } else if (view === "analytics") {
        l.classList.toggle("active", lView === "analytics" && lSub === (options.subtab || "soft-sensors"));
      }
    });

    // Synchronize Mobile Bottom Navigation Active Indicators
    document.querySelectorAll(".mobile-nav-btn").forEach(btn => {
      const target = btn.getAttribute("data-mobile-target");
      if (view === "pfd" && target === "pfd") {
        btn.classList.add("active");
      } else if (view === "analytics" && options.subtab && target === options.subtab) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }

  startEngine() {
    // Subscribe UI elements to high-speed simulation ticks (4 Hz)
    this.engine.subscribe((simData) => {
      this.updateTelemetry(simData);
    });

    this.engine.start();
  }

  updateTelemetry(simData) {
    const { streams, equipment, instruments, inputs } = simData;

    // Step EKF State Observer Suite (4 Hz recursive filter propagation)
    if (this.softSensors) {
      this.softSensors.step(0.25);
    }

    // Step HAZOP Safety Instrumented System (SIS) Cause-and-Effect Engine
    if (this.hazopSim) {
      this.hazopSim.step(0.25);
    }

    // 1. Update KPI Ribbon
    const bauxiteRateEl = document.getElementById("kpi-bauxite-rate");
    const pacRateEl = document.getElementById("kpi-pac-rate");
    const kilnTempEl = document.getElementById("kpi-kiln-temp");
    const aluminaConvEl = document.getElementById("kpi-alumina-conv");
    const kegginAl13El = document.getElementById("kpi-keggin-al13");
    const unitCostEl = document.getElementById("kpi-unit-cost");

    const s101 = streams.find(s => s.id === "101");
    const s710 = streams.find(s => s.id === "710");
    const rk201 = equipment["RK-201"];
    const r602 = equipment["R-602"];
    const r701 = equipment["R-701"];

    if (bauxiteRateEl && s101) bauxiteRateEl.textContent = s101.massFlowKgH.toFixed(1);
    if (pacRateEl && s710) pacRateEl.textContent = s710.massFlowKgH.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    if (kilnTempEl && rk201) kilnTempEl.textContent = rk201.pip.burningZoneTempC.toFixed(1);
    if (aluminaConvEl && r602) aluminaConvEl.textContent = (r602.pip.cumulativeAluminaConversion * 100).toFixed(1);
    if (kegginAl13El && r701) kegginAl13El.textContent = (r701.pip.kegginAlBFraction * 100).toFixed(1);

    // Compute live economics directly from reconciled Aspen streams
    const s201 = streams.find(s => s.id === "201");
    const s502 = streams.find(s => s.id === "502");
    const s601 = streams.find(s => s.id === "601");
    const s702 = streams.find(s => s.id === "702");
    const econ = this.econEngine.calculate({
      bauxiteFeedKgH: s101 ? s101.massFlowKgH : 755.987,
      hclFeedKgH: s601 ? s601.massFlowKgH : 1800.0,
      caAluminateKgH: s702 ? s702.massFlowKgH : 687.215,
      fuelGasKgH: s201 ? s201.massFlowKgH : 471.713,
      processWaterKgH: s502 ? s502.massFlowKgH : 833.333,
      pacProductKgH: s710 ? s710.massFlowKgH : 3580.285
    });

    if (unitCostEl) {
      unitCostEl.textContent = `$${econ.unitCostPerTonne}`;
      unitCostEl.style.color = econ.unitCostPerTonne <= econ.targetUnitCostBenchmark ? 'var(--color-emerald)' : 'var(--color-amber)';
    }

    // 2. Alarm Evaluation
    let tripCount = 0;
    let highCount = 0;
    let activeAlarmMessage = "";

    for (const inst of Object.values(instruments)) {
      if (inst.alarm === "TRIP") {
        tripCount++;
        activeAlarmMessage = `TRIP [${inst.tag}]: ${inst.name} (${inst.pv} ${inst.units}) EXCEEDED HIGH-HIGH LIMIT!`;
      } else if (inst.alarm === "HIGH") {
        highCount++;
        if (!activeAlarmMessage) {
          activeAlarmMessage = `HIGH ALERT [${inst.tag}]: ${inst.name} (${inst.pv} ${inst.units})`;
        }
      }
    }

    const bannerBadge = document.getElementById("alarm-banner-badge");
    const bannerText = document.getElementById("alarm-banner-text");
    const bannerCount = document.getElementById("alarm-banner-count");
    const statusPill = document.getElementById("plant-status-pill");
    const statusText = document.getElementById("plant-status-text");

    if (bannerCount) {
      bannerCount.textContent = `${tripCount + highCount} Active Alarms`;
    }

    if (tripCount > 0) {
      if (bannerBadge) {
        bannerBadge.className = "alarm-flash-badge alarm-priority-trip";
        bannerBadge.textContent = "SAFETY TRIP";
      }
      if (bannerText) bannerText.textContent = activeAlarmMessage;
      if (statusPill) {
        statusPill.style.background = "#fef2f2";
        statusPill.style.borderColor = "#fecaca";
        statusPill.style.color = "#c91d22";
      }
      if (statusText) statusText.textContent = "EMERGENCY INTERLOCK TRIPPED";
    } else if (highCount > 0) {
      if (bannerBadge) {
        bannerBadge.className = "alarm-flash-badge alarm-priority-warn";
        bannerBadge.textContent = "PROCESS WARNING";
      }
      if (bannerText) bannerText.textContent = activeAlarmMessage;
      if (statusPill) {
        statusPill.style.background = "#fffbeb";
        statusPill.style.borderColor = "#fde68a";
        statusPill.style.color = "#b45309";
      }
      if (statusText) statusText.textContent = "PROCESS UPSET DETECTED";
    } else {
      if (bannerBadge) {
        bannerBadge.className = "alarm-flash-badge";
        bannerBadge.style.background = "#f0f0f0";
        bannerBadge.style.border = "1px solid #e5e5e5";
        bannerBadge.style.color = "#127a48";
        bannerBadge.textContent = "SYS NORMAL";
      }
      if (bannerText) bannerText.textContent = "All process systems within normal operating envelopes. Interlocks armed.";
      if (statusPill) {
        statusPill.style.background = "#f7f7f7";
        statusPill.style.borderColor = "#e5e5e5";
        statusPill.style.color = "#171a20";
      }
      if (statusText) statusText.textContent = "ONLINE • NORMAL STEADY-STATE";
    }

    // 3. Update Active Views & Modals
    if (this.currentView === "pfd") {
      this.pfdRenderer.update();
    } else if (this.currentView === "pid") {
      this.pidRenderer.update();
    } else if (this.currentView === "analytics") {
      this.analyticsView.update();
    }

    this.faceplateModal.update();
    this.inspectorDrawer.update();
  }
}

// Instantiate on DOM load
window.addEventListener("DOMContentLoaded", () => {
  try {
    window.app = new DigitalTwinApp();
    console.log("SCADA Digital Twin Initialized Successfully.");
  } catch (err) {
    console.error("FATAL SCADA RUNTIME ERROR:", err);
    const container = document.getElementById("pfd-viewport-container");
    if (container) {
      container.innerHTML = `
        <div style="padding: 30px; color: #ef4444; background: #111827; border: 2px solid #ef4444; margin: 20px; border-radius: 8px; font-family: monospace;">
          <h2 style="margin: 0 0 12px 0;">⚠️ DIGITAL TWIN RUNTIME INITIALIZATION ERROR</h2>
          <div style="font-weight: bold; margin-bottom: 8px;">${err.name}: ${err.message}</div>
          <pre style="white-space: pre-wrap; font-size: 11px; background: #000; padding: 12px; border-radius: 4px; overflow-x: auto;">${err.stack || err}</pre>
        </div>`;
    }
  }
});
