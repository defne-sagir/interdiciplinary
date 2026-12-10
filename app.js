// =========================================================
// ImmunoTwin - Application Logic & Simulation Layer
// Requirements: UI-01, UI-02, UI-03, UI-04, REQ-02, REQ-03, REQ-06
// =========================================================

const CASSETTE_LOT = 'CRP-OPT-09';
const CASSETTE_SPECS = {
  dimensionsMm: '35x12x1.5-2',
  samplePortMm: '3-5',
  sampleVolumeUl: '15-20',
  plasmaMembraneMm: '4-5 width/dia, 0.3-0.4 (300-400 um) thick',
  reactionChannelMm: '0.5-1.5 wide x 0.5-1 deep',
  opticalWindowMm: '3-5x6-8 opening, 0.5-1 liquid depth',
  pokaYokeNotchMm: '1-2 side notch'
};
const ENCLOSURE_SPECS = {
  dimensionsMm: '165x105x56',
  wallThicknessMm: '2.5',
  oledTiltDeg: '20',
  label: 'RESEARCH PROTOTYPE - NOT FOR CLINICAL USE'
};

const MAX_CRP_MG_L = 150.0;
const ADC_MAX = 4095;

let currentPersona = 'tester';
let deviceStatus = 'READY'; // READY | MEASURING | LOW_BATTERY | SENSOR_ERROR
let batteryLevel = 92;
let crpChart = null;

const defaultMeasurements = [
  { time: '10 Nov 09:15', patientId: 'HST-2026-042', lot: CASSETTE_LOT, crp: 0.7, ldr: 4076, risk: 'LOW' },
  { time: '11 Nov 14:30', patientId: 'HST-2026-042', lot: CASSETTE_LOT, crp: 2.1, ldr: 4038, risk: 'INTERMEDIATE' },
  { time: '12 Nov 11:05', patientId: 'HST-2026-042', lot: CASSETTE_LOT, crp: 6.4, ldr: 3920, risk: 'ELEVATED' },
  { time: '13 Nov 16:45', patientId: 'HST-2026-042', lot: CASSETTE_LOT, crp: 28.5, ldr: 3317, risk: 'ACUTE' },
  { time: '14 Nov 10:20', patientId: 'HST-2026-042', lot: CASSETTE_LOT, crp: 1.8, ldr: 4046, risk: 'INTERMEDIATE' }
];

let measurements = JSON.parse(localStorage.getItem('immunotwin_logs_v3_en')) || [...defaultMeasurements];

document.addEventListener('DOMContentLoaded', () => {
  setPersona('tester');
  syncFromCRP(2.4);
  initChart();
  renderHistoryTable();
  updateTopSummary();
  logSerial(
    `Initialized ImmunoTwin (${ENCLOSURE_SPECS.label}; Lot ${CASSETTE_LOT}, cassette ${CASSETTE_SPECS.dimensionsMm} mm, port ${CASSETTE_SPECS.samplePortMm} mm / ${CASSETTE_SPECS.sampleVolumeUl} uL, housing ${ENCLOSURE_SPECS.dimensionsMm} mm).`
  );
});

setInterval(() => {
  const clockEl = document.getElementById('clock');
  if (clockEl) clockEl.textContent = new Date().toLocaleTimeString('en-GB');
}, 1000);

// ---------------------------------------------------------
// 1. USER PERSONA MANAGEMENT
// ---------------------------------------------------------
function setPersona(persona) {
  currentPersona = persona;
  document.body.setAttribute('data-persona', persona);

  document.querySelectorAll('.persona-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.persona === persona);
  });

  const roleLabels = {
    patient: 'Patient / Home Mode (Simplified View)',
    doctor: 'Clinician / Lab Mode (Clinical & Trend View)',
    tester: 'Test Team Mode (Full Simulator & Telemetry)'
  };
  logSerial(`Persona switched -> ${roleLabels[persona]}`);
}

// ---------------------------------------------------------
// 2. UI-01: MEASUREMENT WORKFLOW & PROGRESS BAR
// ---------------------------------------------------------
function startMeasurement() {
  if (deviceStatus === 'MEASURING') return;

  if (deviceStatus === 'SENSOR_ERROR') {
    simulateFault('SENSOR_ERROR');
    logSerial('[ERROR] Measurement blocked: Optical sensor (GPIO 34) not responding.');
    return;
  }

  deviceStatus = 'MEASURING';
  const btn = document.getElementById('btn-start-measure');
  const progressWrapper = document.getElementById('progress-wrapper');
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const progressTimer = document.getElementById('progress-timer');

  btn.disabled = true;
  btn.textContent = 'Analyzing...';
  progressWrapper.classList.remove('hidden');
  updateTopSummary('Analyzing (1.5 s)...');

  const totalDuration = 1500;
  const intervalStep = 50;
  let elapsed = 0;

  logSerial('Trigger received (GPIO 12 HIGH). Starting 1.5 s optical assay simulation...');

  const timer = setInterval(() => {
    elapsed += intervalStep;
    const percent = Math.min(100, Math.round((elapsed / totalDuration) * 100));
    const remainingSec = Math.max(0, (totalDuration - elapsed) / 1000).toFixed(1);

    progressBar.style.width = `${percent}%`;
    progressTimer.textContent = `${remainingSec} s`;

    if (percent < 40) {
      progressText.textContent = 'Checking cassette seating & LED reference...';
    } else if (percent < 85) {
      progressText.textContent = 'Measuring latex agglutination turbidity in optical window...';
    } else {
      progressText.textContent = 'Computing CRP concentration & risk tier...';
    }

    if (elapsed >= totalDuration) {
      clearInterval(timer);

      const currentLdr = parseInt(document.getElementById('sim-ldr-input').value, 10);
      const calculatedCrp = ldrToCrp(currentLdr);

      deviceStatus = batteryLevel <= 15 ? 'LOW_BATTERY' : 'READY';
      btn.disabled = false;
      btn.textContent = 'Start Measurement';

      setTimeout(() => {
        progressWrapper.classList.add('hidden');
        progressBar.style.width = '0%';
      }, 600);

      updateCRPData(calculatedCrp, currentLdr);
    }
  }, intervalStep);
}

// ---------------------------------------------------------
// 3. CLINICAL STRATIFICATION & UI-02 RESULT RENDERING
// Tiers: <1.0 (LOW), 1.0-3.0 (INTERMEDIATE), >3.0-10.0 (ELEVATED),
//        >10.0-100.0 (ACUTE), >100.0 (URGENT)
// ---------------------------------------------------------
function classifyCRP(crp) {
  if (crp > 100.0) {
    return {
      tier: 'URGENT',
      color: '#991b1b',
      cardClass: 'state-danger',
      bannerClass: 'status-banner danger',
      bannerText: 'ALERT: URGENT / HIGH RISK (> 100.0 mg/L) - IMMEDIATE EVALUATION',
      note: 'CRP > 100.0 mg/L indicates a high-risk/urgent acute inflammatory or severe bacterial process. Seek prompt medical evaluation. (Research prototype only.)'
    };
  }
  if (crp > 10.0) {
    return {
      tier: 'ACUTE',
      color: '#dc2626',
      cardClass: 'state-danger',
      bannerClass: 'status-banner danger',
      bannerText: 'ALERT: ACUTE PROCESS TIER (> 10.0 - 100.0 mg/L) - CLINICAL CHECK',
      note: 'CRP > 10.0 mg/L suggests an acute inflammatory or infectious state. Clinical workup is recommended prior to cardiovascular risk interpretation.'
    };
  }
  if (crp > 3.0) {
    return {
      tier: 'ELEVATED',
      color: '#d97706',
      cardClass: 'state-warning',
      bannerClass: 'status-banner warning',
      bannerText: 'NOTICE: ELEVATED RISK (> 3.0 - 10.0 mg/L) - CLINICAL REVIEW ADVISED',
      note: 'CRP > 3.0 mg/L indicates elevated risk/inflammation; clinical review and risk-factor evaluation are recommended.'
    };
  }
  if (crp >= 1.0) {
    return {
      tier: 'INTERMEDIATE',
      color: '#0284c7',
      cardClass: 'state-warning',
      bannerClass: 'status-banner warning',
      bannerText: 'STATUS: INTERMEDIATE TIER (1.0 - 3.0 mg/L) - FOLLOW-UP MONITORING',
      note: 'CRP is within the 1.0–3.0 mg/L intermediate range. Review lifestyle/risk context and repeat if clinically indicated.'
    };
  }
  return {
    tier: 'LOW',
    color: '#16a34a',
    cardClass: 'state-normal',
    bannerClass: 'status-banner normal',
    bannerText: 'STATUS: LOW / BASELINE (< 1.0 mg/L)',
    note: 'CRP is below 1.0 mg/L within the low baseline reference tier.'
  };
}

function updateCRPData(crpValue, rawLux = '-') {
  const numericCRP = Math.max(0, Math.min(MAX_CRP_MG_L, parseFloat(crpValue) || 0));
  const formattedCRP = numericCRP.toFixed(1);
  const info = classifyCRP(numericCRP);

  const valueEl = document.getElementById('crp-value');
  const bannerEl = document.getElementById('status-banner');
  const noteEl = document.getElementById('clinical-note');
  const luxEl = document.getElementById('raw-lux');
  const resultCard = document.getElementById('result-card');

  valueEl.textContent = formattedCRP;
  valueEl.style.color = info.color;
  luxEl.textContent = rawLux;

  resultCard.classList.remove('state-normal', 'state-warning', 'state-danger');
  resultCard.classList.add(info.cardClass);

  bannerEl.className = info.bannerClass;
  bannerEl.textContent = info.bannerText;
  noteEl.textContent = info.note;

  if (batteryLevel <= 15) {
    noteEl.textContent += ' (Battery warning: level is <= 15%, connect power supply.)';
  }

  const patientId = (document.getElementById('patient-id')?.value || 'HST-2026-042').trim();
  const nowStr = new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const payload = {
    timestamp: nowStr,
    sessionId: patientId,
    cassetteLot: CASSETTE_LOT,
    cassetteMm: CASSETTE_SPECS.dimensionsMm,
    sampleVolumeUl: CASSETTE_SPECS.sampleVolumeUl,
    housingMm: ENCLOSURE_SPECS.dimensionsMm,
    ldrRawValue: rawLux,
    crpValue: parseFloat(formattedCRP),
    risk: info.tier
  };

  logSerial(
    `JSON {"sessionId":"${payload.sessionId}","lot":"${payload.cassetteLot}","ldr":${payload.ldrRawValue},"crp":${payload.crpValue.toFixed(1)},"tier":"${payload.risk}"}`
  );

  measurements.push({
    time: nowStr,
    patientId,
    lot: CASSETTE_LOT,
    crp: parseFloat(formattedCRP),
    ldr: rawLux,
    risk: info.tier
  });

  localStorage.setItem('immunotwin_logs_v3_en', JSON.stringify(measurements));
  renderHistoryTable();
  updateChart();
  updateTopSummary(batteryLevel <= 15 ? 'Low Battery Warning' : 'Cassette Seated - Ready');
}

// ---------------------------------------------------------
// 4. UI-04: SIMULATOR CONTROL PANEL & FAULT INJECTION
// ---------------------------------------------------------
function ldrToCrp(ldr) {
  const clampedLdr = Math.max(0, Math.min(ADC_MAX, parseInt(ldr, 10) || 0));
  const crp = ((ADC_MAX - clampedLdr) / ADC_MAX) * MAX_CRP_MG_L;
  return Math.max(0, Math.min(MAX_CRP_MG_L, crp));
}

function crpToLdr(crp) {
  const clampedCrp = Math.max(0, Math.min(MAX_CRP_MG_L, parseFloat(crp) || 0));
  const ldr = Math.round(ADC_MAX - (clampedCrp / MAX_CRP_MG_L) * ADC_MAX);
  return Math.max(0, Math.min(ADC_MAX, ldr));
}

function syncFromCRP(crpVal) {
  const clamped = Math.max(0, Math.min(MAX_CRP_MG_L, parseFloat(crpVal) || 0));
  const ldr = crpToLdr(clamped);

  document.getElementById('sim-crp-slider').value = clamped;
  document.getElementById('sim-crp-input').value = clamped.toFixed(1);
  document.getElementById('sim-ldr-slider').value = ldr;
  document.getElementById('sim-ldr-input').value = ldr;
}

function syncFromLDR(ldrVal) {
  const clamped = Math.max(0, Math.min(ADC_MAX, parseInt(ldrVal, 10) || 0));
  const crp = ldrToCrp(clamped);

  document.getElementById('sim-ldr-slider').value = clamped;
  document.getElementById('sim-ldr-input').value = clamped;
  document.getElementById('sim-crp-slider').value = crp.toFixed(1);
  document.getElementById('sim-crp-input').value = crp.toFixed(1);
}

function simulateFault(type) {
  const badge = document.getElementById('connection-badge');
  const batEl = document.getElementById('battery-indicator');
  const resultCard = document.getElementById('result-card');
  const bannerEl = document.getElementById('status-banner');
  const noteEl = document.getElementById('clinical-note');
  const valueEl = document.getElementById('crp-value');

  resultCard.classList.remove('state-normal', 'state-warning', 'state-danger');

  if (type === 'LOW_BATTERY') {
    deviceStatus = 'LOW_BATTERY';
    batteryLevel = 12;
    badge.className = 'badge warning';
    badge.textContent = 'ESP32 Warning: Low Battery (12%)';
    batEl.textContent = 'Battery: 12% (Critical)';
    resultCard.classList.add('state-warning');
    bannerEl.className = 'status-banner warning';
    bannerEl.textContent = 'WARNING: LOW BATTERY (12%) - CONNECT POWER SUPPLY';
    noteEl.textContent = 'Battery level is below 15%. Recharge device to ensure uninterrupted operation.';
    updateTopSummary('Low Battery Warning');
    logSerial('[WARN] Battery level at 12% (<=15% threshold).');
  } else if (type === 'SENSOR_ERROR') {
    deviceStatus = 'SENSOR_ERROR';
    badge.className = 'badge danger';
    badge.textContent = 'FAULT: Optical Sensor (GPIO 34) Unreachable';
    valueEl.textContent = 'ERR';
    valueEl.style.color = '#dc2626';
    resultCard.classList.add('state-danger');
    bannerEl.className = 'status-banner danger';
    bannerEl.textContent = 'DEVICE FAULT: OPTICAL SENSOR READ FAILURE (ERR-04)';
    noteEl.textContent = 'Verify cassette seating in the light-tight chamber and optical sensor wiring, then reset.';
    updateTopSummary('Sensor Fault (ERR-04)');
    logSerial('[CRIT] LDR optical signal lost on GPIO 34. Check chamber and wiring.');
  } else {
    deviceStatus = 'READY';
    batteryLevel = 92;
    badge.className = 'badge online';
    badge.textContent = 'ESP32 Simulation: Ready';
    batEl.textContent = 'Battery: 92%';
    valueEl.textContent = '--.-';
    valueEl.style.color = '#0284c7';
    bannerEl.className = 'status-banner neutral';
    bannerEl.textContent = 'STATUS: AWAITING MEASUREMENT';
    noteEl.textContent = 'Device reset to ready state. Press Start Measurement to run a test.';
    updateTopSummary('Cassette Seated - Ready');
    logSerial('[INFO] Device reset completed. Returned to READY state.');
  }
}

// ---------------------------------------------------------
// 5. UI-03: TREND CHART (CHART.JS) & LOG TABLE
// ---------------------------------------------------------
function getRiskColor(crp) {
  if (crp > 10.0) return '#dc2626';
  if (crp > 1.0) return '#d97706';
  return '#16a34a';
}

function initChart() {
  const canvas = document.getElementById('crpChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  crpChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: measurements.map(m => m.time),
      datasets: [
        {
          label: 'CRP Concentration (mg/L)',
          data: measurements.map(m => m.crp),
          borderColor: '#0284c7',
          backgroundColor: 'rgba(2, 132, 199, 0.12)',
          borderWidth: 3,
          pointRadius: 5,
          pointBackgroundColor: measurements.map(m => getRiskColor(m.crp)),
          tension: 0.3,
          fill: true
        },
        {
          label: 'Elevated Threshold (3.0 mg/L)',
          data: measurements.map(() => 3.0),
          borderColor: '#d97706',
          borderDash: [5, 5],
          borderWidth: 1.8,
          pointRadius: 0,
          fill: false
        },
        {
          label: 'Acute Threshold (10.0 mg/L)',
          data: measurements.map(() => 10.0),
          borderColor: '#dc2626',
          borderDash: [6, 6],
          borderWidth: 2,
          pointRadius: 0,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: 'CRP (mg/L)' }
        }
      }
    }
  });
}

function updateChart() {
  if (!crpChart) return;
  const len = measurements.length;
  crpChart.data.labels = measurements.map(m => m.time);
  crpChart.data.datasets[0].data = measurements.map(m => m.crp);
  crpChart.data.datasets[0].pointBackgroundColor = measurements.map(m => getRiskColor(m.crp));
  crpChart.data.datasets[1].data = Array(len).fill(3.0);
  crpChart.data.datasets[2].data = Array(len).fill(10.0);
  crpChart.update();
}

function renderHistoryTable() {
  const tbody = document.getElementById('history-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  [...measurements].reverse().forEach(item => {
    const color = getRiskColor(item.crp);
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${item.time}</td>
      <td>${item.patientId}</td>
      <td><strong>${Number(item.crp).toFixed(1)} mg/L</strong></td>
      <td>${item.ldr}</td>
      <td style="color:${color}; font-weight:700;">${item.risk}</td>
    `;
    tbody.appendChild(row);
  });
}

function resetHistory() {
  measurements = [...defaultMeasurements];
  localStorage.setItem('immunotwin_logs_v3_en', JSON.stringify(measurements));
  renderHistoryTable();
  updateChart();
  updateTopSummary();
  logSerial('Measurement history reset to default baseline records.');
}

function updateTopSummary(customState) {
  const last = measurements[measurements.length - 1];
  if (last) {
    const info = classifyCRP(Number(last.crp));
    document.getElementById('summary-last-crp').textContent = `${Number(last.crp).toFixed(1)} mg/L`;
    const riskEl = document.getElementById('summary-risk-badge');
    riskEl.textContent = last.risk;
    riskEl.style.color = info.color;
  }
  document.getElementById('summary-total-tests').textContent = `${measurements.length} Records`;
  if (customState) {
    document.getElementById('summary-device-state').textContent = customState;
  }
}

function logSerial(msg) {
  const box = document.getElementById('serial-console');
  if (!box) return;
  const t = new Date().toLocaleTimeString('en-GB');
  box.innerHTML += `<div>[${t}] ${msg}</div>`;
  box.scrollTop = box.scrollHeight;
}
