<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ImmunoTwin | Point-of-Care CRP Digital Twin</title>
  <link rel="stylesheet" href="style.css">
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body data-persona="tester">
  <!-- 1. TOP BAR & PERSONA SWITCHER -->
  <header class="topbar">
    <div class="brand">
      <div class="logo-dot"></div>
      <div>
        <h1>ImmunoTwin</h1>
        <span>Microfluidic POC CRP Biosensor Digital Twin &bull; RESEARCH PROTOTYPE - NOT FOR CLINICAL USE</span>
      </div>
    </div>

    <nav class="persona-nav" aria-label="User Persona Switcher">
      <button class="persona-btn" data-persona="patient" onclick="setPersona('patient')">Patient / Home</button>
      <button class="persona-btn" data-persona="doctor" onclick="setPersona('doctor')">Clinician / Lab</button>
      <button class="persona-btn active" data-persona="tester" onclick="setPersona('tester')">Test Team (Simulator)</button>
    </nav>

    <div class="device-status">
      <span id="connection-badge" class="badge online">ESP32 Simulation: Ready</span>
      <span id="battery-indicator" class="meta-pill">Battery: 92%</span>
      <span id="clock">--:--:--</span>
    </div>
  </header>

  <main class="container">
    <!-- TOP SUMMARY STRIP -->
    <section class="summary-strip">
      <div class="summary-item">
        <span>Latest CRP Reading</span>
        <strong id="summary-last-crp">1.8 mg/L</strong>
      </div>
      <div class="summary-item">
        <span>Risk Tier</span>
        <strong id="summary-risk-badge" style="color:#d97706;">INTERMEDIATE</strong>
      </div>
      <div class="summary-item">
        <span>Device State</span>
        <strong id="summary-device-state">Cassette Seated - Ready</strong>
      </div>
      <div class="summary-item">
        <span>Total Logged Tests</span>
        <strong id="summary-total-tests">5 Records</strong>
      </div>
    </section>

    <!-- 2. CENTER WORKSPACE: MEASUREMENT CARD & WOKWI HARDWARE SIMULATION -->
    <section class="center-workspace">
      <!-- UI-01 MEASUREMENT TRIGGER & UI-02 RESULT CARD -->
      <div class="card result-card" id="result-card">
        <div class="card-header">
          <h3>CRP Measurement &amp; Result Screen</h3>
          <span class="unit">Tiers: &lt;1.0 | 1.0–3.0 | &gt;3.0 | &gt;10.0 | &gt;100.0 mg/L</span>
        </div>

        <!-- UI-01: Start Measurement & Progress Bar -->
        <div class="measure-box">
          <button id="btn-start-measure" class="btn-primary-large" onclick="startMeasurement()">
            Start Measurement
          </button>
          <div id="progress-wrapper" class="progress-wrapper hidden">
            <div class="progress-meta">
              <span id="progress-text">Preparing assay cycle...</span>
              <span id="progress-timer">1.5 s</span>
            </div>
            <div class="progress-track">
              <div id="progress-bar" class="progress-fill"></div>
            </div>
          </div>
        </div>

        <!-- UI-02: Quantitative Value & Dual-Coded Status -->
        <div class="value-display">
          <span id="crp-value">--.-</span>
          <span class="mg-unit">mg/L</span>
        </div>

        <div id="status-banner" class="status-banner neutral">
          STATUS: AWAITING MEASUREMENT
        </div>

        <p id="clinical-note" class="clinical-note">
          Insert test cassette (Lot CRP-OPT-09, 15–20 &mu;L sample port) into the slot and press Start Measurement.
        </p>

        <!-- Clinician & Test Team Telemetry / Kit & Housing Specifications -->
        <ul class="metric-list only-doctor-tester">
          <li>
            <span>Session / Subject ID:</span>
            <input type="text" id="patient-id" value="HST-2026-042" class="inline-input">
          </li>
          <li>
            <span>Test Cassette Kit (Lot CRP-OPT-09):</span>
            <strong>35&times;12&times;1.5–2 mm &bull; Port 3–5 mm (15–20 &mu;L) &bull; Notch 1–2 mm</strong>
          </li>
          <li>
            <span>Microfluidic &amp; Optical Window:</span>
            <strong>Membrane 0.3–0.4 mm &bull; Ch 0.5–1.5&times;0.5–1 mm &bull; Win 3–5&times;6–8 mm</strong>
          </li>
          <li>
            <span>3D Housing (Fusion 360):</span>
            <strong>165&times;105&times;56 mm &bull; 2.5 mm wall &bull; 20&deg; OLED tilt</strong>
          </li>
          <li>
            <span>Raw Optical Reading (LDR):</span>
            <strong id="raw-lux">-</strong>
          </li>
          <li>
            <span>Assay / UI Response Timing:</span>
            <strong>1.5 s assay / &le;2.0 s UI update</strong>
          </li>
        </ul>
      </div>

      <!-- WOKWI ESP32 HARDWARE SIMULATION (Hidden in Patient Mode) -->
      <div class="card wokwi-card only-tester">
        <div class="card-header">
          <h3>Live ESP32 &amp; OLED Hardware Simulation (Wokwi)</h3>
          <a href="https://wokwi.com/projects/478970934070449153" target="_blank" rel="noopener noreferrer" class="unit">Open Fullscreen &#8599;</a>
        </div>
        <div class="wokwi-frame-wrapper">
          <iframe
            src="https://wokwi.com/projects/478970934070449153?embed=1"
            title="POC CRP Wokwi Simulation"
            loading="lazy">
          </iframe>
        </div>
      </div>
    </section>

    <!-- UI-04: SIMULATOR CONTROL PANEL (Test Team Persona Only) -->
    <section class="card simulator-card only-tester">
      <div class="card-header">
        <h3>UI-04 | Software &amp; Test Team Simulator Control Panel</h3>
        <span class="unit">ESP32 ADC [0..4095] &rarr; [150.0..0.0] mg/L</span>
      </div>

      <div class="sim-grid">
        <div class="sim-control">
          <label for="sim-crp-slider">Target CRP Concentration (0.0 – 150.0 mg/L):</label>
          <div class="slider-row">
            <input type="range" id="sim-crp-slider" min="0" max="150" step="0.1" value="2.4" oninput="syncFromCRP(this.value)">
            <input type="number" id="sim-crp-input" min="0" max="150" step="0.1" value="2.4" oninput="syncFromCRP(this.value)">
          </div>
        </div>

        <div class="sim-control">
          <label for="sim-ldr-slider">Raw LDR Optical Sensor ADC (0: High Turbidity – 4095: Clear):</label>
          <div class="slider-row">
            <input type="range" id="sim-ldr-slider" min="0" max="4095" step="1" value="4030" oninput="syncFromLDR(this.value)">
            <input type="number" id="sim-ldr-input" min="0" max="4095" step="1" value="4030" oninput="syncFromLDR(this.value)">
          </div>
        </div>
      </div>

      <div class="fault-controls">
        <span>Tier Presets &amp; Fault Scenarios:</span>
        <button class="btn btn-normal" onclick="updateCRPData(0.6, 4079)">Low (&lt;1.0: 0.6)</button>
        <button class="btn btn-normal" onclick="updateCRPData(2.1, 4038)">Intermediate (1.0–3.0: 2.1)</button>
        <button class="btn btn-warning" onclick="updateCRPData(5.4, 3947)">Elevated (&gt;3.0: 5.4)</button>
        <button class="btn btn-danger" onclick="updateCRPData(24.0, 3440)">Acute (&gt;10.0: 24.0)</button>
        <button class="btn btn-danger" onclick="updateCRPData(118.5, 861)">Urgent (&gt;100.0: 118.5)</button>
        <button class="btn btn-warning" onclick="simulateFault('LOW_BATTERY')">Simulate Low Battery</button>
        <button class="btn btn-danger" onclick="simulateFault('SENSOR_ERROR')">Simulate Sensor Error</button>
        <button class="btn btn-neutral" onclick="simulateFault('RESET')">Reset Device</button>
      </div>

      <div id="serial-console" class="serial-console" aria-live="polite"></div>
    </section>

    <!-- 3. BOTTOM ANALYTICS: UI-03 TREND CHART & LOG TABLE -->
    <section class="bottom-analytics only-doctor-tester">
      <div class="card chart-card">
        <div class="card-header">
          <h3>UI-03 | Longitudinal CRP Trend Chart</h3>
          <button class="btn btn-neutral" onclick="resetHistory()">Reset History</button>
        </div>
        <div class="chart-container">
          <canvas id="crpChart"></canvas>
        </div>
      </div>

      <div class="card history-card">
        <h3>Recent Measurement Logs</h3>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Session ID</th>
              <th>CRP (mg/L)</th>
              <th>Raw LDR</th>
              <th>Risk Tier</th>
            </tr>
          </thead>
          <tbody id="history-body"></tbody>
        </table>
      </div>
    </section>
  </main>

  <script src="app.js"></script>
</body>
</html>
