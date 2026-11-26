/**
 * MedCore OS 2.0 - Clinical Command & Intelligence Center
 * Senior Full-Stack Architecture - Core Frontend Logic
 */

// Global State Caches
let globalPatients = [];
let globalDoctors = [];
let globalAppointments = [];
let globalBills = [];
let globalLabReports = [];
let globalDischarges = [];
let globalTriage = [];
let globalBeds = [];
let globalMedicines = [];
let globalDispenseLogs = [];
let globalBloodInventory = [];
let globalBloodRequests = [];
let globalBloodDonations = [];
let currentReportMode = 'table';

// Patient Directory State
let patientSearchQuery = '';
let patientDeptFilter = 'ALL';
let patientStatusFilter = 'ALL';
let patientDoctorFilter = 'ALL';
let patientSortField = 'id';
let patientSortAsc = true;

// Pharmacy State
let pharmacySearchQuery = '';
let pharmacyCategoryFilter = 'ALL';
let pharmacyStatusFilter = 'ALL';

// Chart.js Instances & Stats Cache
let latestDashboardStats = null;
let admissionsChartInstance = null;
let bedDonutChartInstance = null;

// -------------------------------------------------------------
// PERFORMANCE & DEBOUNCE UTILITIES
// -------------------------------------------------------------
function debounce(fn, delay = 150) {
  let timer = null;
  return function(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
      timer = null;
    }, delay);
  };
}

const debouncedApplyPatientFilters = debounce(() => applyPatientFilters(), 140);
const debouncedApplyPharmacyFilters = debounce(() => applyPharmacyFilters(), 140);
const debouncedCommandSearch = debounce((q) => executeCommandSearch(q), 100);

// -------------------------------------------------------------
// HTML SAFETY, DATE & CURRENCY FORMATTING UTILITIES
// -------------------------------------------------------------
function escapeHtml(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getLocalDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCurrencySymbol(code = currentHospitalData?.currency) {
  const map = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' };
  return map[(code || 'INR').toUpperCase()] || '₹';
}

function formatMoney(amount, decimals = 2) {
  const sym = getCurrencySymbol();
  const num = Number(amount || 0);
  const loc = (currentHospitalData?.currency || 'INR').toUpperCase() === 'INR' ? 'en-IN' : 'en-US';
  return sym + num.toLocaleString(loc, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function formatDaysLabel(days) {
  const d = Number(days || 1);
  return `${d} ${d === 1 ? 'Day' : 'Days'}`;
}

// -------------------------------------------------------------
// INITIALIZATION
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  initAuthGate();
  initBootSequence();
  initTheme();
  initClock();
  loadHospitalSettings();
  loadStats();
  loadTriageData();
  pollLiveVitals();
  setInterval(pollLiveVitals, 2500);
  updateLiveBillCalc();
  // Preload core datasets for instant cross-linking
  loadDoctorsAndAppointments();
  loadBedsData();
  loadPatientsData();
  loadBillsData();
  loadLabsData();
  loadDischargesData();
  loadPharmacyData();
  loadBloodBankData();
  initCommandPalette();
  setTimeout(initDashboardCharts, 300);
});

// -------------------------------------------------------------
// THEME SWITCHER (LIGHT HEALTHCARE SAAS / DARK COMMAND CENTER)
// -------------------------------------------------------------
function initTheme() {
  const saved = localStorage.getItem('medcore_theme') || localStorage.getItem('auracare_theme') || 'light';
  setTheme(saved);
}

function toggleTheme() {
  const current = document.body.classList.contains('dark') ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  setTheme(next);
}

function setTheme(theme) {
  const icon = document.getElementById('themeToggleIcon');
  const label = document.getElementById('themeToggleLabel');
  const authIcon = document.getElementById('authThemeIcon');
  const authLabel = document.getElementById('authThemeLabel');
  if (theme === 'dark') {
    document.body.classList.add('dark');
    document.documentElement.classList.add('dark');
    if (icon) icon.textContent = '☀️';
    if (label) label.textContent = 'Light Mode';
    if (authIcon) authIcon.textContent = '☀️';
    if (authLabel) authLabel.textContent = 'Light Mode';
    localStorage.setItem('medcore_theme', 'dark');
  } else {
    document.body.classList.remove('dark');
    document.documentElement.classList.remove('dark');
    if (icon) icon.textContent = '🌙';
    if (label) label.textContent = 'Dark Mode';
    if (authIcon) authIcon.textContent = '🌙';
    if (authLabel) authLabel.textContent = 'Dark Mode';
    localStorage.setItem('medcore_theme', 'light');
  }
  if (typeof updateChartTheme === 'function') {
    updateChartTheme();
  }
}

// -------------------------------------------------------------
// TOAST NOTIFICATIONS
// -------------------------------------------------------------
function showToast(message, type = 'success') {
  const toast = document.getElementById('toastNotification');
  if (!toast) return;
  const msgEl = document.getElementById('toastMessage');
  const iconEl = document.getElementById('toastIcon');

  if (type === 'success') {
    toast.className = 'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border bg-emerald-900/90 border-emerald-600 text-white backdrop-blur-md show';
    if (iconEl) iconEl.textContent = '✅';
  } else if (type === 'error') {
    toast.className = 'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border bg-rose-900/90 border-rose-600 text-white backdrop-blur-md show';
    if (iconEl) iconEl.textContent = '⚠️';
  } else {
    toast.className = 'fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border bg-slate-900/90 border-slate-700 text-white backdrop-blur-md show';
    if (iconEl) iconEl.textContent = 'ℹ️';
  }

  if (msgEl) msgEl.textContent = message;

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

// -------------------------------------------------------------
// LIVE CLOCK
// -------------------------------------------------------------
function initClock() {
  const clockEl = document.getElementById('liveClock');
  if (clockEl) {
    const updateTime = () => {
      clockEl.textContent = new Date().toLocaleTimeString('en-US', { hour12: true });
    };
    updateTime();
    setInterval(updateTime, 1000);
  }
}

// -------------------------------------------------------------
// TAB NAVIGATION
// -------------------------------------------------------------
function switchTab(tabId) {
  document.querySelectorAll('main > section').forEach((sec) => sec.classList.add('hidden'));
  const activeSec = document.getElementById('tab-' + tabId);
  if (activeSec) activeSec.classList.remove('hidden');

  // Update sidebar active classes
  document.querySelectorAll('.sidebar-nav-item').forEach((btn) => {
    if (btn.dataset.tab === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Update header breadcrumb
  const breadcrumbEl = document.getElementById('headerBreadcrumb');
  if (breadcrumbEl) {
    breadcrumbEl.textContent = getTabTitle(tabId);
  }

  // Close mobile sidebar if open
  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (sidebar && sidebar.classList.contains('mobile-open')) {
    sidebar.classList.remove('mobile-open');
  }
  if (backdrop) {
    backdrop.classList.add('hidden');
  }

  // Load relevant fresh data
  if (tabId === 'dashboard') loadStats();
  if (tabId === 'triage') loadTriageData();
  if (tabId === 'beds') loadBedsData();
  if (tabId === 'billing') loadBillsData();
  if (tabId === 'labs') loadLabsData();
  if (tabId === 'discharges') loadDischargesData();
  if (tabId === 'patients') loadPatientsData();
  if (tabId === 'doctors') loadDoctorsAndAppointments();
  if (tabId === 'pharmacy') loadPharmacyData();
  if (tabId === 'bloodbank') loadBloodBankData();
  if (tabId === 'vitals') initTelemetryView();
  if (tabId === 'audit') loadAuditData();
  if (tabId === 'settings') loadHospitalSettings();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function getTabTitle(tabId) {
  const titles = {
    dashboard: 'Overview Dashboard',
    patients: 'Patients Directory & EMR',
    doctors: 'Doctors & Consultations',
    triage: 'Smart Emergency Triage (ESI)',
    vitals: 'Ward & ICU Live Telemetry',
    beds: 'Live Ward Bed Map',
    pharmacy: 'Pharmacy & Drug Inventory',
    bloodbank: 'Blood Bank Reserves',
    safety: 'Drug Safety & Interaction Checker',
    billing: 'Hospital Invoices & Billing',
    labs: 'Diagnostic Pathology Labs',
    discharges: 'Clinical Discharge Summaries',
    audit: 'Hospital Reports & Data Export',
    settings: 'Hospital White-Labeling & Settings',
    licensing: 'SaaS Subscription & Pricing Tiers'
  };
  return titles[tabId] || 'Hospital Management';
}

function toggleSidebar() {
  const sidebar = document.getElementById('appSidebar');
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  if (!sidebar) return;
  sidebar.classList.remove('mobile-open');
  const collapsed = sidebar.classList.toggle('collapsed');
  if (toggleBtn) {
    toggleBtn.textContent = collapsed ? '▶' : '◀';
    toggleBtn.title = collapsed ? 'Expand Sidebar' : 'Collapse Sidebar';
  }
}

function toggleMobileSidebar(forceOpen) {
  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (!sidebar) return;
  sidebar.classList.remove('collapsed');
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !sidebar.classList.contains('mobile-open');
  sidebar.classList.toggle('mobile-open', shouldOpen);
  if (backdrop) {
    backdrop.classList.toggle('hidden', !shouldOpen);
  }
}

window.addEventListener('resize', () => {
  if (window.innerWidth >= 1024) {
    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (backdrop) backdrop.classList.add('hidden');
  }
});

function toggleQuickActionMenu() {
  const menu = document.getElementById('quickActionDropdown');
  if (menu) menu.classList.toggle('hidden');
}

// Close quick action on click outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('#quickActionWrapper')) {
    const menu = document.getElementById('quickActionDropdown');
    if (menu && !menu.classList.contains('hidden')) menu.classList.add('hidden');
  }
});

// -------------------------------------------------------------
// OVERVIEW & METRICS
// -------------------------------------------------------------
async function loadStats() {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();

    const statPatients = document.getElementById('statPatients');
    const statCritical = document.getElementById('statCritical');
    const statBedOccupancy = document.getElementById('statBedOccupancy');
    const statBedsRatio = document.getElementById('statBedsRatio');
    const statDoctors = document.getElementById('statDoctors');
    const statRevenue = document.getElementById('statRevenue');

    if (statPatients) statPatients.textContent = data.totalPatients;
    if (statCritical) statCritical.textContent = data.criticalAlerts;
    if (statBedOccupancy) {
      const pct = data.totalBeds > 0 ? Math.round((data.occupiedBeds / data.totalBeds) * 100) : 0;
      statBedOccupancy.textContent = pct + '%';
    }
    if (statBedsRatio) {
      statBedsRatio.textContent = `${data.occupiedBeds} / ${data.totalBeds} beds occupied`;
    }
    if (statDoctors) statDoctors.textContent = data.totalDoctors;
    const docSubEl = document.getElementById('statDoctorsSub');
    if (docSubEl && data.doctorsAvailable !== undefined) {
      docSubEl.textContent = `${data.doctorsAvailable} Available • ${data.totalDoctors} total`;
    }
    if (statRevenue) {
      statRevenue.textContent = formatMoney(data.totalRevenue, 2);
    }

    const critWardEl = document.getElementById('statCriticalWardTotal');
    const inpatWardEl = document.getElementById('statInpatientWardTotal');
    if (critWardEl && data.criticalWardTotal !== undefined) critWardEl.textContent = `${data.criticalWardTotal} Total`;
    if (inpatWardEl && data.inpatientWardTotal !== undefined) inpatWardEl.textContent = `${data.inpatientWardTotal} Total`;

    const statMedicines = document.getElementById('statMedicines');
    const statMedAlerts = document.getElementById('statMedAlerts');
    const statBloodUnits = document.getElementById('statBloodUnits');

    if (statMedicines && data.totalMedicines !== undefined) {
      statMedicines.textContent = `${data.totalMedicines} SKUs`;
      if (statMedAlerts) {
        statMedAlerts.textContent = data.lowStockMedicines > 0 ? `${data.lowStockMedicines} Low Stock` : 'Stock monitored';
        statMedAlerts.className = data.lowStockMedicines > 0 ? 'text-[10px] text-amber-500 font-semibold mt-0.5' : 'text-[10px] text-slate-500 mt-0.5';
      }
    }
    if (statBloodUnits && data.totalBloodUnits !== undefined) {
      statBloodUnits.textContent = `${data.totalBloodUnits} Units`;
    }

    // Sync sidebar live count badges
    const badgePat = document.getElementById('navBadgePatients');
    const badgeDoc = document.getElementById('navBadgeDoctors');
    const badgeTrg = document.getElementById('navBadgeTriage');
    const badgeBed = document.getElementById('navBadgeBeds');
    const badgePharm = document.getElementById('navBadgePharmacy');
    const badgeBlood = document.getElementById('navBadgeBlood');
    const badgeLabs = document.getElementById('navBadgeLabs');
    if (badgePat && data.totalPatients !== undefined) badgePat.textContent = data.totalPatients;
    if (badgeDoc && data.totalDoctors !== undefined) badgeDoc.textContent = data.totalDoctors;
    if (badgeTrg && globalTriage) badgeTrg.textContent = globalTriage.length;
    if (badgeBed && data.totalBeds !== undefined) badgeBed.textContent = `${data.totalBeds} Beds`;
    if (badgePharm && data.totalMedicines !== undefined) badgePharm.textContent = `${data.totalMedicines} SKUs`;
    if (badgeBlood && data.totalBloodUnits !== undefined) badgeBlood.textContent = `${data.totalBloodUnits} U`;
    if (badgeLabs && data.totalLabs !== undefined) badgeLabs.textContent = data.totalLabs;

    if (typeof updateDashboardCharts === 'function') {
      updateDashboardCharts(data);
    }
  } catch (err) {
    console.error('Error fetching stats:', err);
  }
}

// -------------------------------------------------------------
// SMART EMERGENCY TRIAGE (ESI 1 TO 5 + QUEUE & DOCTOR ROUTING)
// -------------------------------------------------------------
let triageEsiFilter = 'ALL';
let pendingTriageDoctorLinkId = null;

function getEsiBadgeStyle(esi) {
  if (esi === 1) return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 border border-rose-300 dark:border-rose-800 animate-pulse';
  if (esi === 2) return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-300 dark:border-amber-800';
  if (esi === 3) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800';
  if (esi === 4) return 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-400 border border-sky-300 dark:border-sky-800';
  return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700';
}

function previewTriageCalculation() {
  const hr = parseInt(document.getElementById('trgHr')?.value || '85', 10) || 85;
  const spo2 = parseInt(document.getElementById('trgSpo2')?.value || '98', 10) || 98;
  const temp = parseFloat(document.getElementById('trgTemp')?.value || '37.0') || 37.0;
  const pain = parseInt(document.getElementById('trgPain')?.value || '0', 10) || 0;
  const sym = (document.getElementById('trgSymptoms')?.value || '').toLowerCase();
  const overrideEsi = parseInt(document.getElementById('trgOverrideEsi')?.value || '0', 10) || 0;

  let esi = 5;
  if (overrideEsi >= 1 && overrideEsi <= 5) {
    esi = overrideEsi;
  } else if (spo2 < 85 || hr > 150 || hr < 40 || sym.includes('unconscious') || sym.includes('cardiac arrest')) {
    esi = 1;
  } else if (spo2 < 92 || hr > 120 || hr < 50 || temp >= 39.5 || pain >= 8 || sym.includes('chest pain') || sym.includes('stroke') || sym.includes('breathing')) {
    esi = 2;
  } else if (spo2 < 95 || hr > 100 || pain >= 5 || temp >= 38.3) {
    esi = 3;
  } else if (pain >= 2 || temp >= 37.8) {
    esi = 4;
  }

  const reasons = [];
  if (spo2 < 85) reasons.push(`SpO2 ${spo2}% (<85% Critical)`);
  else if (spo2 < 92) reasons.push(`SpO2 ${spo2}% (<92% Low)`);
  else if (spo2 < 95) reasons.push(`SpO2 ${spo2}% (<95% Mild)`);
  if (hr > 150 || hr < 40) reasons.push(`HR ${hr} BPM (Critical)`);
  else if (hr > 120 || hr < 50) reasons.push(`HR ${hr} BPM`);
  else if (hr > 100) reasons.push(`HR ${hr} BPM (>100)`);
  if (temp >= 38.3) reasons.push(`Temp ${temp.toFixed(1)}°C (Fever)`);
  if (pain >= 5) reasons.push(`Pain ${pain}/10`);
  if (sym.includes('chest pain') || sym.includes('stroke') || sym.includes('breathing') || sym.includes('unconscious')) {
    reasons.push('High-risk symptom keyword');
  }
  if (!reasons.length) reasons.push('Stable vitals / mild distress');

  const names = { 1: 'ESI 1: CRITICAL (Resuscitation Bay)', 2: 'ESI 2: EMERGENT (Acute ER Zone)', 3: 'ESI 3: URGENT (Urgent Care)', 4: 'ESI 4: SEMI-URGENT (Fast-Track OPD)', 5: 'ESI 5: NON-URGENT (Routine Clinic)' };
  return { esi, title: names[esi], reasons: reasons.join(' • '), isOverride: overrideEsi >= 1 };
}

function updateLiveTriagePreview() {
  const box = document.getElementById('trgLivePreview');
  if (!box) return;
  const info = previewTriageCalculation();
  const boxCls = info.esi === 1
    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300'
    : info.esi === 2
    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
    : info.esi === 3
    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
    : 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-300';
  box.className = `p-2.5 rounded-xl border text-[11px] space-y-0.5 ${boxCls}`;
  box.innerHTML = `
    <div class="font-bold">${info.isOverride ? 'Manual Queue Selection:' : 'Live Standing Criteria:'} ${info.title}</div>
    <div class="opacity-90">Reason: ${info.reasons}</div>
  `;
}

function populateTriageDoctorSelect() {
  const sel = document.getElementById('trgAssignDoctor');
  if (!sel || !globalDoctors.length) return;
  const cur = sel.value;
  sel.innerHTML = `<option value="">Assign later from Emergency Queue</option>` +
    globalDoctors.map((d) => `<option value="${d.name}">${d.name} (${d.department}) — ${d.availability}</option>`).join('');
  if (cur) sel.value = cur;
}

function setTriageFilter(filterVal) {
  triageEsiFilter = filterVal || 'ALL';
  document.querySelectorAll('.triage-filter-btn').forEach((btn) => {
    const active = btn.getAttribute('data-esi') === triageEsiFilter;
    btn.className = active
      ? 'triage-filter-btn px-2.5 py-1 rounded-lg font-bold bg-sky-600 text-white'
      : 'triage-filter-btn px-2.5 py-1 rounded-lg font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
  });
  renderTriageTables();
}

async function loadTriageData() {
  try {
    const res = await fetch('/api/triage');
    globalTriage = await res.json();
    if (!globalDoctors.length) {
      await loadDoctorsAndAppointments();
    }
    populateTriageDoctorSelect();
    updateLiveTriagePreview();

    const badgeTrg = document.getElementById('navBadgeTriage');
    if (badgeTrg) badgeTrg.textContent = globalTriage.length;

    renderTriageTables();
  } catch (err) {
    console.error('Error fetching triage:', err);
  }
}

function renderTriageTables() {
  const tbody = document.getElementById('triageTableBody');
  const dashTbody = document.getElementById('dashboardTriageTable');

  if (dashTbody) {
    dashTbody.innerHTML = globalTriage.slice(0, 6).map((t) => `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
        <td class="p-3 font-mono font-bold text-xs text-cyan-600 dark:text-cyan-400 whitespace-nowrap">${escapeHtml(t.id)}</td>
        <td class="p-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">${escapeHtml(t.patientName)}</td>
        <td class="p-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">${t.age} Yrs</td>
        <td class="p-3 whitespace-nowrap">
          <span class="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getEsiBadgeStyle(t.esiLevel)}">
            ESI ${t.esiLevel}: ${escapeHtml(t.urgencyLabel)}
          </span>
        </td>
        <td class="p-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
          <span>HR: ${t.heartRate}</span> | <span>SpO2: ${t.spo2}%</span> | <span>BP: ${escapeHtml(t.bloodPressure)}</span>
        </td>
        <td class="p-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate" title="${escapeHtml(t.criteriaSummary || t.symptoms)}">
          ${escapeHtml(t.symptoms)}
        </td>
        <td class="p-3 font-mono text-xs text-slate-500 whitespace-nowrap">${escapeHtml(t.timestamp)}</td>
      </tr>
    `).join('');
  }

  if (!tbody) return;

  let filtered = [...globalTriage];
  if (triageEsiFilter === '1') filtered = filtered.filter((t) => t.esiLevel === 1);
  else if (triageEsiFilter === '2') filtered = filtered.filter((t) => t.esiLevel === 2);
  else if (triageEsiFilter === '3') filtered = filtered.filter((t) => t.esiLevel === 3);
  else if (triageEsiFilter === '45') filtered = filtered.filter((t) => t.esiLevel >= 4);

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-8 text-center text-slate-500">No emergency cases in this priority filter.</td></tr>`;
    return;
  }

  const queueBays = [
    'Resuscitation Bay (Immediate)',
    'Acute ER Zone (<10 min)',
    'Urgent Care Bay (<30 min)',
    'Fast-Track OPD (<60 min)',
    'Routine Clinic Queue',
    'Under Doctor Consult',
    'Ready for Ward Admission'
  ];

  tbody.innerHTML = filtered.map((t) => {
    const safeQueue = t.treatmentQueue || 'Acute ER Zone (<10 min)';
    const queueOpts = queueBays.includes(safeQueue) ? queueBays : [safeQueue, ...queueBays];

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition align-top">
        <td class="p-3 whitespace-nowrap">
          <span class="font-mono font-bold text-xs text-cyan-600 dark:text-cyan-400 block">${escapeHtml(t.id)}</span>
          <span class="font-semibold text-slate-900 dark:text-white block">${escapeHtml(t.patientName)}</span>
          <span class="text-[10px] text-slate-500 font-mono">${t.age} Yrs • ${escapeHtml((t.timestamp || '').slice(11, 16))}</span>
        </td>
        <td class="p-3 max-w-[230px]">
          <span class="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getEsiBadgeStyle(t.esiLevel)}">
            ESI ${t.esiLevel}: ${escapeHtml(t.urgencyLabel)}
          </span>
          <div class="mt-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-snug">
            ${escapeHtml(t.criteriaSummary || 'Evaluated by vitals')}
          </div>
        </td>
        <td class="p-3 max-w-[220px]">
          <div class="font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
            HR:${t.heartRate} | SpO2:${t.spo2}% | ${escapeHtml(t.bloodPressure)}
          </div>
          <div class="text-[10px] text-slate-400 font-mono">
            Temp: ${Number(t.temperature).toFixed(1)}°C | Pain: ${t.painScale}/10
          </div>
          <div class="mt-1 text-[11px] text-slate-600 dark:text-slate-300 truncate" title="${escapeHtml(t.symptoms)}">
            ${escapeHtml(t.symptoms)}
          </div>
        </td>
        <td class="p-3 space-y-1.5 min-w-[175px]">
          <select onchange="updateTriageRecord('${escapeHtml(t.id)}', this.value, null)" title="Change Patient Priority Queue (ESI 1-5)" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-800 dark:text-white cursor-pointer">
            <option value="1" ${t.esiLevel === 1 ? 'selected' : ''}>Queue: ESI 1 (Critical)</option>
            <option value="2" ${t.esiLevel === 2 ? 'selected' : ''}>Queue: ESI 2 (Emergent)</option>
            <option value="3" ${t.esiLevel === 3 ? 'selected' : ''}>Queue: ESI 3 (Urgent)</option>
            <option value="4" ${t.esiLevel === 4 ? 'selected' : ''}>Queue: ESI 4 (Semi-Urgent)</option>
            <option value="5" ${t.esiLevel === 5 ? 'selected' : ''}>Queue: ESI 5 (Non-Urgent)</option>
          </select>
          <select onchange="updateTriageRecord('${escapeHtml(t.id)}', null, this.value)" title="Assign Treatment Zone / Queue" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
            ${queueOpts.map((q) => `<option value="${escapeHtml(q)}" ${q === safeQueue ? 'selected' : ''}>${escapeHtml(q)}</option>`).join('')}
          </select>
        </td>
        <td class="p-3 text-right whitespace-nowrap space-y-1.5">
          <div>
            ${
              t.assignedDoctor
                ? `<span class="inline-block px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">👨‍⚕️ ${escapeHtml(t.assignedDoctor)}</span>`
                : `<span class="inline-block px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[10px] font-bold">Needs Doctor</span>`
            }
          </div>
          <div class="flex items-center justify-end gap-1">
            <button onclick="assignDoctorFromTriage('${escapeHtml(t.id)}')" title="Assign Available Doctor / Book Urgent Consult" class="px-2 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[10px] font-bold transition shadow-2xs">
              👨‍⚕️ ${t.assignedDoctor ? 'Reassign' : 'Assign Doctor'}
            </button>
            <button onclick="removeTriageRecord('${escapeHtml(t.id)}')" title="Mark Treated & Clear from Queue" class="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-400 hover:text-white border border-emerald-500/20 rounded-lg text-[10px] font-bold transition">
              ✓ Treated
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function updateTriageRecord(id, newEsi, newQueue, newDoctor = null) {
  const payload = { id };
  if (newEsi) payload.esiLevel = parseInt(newEsi, 10);
  if (newQueue) payload.treatmentQueue = newQueue;
  if (newDoctor !== null) payload.assignedDoctor = newDoctor;

  try {
    const res = await fetch('/api/triage/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const updated = await res.json();
      showToast(`Updated ${updated.patientName}: ESI ${updated.esiLevel} • ${updated.treatmentQueue}`);
      await loadTriageData();
      loadStats();
    }
  } catch (err) {
    showToast('Failed to update triage queue: ' + err, 'error');
  }
}

async function removeTriageRecord(id) {
  try {
    const res = await fetch('/api/triage/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Case ${id} marked treated and cleared from queue.`);
      await loadTriageData();
      loadStats();
    }
  } catch (err) {
    showToast('Failed to clear triage case: ' + err, 'error');
  }
}

function assignDoctorFromTriage(triageId) {
  const t = globalTriage.find((item) => item.id === triageId);
  if (!t) return;
  pendingTriageDoctorLinkId = t.id;

  const sym = (t.symptoms || '').toLowerCase();
  let recommendedDoc = t.assignedDoctor || null;
  if (!recommendedDoc && globalDoctors.length) {
    if (sym.includes('chest') || sym.includes('cardiac') || sym.includes('heart')) {
      recommendedDoc = globalDoctors.find((d) => d.department === 'Cardiology')?.name || null;
    } else if (sym.includes('stroke') || sym.includes('hemiparesis') || sym.includes('neuro')) {
      recommendedDoc = globalDoctors.find((d) => d.department === 'Neurology')?.name || null;
    } else if (sym.includes('breath') || sym.includes('asthma') || sym.includes('lung') || sym.includes('spo2')) {
      recommendedDoc = globalDoctors.find((d) => d.department === 'Pulmonology')?.name || null;
    } else if (sym.includes('fracture') || sym.includes('trauma') || sym.includes('accident')) {
      recommendedDoc = globalDoctors.find((d) => d.department === 'Emergency Medicine')?.name || null;
    }
  }
  openAppointmentModal(recommendedDoc, t.patientName, t.id);
}

async function submitTriage(e) {
  e.preventDefault();
  const payload = {
    patientName: document.getElementById('trgName').value,
    age: document.getElementById('trgAge').value,
    heartRate: document.getElementById('trgHr').value,
    spo2: document.getElementById('trgSpo2').value,
    bloodPressure: document.getElementById('trgBp').value,
    temperature: document.getElementById('trgTemp').value,
    painScale: document.getElementById('trgPain').value,
    symptoms: document.getElementById('trgSymptoms').value,
    overrideEsi: document.getElementById('trgOverrideEsi')?.value || 0,
    treatmentQueue: document.getElementById('trgTreatmentQueue')?.value || '',
    assignedDoctor: document.getElementById('trgAssignDoctor')?.value || '',
  };

  try {
    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const record = await res.json();
    showToast(`Patient ${record.patientName} queued: ESI ${record.esiLevel} (${record.treatmentQueue})`);
    document.getElementById('triageForm').reset();
    updateLiveTriagePreview();
    loadTriageData();
    loadStats();
  } catch (err) {
    showToast('Failed to evaluate triage: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// LIVE WARD BED INVENTORY (ICU, ER, GENERAL, HDU)
// -------------------------------------------------------------
async function loadBedsData() {
  try {
    const res = await fetch('/api/beds');
    const beds = await res.json();
    globalBeds = beds;

    const icuEl = document.getElementById('icuBeds');
    const erEl = document.getElementById('erBeds');
    const genEl = document.getElementById('genBeds');
    const hduEl = document.getElementById('hduBeds');

    const renderBedCard = (b) => {
      let badgeClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700';
      let statusSurface = 'bed-card-available';
      if (b.status === 'OCCUPIED') {
        badgeClass = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-700';
        statusSurface = 'bed-card-occupied';
      } else if (b.status === 'SANITIZING') {
        badgeClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700';
        statusSurface = 'bed-card-sanitizing';
      } else if (b.status === 'MAINTENANCE') {
        badgeClass = 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-700';
        statusSurface = 'bed-card-maintenance';
      }

      return `
        <div onclick="openBedStatusModal('${b.id}')" class="p-4 rounded-2xl border bg-white dark:bg-[#0e1729] ${statusSurface} shadow-sm hover:shadow-md transition cursor-pointer">
          <div class="flex items-center justify-between">
            <span class="font-mono font-bold text-sm text-slate-900 dark:text-white">${b.id}</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${badgeClass}">
              ${b.status}
            </span>
          </div>
          <div class="mt-2 text-xs">
            <span class="text-slate-400 text-[10px] block">Assigned Patient:</span>
            <span class="font-semibold ${b.patientName ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}">${b.patientName || 'Vacant / Ready'}</span>
          </div>
          <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex gap-1.5" onclick="event.stopPropagation()">
            ${
              b.status === 'AVAILABLE'
                ? `<button onclick="openBedAdmitModal('${b.id}')" class="flex-1 py-1 px-2 bg-sky-600 hover:bg-sky-700 text-white rounded text-[10px] font-semibold transition shadow-2xs">+ Admit Patient</button>`
                : b.status === 'OCCUPIED'
                ? `<button onclick="toggleBed('${b.id}', 'SANITIZING')" class="flex-1 py-1 px-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 rounded text-[10px] font-medium border border-amber-500/20 transition">Discharge &amp; Sanitize</button><button onclick="openRoomTelemetry('${b.id}')" class="py-1 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded text-[10px] font-semibold border border-emerald-500/20 transition" title="View Live Vitals for ${b.id}">💓</button>`
                : b.status === 'MAINTENANCE'
                ? `<button onclick="toggleBed('${b.id}', 'AVAILABLE')" class="flex-1 py-1 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded text-[10px] font-medium border border-emerald-500/20 transition">Mark Operational</button>`
                : `<button onclick="toggleBed('${b.id}', 'AVAILABLE')" class="flex-1 py-1 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded text-[10px] font-medium border border-emerald-500/20 transition">Mark Sanitized</button>`
            }
            <button onclick="openBedStatusModal('${b.id}')" class="py-1 px-2.5 bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 rounded text-[10px] font-semibold border border-sky-200 dark:border-sky-800 transition" title="Bed Control Options">⚙️</button>
          </div>
        </div>
      `;
    };

    if (icuEl) icuEl.innerHTML = beds.filter((b) => b.ward === 'ICU').map(renderBedCard).join('');
    if (erEl) erEl.innerHTML = beds.filter((b) => b.ward === 'EMERGENCY').map(renderBedCard).join('');
    if (genEl) genEl.innerHTML = beds.filter((b) => b.ward === 'GENERAL').map(renderBedCard).join('');
    if (hduEl) hduEl.innerHTML = beds.filter((b) => b.ward === 'HDU').map(renderBedCard).join('');
    renderTelemetrySelectors();
  } catch (err) {
    console.error('Error fetching beds:', err);
  }
}

async function toggleBed(bedId, status, patientId = '', patientName = '') {
  try {
    const res = await fetch('/api/beds/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bedId, status, patientId, patientName }),
    });
    const result = await res.json();
    if (!res.ok || !result.success) {
      showToast(result.error || 'Could not update bed status.', 'error');
      return;
    }
    showToast(
      status === 'OCCUPIED' && patientName
        ? `Admitted ${patientName} to bed ${bedId}`
        : `Bed ${bedId} updated to ${status}`
    );
    await loadBedsData();
    await loadPatientsData();
    loadStats();
  } catch (err) {
    showToast('Failed to update bed: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// WARD & ICU TELEMETRY & DYNAMIC LIVE ECG MONITOR
// -------------------------------------------------------------
let selectedTelemetryBedId = '';
let telemetryWardFilter = 'ALL';

async function initTelemetryView() {
  if (!globalBeds.length) {
    await loadBedsData();
  }
  if (!globalPatients.length) {
    await loadPatientsData();
  }
  renderTelemetrySelectors();
  await pollLiveVitals();
}

function setTelemetryWardFilter(ward) {
  telemetryWardFilter = ward || 'ALL';
  document.querySelectorAll('.telemetry-ward-btn').forEach((btn) => {
    const active = btn.getAttribute('data-ward') === telemetryWardFilter;
    btn.className = active
      ? 'telemetry-ward-btn px-2.5 py-1 rounded-lg font-semibold bg-sky-600 text-white transition'
      : 'telemetry-ward-btn px-2.5 py-1 rounded-lg font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition';
  });
  renderTelemetrySelectors();
}

function onSelectTelemetryBed(bedId) {
  if (!bedId) return;
  selectedTelemetryBedId = bedId;
  renderTelemetrySelectors();
  pollLiveVitals();
}

function openRoomTelemetry(bedId) {
  selectedTelemetryBedId = bedId || '';
  switchTab('vitals');
}

function renderTelemetrySelectors() {
  const beds = [...globalBeds].sort((a, b) => a.id.localeCompare(b.id));
  if (!beds.length) return;

  // Pick initial default bed if unset or missing: first occupied ICU, then first occupied, then first bed
  if (!selectedTelemetryBedId || !beds.some((b) => b.id === selectedTelemetryBedId)) {
    const occupiedIcu = beds.find((b) => b.status === 'OCCUPIED' && b.ward === 'ICU');
    const anyOccupied = beds.find((b) => b.status === 'OCCUPIED');
    selectedTelemetryBedId = (occupiedIcu || anyOccupied || beds[0]).id;
  }

  // 1. Update Dropdown grouped by ward
  const selectEl = document.getElementById('telemetryBedSelect');
  if (selectEl) {
    const wardOrder = ['ICU', 'EMERGENCY', 'GENERAL', 'HDU'];
    const wardTitles = {
      ICU: 'Intensive Care Unit (ICU)',
      EMERGENCY: 'Emergency & Trauma Bay (ER)',
      GENERAL: 'General Inpatient Ward',
      HDU: 'High Dependency Unit (HDU)'
    };
    const groupsHtml = wardOrder
      .map((ward) => {
        const wardBeds = beds.filter((b) => b.ward === ward);
        if (!wardBeds.length) return '';
        const options = wardBeds
          .map((b) => {
            const label = b.patientName ? `${b.id} — ${b.patientName} (Occupied)` : `${b.id} — Vacant (${b.status})`;
            return `<option value="${b.id}" ${b.id === selectedTelemetryBedId ? 'selected' : ''}>${label}</option>`;
          })
          .join('');
        return `<optgroup label="${wardTitles[ward] || ward}">${options}</optgroup>`;
      })
      .join('');
    selectEl.innerHTML = groupsHtml;
    selectEl.value = selectedTelemetryBedId;
  }

  // 2. Update Clickable Room Pills Grid
  const gridEl = document.getElementById('telemetryBedGrid');
  if (gridEl) {
    let visibleBeds = beds;
    if (telemetryWardFilter === 'OCCUPIED') {
      visibleBeds = beds.filter((b) => b.status === 'OCCUPIED');
    } else if (telemetryWardFilter !== 'ALL') {
      visibleBeds = beds.filter((b) => b.ward === telemetryWardFilter);
    }

    if (!visibleBeds.length) {
      gridEl.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-slate-400">No rooms match this filter.</div>`;
    } else {
      gridEl.innerHTML = visibleBeds
        .map((b) => {
          const isSelected = b.id === selectedTelemetryBedId;
          const isOccupied = b.status === 'OCCUPIED' && b.patientName;
          const statusDot = isOccupied
            ? 'bg-emerald-500'
            : b.status === 'SANITIZING'
            ? 'bg-amber-400'
            : b.status === 'MAINTENANCE'
            ? 'bg-purple-400'
            : 'bg-slate-400';
          const cardCls = isSelected
            ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 ring-2 ring-sky-500/30'
            : isOccupied
            ? 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 hover:border-sky-400'
            : 'border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900/50 opacity-75 hover:opacity-100 hover:border-slate-400';
          const subText = isOccupied
            ? escapeHtml(b.patientName)
            : b.status === 'SANITIZING'
            ? 'Needs Sanitization'
            : b.status === 'MAINTENANCE'
            ? 'Maintenance'
            : 'Vacant / Ready';
          const subTextCls = isOccupied
            ? 'text-slate-900 dark:text-white'
            : b.status === 'SANITIZING'
            ? 'text-amber-600 dark:text-amber-400'
            : b.status === 'MAINTENANCE'
            ? 'text-purple-600 dark:text-purple-400'
            : 'text-slate-400 dark:text-slate-500';

          return `
            <button type="button" onclick="onSelectTelemetryBed('${escapeHtml(b.id)}')" class="text-left p-2.5 rounded-xl border transition cursor-pointer ${cardCls}">
              <div class="flex items-center justify-between gap-1">
                <span class="font-mono text-[11px] font-bold ${isSelected ? 'text-sky-700 dark:text-sky-300' : 'text-slate-800 dark:text-slate-200'}">${escapeHtml(b.id)}</span>
                <span class="flex items-center gap-1 text-[9px] font-bold uppercase ${isOccupied ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">
                  <span class="w-1.5 h-1.5 rounded-full ${statusDot}"></span>
                  ${b.ward === 'EMERGENCY' ? 'ER' : b.ward === 'GENERAL' ? 'GEN' : escapeHtml(b.ward)}
                </span>
              </div>
              <div class="mt-1 text-[11px] font-semibold truncate ${subTextCls}" title="${subText}">
                ${subText}
              </div>
            </button>
          `;
        })
        .join('');
    }
  }
}

async function pollLiveVitals() {
  const vitalsSec = document.getElementById('tab-vitals');
  if (!vitalsSec || vitalsSec.classList.contains('hidden') || document.hidden) {
    return;
  }

  try {
    const query = selectedTelemetryBedId ? `?bedId=${encodeURIComponent(selectedTelemetryBedId)}` : '';
    const res = await fetch(`/api/vitals/live${query}`);
    const data = await res.json();

    if (data.bedId && !selectedTelemetryBedId) {
      selectedTelemetryBedId = data.bedId;
      renderTelemetrySelectors();
    }

    const subtitleEl = document.getElementById('vitalsSubtitle');
    const infoBedEl = document.getElementById('telemetryInfoBed');
    const infoPatEl = document.getElementById('telemetryInfoPatient');
    const infoCondEl = document.getElementById('telemetryInfoCondition');
    const infoDocEl = document.getElementById('telemetryInfoDoctor');
    const actionsEl = document.getElementById('telemetryPatientActions');
    const badgeEl = document.getElementById('vitalsSignalBadge');

    const hrEl = document.getElementById('liveHr');
    const spo2El = document.getElementById('liveSpo2');
    const bpEl = document.getElementById('liveBp');
    const tempEl = document.getElementById('liveTemp');
    const hrSt = document.getElementById('liveHrStatus');
    const spo2St = document.getElementById('liveSpo2Status');
    const mapSt = document.getElementById('liveMapStatus');
    const tempSt = document.getElementById('liveTempStatus');
    const ecgPath = document.getElementById('telemetryEcgPath');
    const standbyLine = document.getElementById('telemetryStandbyLine');
    const ecgSt = document.getElementById('telemetryEcgStatus');

    const wardLabel = data.ward === 'EMERGENCY' ? 'ER Trauma Ward' : `${data.ward} Ward`;

    if (data.occupied) {
      if (subtitleEl) subtitleEl.textContent = `Continuous multi-parameter monitoring — Room ${data.bedId} (${wardLabel}) • ${data.patientName}`;
      if (infoBedEl) infoBedEl.textContent = `${data.bedId} (${data.ward})`;
      if (infoPatEl) infoPatEl.textContent = data.patientId ? `${data.patientName} (${data.patientId})` : data.patientName;
      if (infoCondEl) infoCondEl.textContent = data.condition || 'Inpatient Clinical Monitoring';
      if (infoDocEl) infoDocEl.textContent = data.doctor || 'Attending Physician';
      if (actionsEl) {
        actionsEl.innerHTML = data.patientId
          ? `<button onclick="openPatientChartModal('${data.patientId}')" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold transition shadow-2xs">👁️ Open Patient EMR</button>`
          : `<button onclick="switchTab('beds')" class="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition">🛏️ View Ward Map</button>`;
      }
      if (badgeEl) {
        badgeEl.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-xs font-bold';
        badgeEl.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> Live Signal 60Hz';
      }

      if (hrEl) hrEl.textContent = data.heartRate;
      if (spo2El) spo2El.textContent = data.spo2;
      if (bpEl) bpEl.textContent = data.bloodPressure;
      if (tempEl) tempEl.textContent = Number(data.temperature).toFixed(1);

      if (hrSt) {
        hrSt.textContent = data.heartRate > 100 ? '● Elevated / Tachycardia' : data.heartRate < 60 ? '● Bradycardia Alert' : '● Sinus Rhythm';
        hrSt.className = `text-[10px] font-semibold ${data.heartRate > 100 || data.heartRate < 60 ? 'text-amber-500' : 'text-emerald-600'}`;
      }
      if (spo2St) {
        spo2St.textContent = data.spo2 < 92 ? '● Critical Hypoxemia' : data.spo2 < 95 ? '● Borderline Low' : '● Normal Range';
        spo2St.className = `text-[10px] font-semibold ${data.spo2 < 92 ? 'text-rose-500' : data.spo2 < 95 ? 'text-amber-500' : 'text-emerald-600'}`;
      }
      if (mapSt) {
        mapSt.textContent = `● MAP ${data.map || 92} mmHg`;
        mapSt.className = 'text-[10px] text-emerald-600 font-semibold';
      }
      if (tempSt) {
        const t = Number(data.temperature);
        tempSt.textContent = t >= 38.0 ? '● Febrile Alert' : t >= 37.5 ? '● Mild Elevation' : '● Afebrile';
        tempSt.className = `text-[10px] font-semibold ${t >= 38.0 ? 'text-rose-500' : t >= 37.5 ? 'text-amber-500' : 'text-emerald-600'}`;
      }

      if (ecgPath) ecgPath.classList.remove('hidden');
      if (standbyLine) standbyLine.classList.add('hidden');
      if (ecgSt) ecgSt.textContent = `Active Lead: ${data.bedId} • ST-Segment: Isoelectric`;
    } else {
      if (subtitleEl) subtitleEl.textContent = `Room ${data.bedId} (${wardLabel}) — Vacant / Standby (${data.bedStatus})`;
      if (infoBedEl) infoBedEl.textContent = `${data.bedId} (${data.ward})`;
      if (infoPatEl) infoPatEl.textContent = 'Vacant — No Patient Admitted';
      if (infoCondEl) infoCondEl.textContent = `Room Status: ${data.bedStatus}`;
      if (infoDocEl) infoDocEl.textContent = 'Ready for Admission';
      if (actionsEl) {
        actionsEl.innerHTML = data.bedStatus === 'AVAILABLE'
          ? `<button onclick="openBedAdmitModal('${data.bedId}')" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold transition shadow-2xs">+ Admit Patient to ${data.bedId}</button>`
          : `<button onclick="switchTab('beds')" class="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition">🛏️ Manage Room Status</button>`;
      }
      if (badgeEl) {
        badgeEl.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-xs font-bold';
        badgeEl.innerHTML = '<span class="w-2 h-2 rounded-full bg-slate-400"></span> Room Standby';
      }

      if (hrEl) hrEl.textContent = '--';
      if (spo2El) spo2El.textContent = '--';
      if (bpEl) bpEl.textContent = '--/--';
      if (tempEl) tempEl.textContent = '--';
      if (hrSt) { hrSt.textContent = '● Sensor Standby'; hrSt.className = 'text-[10px] text-slate-400 font-semibold'; }
      if (spo2St) { spo2St.textContent = '● Probe Disconnected'; spo2St.className = 'text-[10px] text-slate-400 font-semibold'; }
      if (mapSt) { mapSt.textContent = '● Cuff Inactive'; mapSt.className = 'text-[10px] text-slate-400 font-semibold'; }
      if (tempSt) { tempSt.textContent = '● Standby'; tempSt.className = 'text-[10px] text-slate-400 font-semibold'; }

      if (ecgPath) ecgPath.classList.add('hidden');
      if (standbyLine) standbyLine.classList.remove('hidden');
      if (ecgSt) ecgSt.textContent = `Room ${data.bedId}: Waiting for patient admission`;
    }
  } catch (err) {
    // Graceful silent fallback for periodic telemetry
  }
}

// -------------------------------------------------------------
// INTELLIGENT DRUG-DRUG & ALLERGY CONTRAINDICATION ENGINE
// -------------------------------------------------------------
async function checkDrugSafety(e) {
  if (e) e.preventDefault();
  const drug1 = document.getElementById('drugPrimary')?.value;
  const drug2 = document.getElementById('drugSecondary')?.value;
  const allergy = document.getElementById('drugAllergy')?.value;

  try {
    const res = await fetch('/api/prescriptions/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ primaryDrug: drug1, secondaryDrug: drug2, allergy: allergy }),
    });
    const result = await res.json();

    const box = document.getElementById('drugSafetyResultBox');
    const badge = document.getElementById('drugSafetyBadge');
    const title = document.getElementById('drugSafetyTitle');
    const desc = document.getElementById('drugSafetyDesc');

    if (!box) return;
    box.classList.remove('hidden');

    const warnings = Array.isArray(result.warnings) ? result.warnings : [];
    const primaryMsg = warnings[0] || 'Screening assessment completed.';

    if (result.riskLevel === 'CONTRAINDICATED' || result.isSafe === false) {
      if (result.riskLevel === 'MODERATE') {
        badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-amber-500 text-slate-950 uppercase tracking-wider';
        badge.textContent = '⚠️ CAUTION ADVISED';
        box.className = 'p-6 rounded-2xl border bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 flex flex-col justify-between transition';
        title.className = 'text-sm font-bold text-amber-900 dark:text-amber-200 mb-2';
        title.textContent = `Therapy Caution: ${drug1}${drug2 ? ' + ' + drug2 : ''}`;
      } else {
        badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-rose-500 text-white uppercase tracking-wider animate-pulse';
        badge.textContent = '🚨 CONTRAINDICATED / HIGH RISK';
        box.className = 'p-6 rounded-2xl border bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 flex flex-col justify-between transition';
        title.className = 'text-sm font-bold text-rose-900 dark:text-rose-200 mb-2';
        title.textContent = `Conflict Detected: ${drug1}${drug2 ? ' + ' + drug2 : ''}`;
      }
      desc.textContent = warnings.join(' | ');
    } else {
      badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-500 text-white uppercase tracking-wider';
      badge.textContent = '✅ CLINICALLY SAFE';
      box.className = 'p-6 rounded-2xl border bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 flex flex-col justify-between transition';
      title.className = 'text-sm font-bold text-emerald-900 dark:text-emerald-200 mb-2';
      title.textContent = `Safe Combination: ${drug1}${drug2 ? ' + ' + drug2 : ''}`;
      desc.textContent = primaryMsg;
    }
  } catch (err) {
    showToast('Failed to analyze drug contraindication: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// INTEGRATED INVOICING & HOSPITAL BILLING
// -------------------------------------------------------------
function calculateBillTotals() {
  const days = parseFloat(document.getElementById('billDays')?.value) || 1;
  const rate = parseFloat(document.getElementById('billBedRate')?.value) || 0;
  const doc = parseFloat(document.getElementById('billDocFee')?.value) || 0;
  const med = parseFloat(document.getElementById('billMedCharges')?.value) || 0;
  const lab = parseFloat(document.getElementById('billLabCharges')?.value) || 0;
  const discountScheme = document.getElementById('billDiscountSelect')?.value || 'NONE';

  const roomTotal = days * rate;
  const subtotal = roomTotal + doc + med + lab;

  let discountRate = 0;
  if (discountScheme === 'SENIOR_10') discountRate = 0.10;
  else if (discountScheme === 'TPA_80') discountRate = 0.80;
  else if (discountScheme === 'GOVT_100') discountRate = 1.00;
  else if (discountScheme === 'STAFF_25') discountRate = 0.25;

  const discount = subtotal * discountRate;
  const taxable = Math.max(0, subtotal - discount);
  const tax = taxable * 0.05;
  const total = taxable + tax;

  const subEl = document.getElementById('calcSubtotal');
  const disEl = document.getElementById('calcDiscount');
  const taxEl = document.getElementById('calcTax');
  const totEl = document.getElementById('calcTotal');

  if (subEl) subEl.textContent = formatMoney(subtotal, 2);
  if (disEl) disEl.textContent = (discount > 0 ? '-' : '') + formatMoney(discount, 2);
  if (taxEl) taxEl.textContent = formatMoney(tax, 2);
  if (totEl) totEl.textContent = formatMoney(total, 2);
}

function updateLiveBillCalc() {
  calculateBillTotals();
}

function submitBilling(e) {
  return submitNewBill(e);
}

async function loadBillsData() {
  try {
    const res = await fetch('/api/bills');
    globalBills = await res.json();

    const tbody = document.getElementById('billsTableBody');
    if (!tbody) return;

    if (!globalBills.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">No invoices recorded yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = globalBills
      .map(
        (b) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-xs text-purple-600 dark:text-purple-400 whitespace-nowrap">${escapeHtml(b.id)}</td>
          <td class="p-3 font-semibold text-slate-900 dark:text-white">
            ${escapeHtml(b.patientName)}
            <span class="block text-[10px] text-slate-500 font-normal">Physician: ${escapeHtml(b.doctorName)}</span>
          </td>
          <td class="p-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
            <span class="font-mono">${escapeHtml(b.ward)}</span> (${formatDaysLabel(b.daysStayed)})
          </td>
          <td class="p-3 font-mono text-xs text-slate-500 whitespace-nowrap">${escapeHtml(b.date)}</td>
          <td class="p-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
            ${formatMoney(b.totalAmount, 2)}
            ${b.discountScheme && b.discountScheme !== 'NONE' ? `<span class="block text-[9px] text-emerald-600 font-normal">${escapeHtml(b.discountScheme)}</span>` : ''}
          </td>
          <td class="p-3 whitespace-nowrap">
            <span class="inline-block whitespace-nowrap px-2.5 py-0.5 rounded text-[10px] font-bold ${
              b.paymentStatus === 'PAID'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-300 dark:border-amber-800 animate-pulse'
            }">
              ${escapeHtml(b.paymentStatus)}
            </span>
            ${
              b.paymentStatus === 'PAID' && b.paymentMethod
                ? `<span class="block text-[9px] text-slate-400 mt-0.5 font-mono">${escapeHtml(b.paymentMethod)}${b.transactionRef ? ' • ' + escapeHtml(b.transactionRef) : ''}</span>`
                : ''
            }
          </td>
          <td class="p-3 text-right space-x-1.5 whitespace-nowrap">
            ${
              b.paymentStatus === 'PENDING'
                ? `<button onclick="payBill('${escapeHtml(b.id)}')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow transition">
                    💳 Pay & Settle
                   </button>`
                : ''
            }
            <button onclick="openInvoicePrintModal('${escapeHtml(b.id)}')" class="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] rounded-lg shadow transition">
              🖨️ View & Print
            </button>
          </td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    console.error('Error fetching bills:', err);
  }
}

let activeCheckoutBillId = null;
let activeCheckoutMethod = 'UPI_QR';

function payBill(billId) {
  openPaymentCheckoutModal(billId);
}

function payFromPrintModal() {
  if (!activePrintBillId) return;
  document.getElementById('invoicePrintModal').classList.add('hidden');
  openPaymentCheckoutModal(activePrintBillId);
}

function openPaymentCheckoutModal(billId) {
  const bill = globalBills.find((b) => b.id === billId);
  if (!bill) return;

  activeCheckoutBillId = bill.id;
  document.getElementById('checkoutBillId').textContent = bill.id;
  document.getElementById('checkoutPatientName').textContent = bill.patientName;
  document.getElementById('checkoutWardDays').textContent = `(${bill.ward} • ${formatDaysLabel(bill.daysStayed)})`;
  const totalFormatted = formatMoney(bill.totalAmount, 2);
  document.getElementById('checkoutTotal').textContent = totalFormatted;

  const randDigits = Math.floor(100000 + Math.random() * 900000);
  const upiRef = document.getElementById('checkoutUpiRef');
  const bankRef = document.getElementById('checkoutBankRef');
  const cardName = document.getElementById('checkoutCardName');
  const cashTendered = document.getElementById('checkoutCashTendered');
  if (upiRef) upiRef.value = `UTR-${randDigits}`;
  if (bankRef) bankRef.value = `NEFT-${randDigits}`;
  if (cardName) cardName.value = bill.patientName || '';
  if (cashTendered) cashTendered.value = Number(bill.totalAmount).toFixed(2);
  updateCheckoutCashChange();

  const submitBtn = document.getElementById('checkoutSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = `✓ Verify & Complete Payment (${totalFormatted})`;
  }

  switchPaymentMethod('UPI_QR');
  renderCheckoutQr(bill);
  document.getElementById('paymentCheckoutModal').classList.remove('hidden');
}

function closePaymentCheckoutModal() {
  document.getElementById('paymentCheckoutModal').classList.add('hidden');
}

function switchPaymentMethod(method) {
  activeCheckoutMethod = method;
  document.querySelectorAll('.pay-method-tab').forEach((btn) => {
    const active = btn.getAttribute('data-paymethod') === method;
    btn.className = active
      ? 'pay-method-tab p-2.5 rounded-xl border-2 border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-bold text-center transition'
      : 'pay-method-tab p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-center hover:border-sky-400 transition';
  });
  document.querySelectorAll('.pay-method-panel').forEach((p) => p.classList.add('hidden'));
  const target = document.getElementById(`payPanel${method}`);
  if (target) target.classList.remove('hidden');
}

function renderCheckoutQr(bill) {
  const box = document.getElementById('checkoutQrBox');
  const resetBtn = document.getElementById('resetCustomQrBtn');
  if (!box) return;

  const customQr = localStorage.getItem('medcore_custom_qr') || localStorage.getItem('auracare_custom_qr');
  if (customQr) {
    box.innerHTML = `<img src="${customQr}" alt="Custom Hospital UPI QR" class="w-full h-full object-contain rounded-lg">`;
    if (resetBtn) resetBtn.classList.remove('hidden');
    return;
  }
  if (resetBtn) resetBtn.classList.add('hidden');

  const amount = Number(bill.totalAmount || 0).toFixed(2);
  const upiUri = `upi://pay?pa=medcore.hms@okicici&pn=MedCore%20Hospital&am=${amount}&cu=INR&tn=${encodeURIComponent(bill.id + ' ' + bill.patientName)}`;

  if (typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(upiUri);
      qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1 });
      const svg = box.querySelector('svg');
      if (svg) {
        svg.style.width = '100%';
        svg.style.height = '100%';
      }
      return;
    } catch (e) {
      // Fallback below
    }
  }

  // Deterministic offline SVG QR matrix fallback
  const size = 21;
  let hash = 0;
  for (let i = 0; i < upiUri.length; i++) hash = ((hash << 5) - hash + upiUri.charCodeAt(i)) | 0;
  let rects = '';
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
  const finderBit = (r, c) => {
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const bit = isFinder(r, c) ? finderBit(r, c) : (((hash >> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1) === 1;
      if (bit) rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#0f172a"/>`;
    }
  }
  box.innerHTML = `<svg viewBox="0 0 ${size} ${size}" class="w-full h-full">${rects}</svg>`;
}

function handleCustomQrUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      localStorage.setItem('medcore_custom_qr', reader.result);
      const bill = globalBills.find((b) => b.id === activeCheckoutBillId) || { id: 'INV', patientName: 'Patient', totalAmount: 0 };
      renderCheckoutQr(bill);
      showToast('Custom UPI QR image loaded!', 'success');
    } catch (e) {
      showToast('Image too large for browser storage. Try a smaller QR screenshot.', 'error');
    }
  };
  reader.readAsDataURL(file);
}

function resetCustomQrImage() {
  localStorage.removeItem('medcore_custom_qr');
  localStorage.removeItem('auracare_custom_qr');
  const bill = globalBills.find((b) => b.id === activeCheckoutBillId) || { id: 'INV', patientName: 'Patient', totalAmount: 0 };
  renderCheckoutQr(bill);
  showToast('Restored dynamic amount-encoded UPI QR.');
}

function copyHospitalUpi() {
  navigator.clipboard?.writeText('medcore.hms@okicici').catch(() => {});
  showToast('Copied UPI ID: medcore.hms@okicici');
}

function fillDemoCard() {
  document.getElementById('checkoutCardNum').value = '4532 8910 4412 8891';
  document.getElementById('checkoutCardExp').value = '09/29';
  document.getElementById('checkoutCardCvv').value = '482';
}

function formatCheckoutCardNumber(input) {
  const digits = input.value.replace(/\D/g, '').slice(0, 16);
  input.value = digits.replace(/(.{4})/g, '$1 ').trim();
}

function updateCheckoutCashChange() {
  const bill = globalBills.find((b) => b.id === activeCheckoutBillId);
  const due = Number(bill?.totalAmount || 0);
  const tendered = parseFloat(document.getElementById('checkoutCashTendered')?.value || '0') || 0;
  const diff = Math.max(0, tendered - due);
  const changeEl = document.getElementById('checkoutCashChange');
  if (changeEl) {
    changeEl.textContent = tendered < due
      ? `Short by ${formatMoney(due - tendered, 2)}`
      : formatMoney(diff, 2);
  }
}

async function confirmCheckoutPayment() {
  if (!activeCheckoutBillId) return;
  const bill = globalBills.find((b) => b.id === activeCheckoutBillId);
  const submitBtn = document.getElementById('checkoutSubmitBtn');

  let methodLabel = 'UPI QR';
  let ref = document.getElementById('checkoutUpiRef')?.value?.trim() || `UPI-${Date.now().toString().slice(-6)}`;

  if (activeCheckoutMethod === 'CARD') {
    const num = (document.getElementById('checkoutCardNum')?.value || '').replace(/\s/g, '');
    const exp = (document.getElementById('checkoutCardExp')?.value || '').trim();
    const cvv = (document.getElementById('checkoutCardCvv')?.value || '').trim();
    if (num.length < 12 || !exp || cvv.length < 3) {
      showToast('Enter valid card number, expiry, and CVV (or click Auto-Fill Demo Card).', 'error');
      return;
    }
    methodLabel = `Card (•••• ${num.slice(-4)})`;
    ref = `CARD-${Math.floor(100000 + Math.random() * 900000)}`;
  } else if (activeCheckoutMethod === 'NETBANKING') {
    const bank = document.getElementById('checkoutBankSelect')?.value || 'NetBanking';
    methodLabel = `NetBanking (${bank})`;
    ref = document.getElementById('checkoutBankRef')?.value?.trim() || `NEFT-${Math.floor(100000 + Math.random() * 900000)}`;
  } else if (activeCheckoutMethod === 'CASH_TPA') {
    const ch = document.getElementById('checkoutCounterType')?.value || 'Cash Counter';
    const due = Number(bill?.totalAmount || 0);
    const tendered = parseFloat(document.getElementById('checkoutCashTendered')?.value || '0') || 0;
    if (ch.includes('Cash') && tendered < due) {
      showToast(`Amount tendered (₹${tendered.toFixed(2)}) is less than invoice total (₹${due.toFixed(2)}).`, 'error');
      return;
    }
    methodLabel = ch;
    ref = `RCPT-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Verifying & Settling Payment...';
  }

  try {
    const res = await fetch('/api/bills/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: activeCheckoutBillId,
        paymentMethod: methodLabel,
        transactionRef: ref
      }),
    });
    const result = await res.json();
    if (result.success) {
      const settledId = activeCheckoutBillId;
      closePaymentCheckoutModal();
      showToast(`Payment verified via ${methodLabel} (${ref}) — Invoice ${settledId} settled!`);
      await loadBillsData();
      loadStats();
      openInvoicePrintModal(settledId);
    } else {
      showToast('Payment could not be completed.', 'error');
    }
  } catch (err) {
    showToast('Failed to settle bill: ' + err, 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function submitNewBill(e) {
  e.preventDefault();
  const payload = {
    patientName: document.getElementById('billPatientName').value,
    doctorName: document.getElementById('billDoctorName').value,
    ward: document.getElementById('billWard').value,
    daysStayed: document.getElementById('billDays').value,
    bedRate: document.getElementById('billBedRate').value,
    doctorFee: document.getElementById('billDocFee').value,
    medicineCharges: document.getElementById('billMedCharges').value,
    labCharges: document.getElementById('billLabCharges').value,
    paymentStatus: document.getElementById('billPaymentStatus').value,
    discountScheme: document.getElementById('billDiscountSelect')?.value || 'NONE',
  };

  try {
    const res = await fetch('/api/bills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const bill = await res.json();
    showToast(`Invoice ${bill.id} generated for ${bill.patientName}`);
    document.getElementById('billingForm').reset();
    updateLiveBillCalc();
    loadBillsData();
    loadStats();
    openInvoicePrintModal(bill.id);
  } catch (err) {
    showToast('Failed to create invoice: ' + err, 'error');
  }
}

let activePrintBillId = null;

function openInvoicePrintModal(billId) {
  const bill = globalBills.find((b) => b.id === billId);
  if (!bill) return;
  activePrintBillId = bill.id;
  applyWhiteLabelToPrintables();

  document.getElementById('invoicePrintId').textContent = bill.id;
  document.getElementById('invoicePrintDate').textContent = bill.date;
  document.getElementById('invoicePrintPatient').textContent = bill.patientName;
  document.getElementById('invoicePrintDoctor').textContent = bill.doctorName;
  document.getElementById('invoicePrintWard').textContent = `${bill.ward} (${formatDaysLabel(bill.daysStayed)})`;

  document.getElementById('invoicePrintRoom').textContent = formatMoney(bill.bedCharges, 2);
  document.getElementById('invoicePrintDoc').textContent = formatMoney(bill.doctorFee, 2);
  document.getElementById('invoicePrintMed').textContent = formatMoney(bill.medicineCharges, 2);
  document.getElementById('invoicePrintLab').textContent = formatMoney(bill.labCharges, 2);

  document.getElementById('invoicePrintSubtotal').textContent = formatMoney(bill.subtotal, 2);
  const schemeEl = document.getElementById('invoicePrintScheme');
  const discEl = document.getElementById('invoicePrintDiscount');
  if (schemeEl) schemeEl.textContent = bill.discountScheme || 'NONE';
  if (discEl) discEl.textContent = '-' + formatMoney(bill.discountAmount || 0, 2);
  document.getElementById('invoicePrintTax').textContent = formatMoney(bill.tax, 2);
  document.getElementById('invoicePrintTotal').textContent = formatMoney(bill.totalAmount, 2);

  const statusBadge = document.getElementById('invoicePrintStatus');
  if (statusBadge) {
    statusBadge.textContent = bill.paymentStatus;
    statusBadge.className = bill.paymentStatus === 'PAID'
      ? 'px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800'
      : 'px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800';
  }

  const payMetaEl = document.getElementById('invoicePrintPaymentMeta');
  if (payMetaEl) {
    if (bill.paymentStatus === 'PAID' && (bill.paymentMethod || bill.transactionRef)) {
      payMetaEl.textContent = `Paid via ${bill.paymentMethod || 'Counter'}${bill.transactionRef ? ' (' + bill.transactionRef + ')' : ''}`;
      payMetaEl.classList.remove('hidden');
    } else {
      payMetaEl.classList.add('hidden');
    }
  }

  const printPayBtn = document.getElementById('invoicePrintPayBtn');
  if (printPayBtn) {
    printPayBtn.classList.toggle('hidden', bill.paymentStatus === 'PAID');
  }

  document.getElementById('invoicePrintModal').classList.remove('hidden');
}

// -------------------------------------------------------------
// DIAGNOSTIC LABS & PANIC VALUE PATHOLOGY
// -------------------------------------------------------------
const LAB_PRESETS = {
  troponin: {
    type: 'Cardiac Marker Panel',
    param: 'High-Sensitivity Troponin-I',
    val: 0.28,
    unit: 'ng/mL',
    ref: '< 0.04 ng/mL',
    min: 0.0,
    max: 0.04,
    panic: 0.1,
    notes: 'Critical myocardial necrosis detected. Acute coronary syndrome / STEMI confirmation.',
  },
  platelets: {
    type: 'Complete Blood Count (CBC)',
    param: 'Platelet Count',
    val: 24000,
    unit: '/mcL',
    ref: '150,000 - 450,000 /mcL',
    min: 150000,
    max: 450000,
    panic: 30000,
    notes: 'Severe thrombocytopenia detected. Bleeding risk acute; platelet transfusion indicated.',
  },
  abg: {
    type: 'Arterial Blood Gas (ABG)',
    param: 'Arterial PaO2',
    val: 54.0,
    unit: 'mmHg',
    ref: '75 - 100 mmHg',
    min: 75.0,
    max: 100.0,
    panic: 60.0,
    notes: 'Severe acute hypoxemia. High-flow oxygen or non-invasive ventilatory support indicated.',
  },
  potassium: {
    type: 'Renal Function Panel',
    param: 'Serum Potassium (K+)',
    val: 6.4,
    unit: 'mEq/L',
    ref: '3.5 - 5.0 mEq/L',
    min: 3.5,
    max: 5.0,
    panic: 6.2,
    notes: 'Critical hyperkalemia. Arrhythmia risk; calcium gluconate and insulin-dextrose protocol ready.',
  },
  crp: {
    type: 'Inflammatory Serology',
    param: 'C-Reactive Protein (CRP)',
    val: 28.5,
    unit: 'mg/L',
    ref: '< 5.0 mg/L',
    min: 0.0,
    max: 5.0,
    panic: 100.0,
    notes: 'Elevated acute phase reactant consistent with active systemic inflammatory response.',
  },
};

function onLabPresetChange() {
  const key = document.getElementById('labPresetSelect')?.value;
  const p = LAB_PRESETS[key];
  if (!p) return;

  document.getElementById('labTestType').value = p.type;
  document.getElementById('labParam').value = p.param;
  document.getElementById('labValue').value = p.val;
  document.getElementById('labUnit').value = p.unit;
  document.getElementById('labRef').value = p.ref;
  document.getElementById('labMin').value = p.min;
  document.getElementById('labMax').value = p.max;
  document.getElementById('labPanic').value = p.panic;
  document.getElementById('labNotes').value = p.notes;
}

async function loadLabsData() {
  try {
    const res = await fetch('/api/labs');
    globalLabReports = await res.json();

    const tbody = document.getElementById('labsTableBody');
    if (!tbody) return;

    if (!globalLabReports.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">No laboratory investigations recorded yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = globalLabReports
      .map((l) => {
        let badge = 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
        if (l.status === 'PANIC_VALUE') {
          badge = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 border border-rose-300 dark:border-rose-800 font-bold animate-pulse';
        } else if (l.status === 'ELEVATED' || l.status === 'LOW') {
          badge = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-300 dark:border-amber-800';
        } else if (l.status === 'NORMAL') {
          badge = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800';
        }

        return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-xs text-cyan-600 dark:text-cyan-400">${escapeHtml(l.id)}</td>
          <td class="p-3 font-semibold text-slate-900 dark:text-white">
            ${escapeHtml(l.patientName)}
            <span class="block text-[10px] text-slate-500 font-normal">Ordering: ${escapeHtml(l.doctorName)}</span>
          </td>
          <td class="p-3 text-xs text-slate-800 dark:text-slate-200">
            <span class="font-bold">${escapeHtml(l.testParameter)}</span>
            <span class="block text-[10px] text-slate-500">${escapeHtml(l.testType)}</span>
          </td>
          <td class="p-3 font-mono font-bold text-sm text-slate-900 dark:text-white">
            ${escapeHtml(l.measuredValue)} <span class="text-xs font-normal text-slate-500">${escapeHtml(l.unit)}</span>
          </td>
          <td class="p-3 font-mono text-xs text-slate-600 dark:text-slate-400">${escapeHtml(l.referenceRange)}</td>
          <td class="p-3"><span class="px-2.5 py-0.5 rounded text-[10px] ${badge}">${escapeHtml(l.status)}</span></td>
          <td class="p-3 text-right">
            <button onclick="openLabPrintModal('${escapeHtml(l.id)}')" class="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-[11px] rounded-lg shadow transition">
              🖨️ View & Print
            </button>
          </td>
        </tr>
      `;
      })
      .join('');
  } catch (err) {
    console.error('Error fetching labs:', err);
  }
}

async function submitNewLabTest(e) {
  e.preventDefault();
  const payload = {
    patientName: document.getElementById('labPatientName').value,
    doctorName: document.getElementById('labDoctorName').value,
    testType: document.getElementById('labTestType').value,
    testParameter: document.getElementById('labParam').value,
    measuredValue: document.getElementById('labValue').value,
    unit: document.getElementById('labUnit').value,
    referenceRange: document.getElementById('labRef').value,
    minNormal: document.getElementById('labMin').value,
    maxNormal: document.getElementById('labMax').value,
    panicThreshold: document.getElementById('labPanic').value,
    clinicalNotes: document.getElementById('labNotes').value,
  };

  try {
    const res = await fetch('/api/labs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const report = await res.json();
    showToast(`Lab report ${report.id} created: ${report.testParameter} (${report.status})`);
    document.getElementById('labForm').reset();
    onLabPresetChange();
    loadLabsData();
    loadStats();
    openLabPrintModal(report.id);
  } catch (err) {
    showToast('Failed to submit lab test: ' + err, 'error');
  }
}

function applyLabPreset() {
  onLabPresetChange();
}

function submitLabReport(e) {
  return submitNewLabTest(e);
}

function openLabPrintModal(labId) {
  const report = globalLabReports.find((r) => r.id === labId);
  if (!report) return;
  applyWhiteLabelToPrintables();

  document.getElementById('labPrintId').textContent = report.id;
  document.getElementById('labPrintDate').textContent = report.date;
  document.getElementById('labPrintPatient').textContent = report.patientName;
  document.getElementById('labPrintDoctor').textContent = report.doctorName;
  document.getElementById('labPrintTestType').textContent = report.testType;
  document.getElementById('labPrintParam').textContent = report.testParameter;
  document.getElementById('labPrintValue').textContent = `${report.measuredValue} ${report.unit}`;
  document.getElementById('labPrintRef').textContent = report.referenceRange;
  document.getElementById('labPrintNotes').textContent = report.clinicalNotes;

  const statusEl = document.getElementById('labPrintStatus');
  if (statusEl) {
    statusEl.textContent = report.status;
    if (report.isCritical || report.status === 'PANIC_VALUE') {
      statusEl.className = 'font-bold px-2 py-0.5 rounded text-[11px] bg-rose-100 text-rose-800 ml-1';
    } else if (report.status === 'NORMAL') {
      statusEl.className = 'font-bold px-2 py-0.5 rounded text-[11px] bg-emerald-100 text-emerald-800 ml-1';
    } else {
      statusEl.className = 'font-bold px-2 py-0.5 rounded text-[11px] bg-amber-100 text-amber-800 ml-1';
    }
  }

  document.getElementById('labPrintModal').classList.remove('hidden');
}

// -------------------------------------------------------------
// INPATIENT DISCHARGE SUMMARIES & CARE PLANS
// -------------------------------------------------------------
const DISCHARGE_PRESETS = {
  pci: {
    patientName: 'Rohan Mehta',
    age: 58,
    gender: 'Male',
    doctorName: 'Dr. Rajesh Sharma',
    department: 'Cardiology & Critical Care',
    admissionDate: '2026-11-18',
    dischargeDate: '2026-11-22',
    admDiag: 'Acute ST-Elevation Myocardial Infarction (Anterior STEMI)',
    disDiag: 'Post-Primary PCI to LAD with Drug-Eluting Stent (DES), Resolving LV Dysfunction',
    course: 'Presented via ED in cardiogenic crisis. Emergency angiography showed 95% proximal LAD stenosis. Successful primary angioplasty performed with 3.0 x 18 mm Everolimus-eluting stent. Post-procedure TIMI-3 flow achieved. Monitored in CCU for 72 hrs. Hemodynamically stable, pain-free, ambulating comfortably.',
    vitals: 'BP: 118/76 mmHg | HR: 68 bpm (Sinus) | SpO2: 99% (RA) | Temp: 98.4°F',
    condition: 'Clinically Stable & Ambulatory',
    meds: `1. Tab. Aspirin 75mg - 1 tab Once Daily after breakfast (Indefinite)
2. Tab. Ticagrelor 90mg - 1 tab Twice Daily (12 Months)
3. Tab. Atorvastatin 80mg - 1 tab at Bedtime (High-Intensity)
4. Tab. Metoprolol Succinate 25mg - 1 tab Once Daily morning
5. Tab. Ramipril 2.5mg - 1 tab Once Daily evening`,
    diet: 'Low-sodium (<2g/day), diabetic cardiac diet. Fluid limit 1.8L/24hr. No smoking/alcohol. Daily light walking.',
    followDate: '2026-12-02',
    followDoc: 'Dr. Rajesh Sharma (Cardiology OPD - Room 204)',
    warnings: 'CRITICAL RED FLAGS: Return to Emergency immediately if acute chest heaviness, radiation to jaw/left arm, sudden dyspnea, presyncope, or access site bleeding occurs.',
  },
  surgery: {
    patientName: 'Sneha Kapoor',
    age: 27,
    gender: 'Female',
    doctorName: 'Dr. Vikram Seth',
    department: 'General & Laparoscopic Surgery',
    admissionDate: '2026-11-19',
    dischargeDate: '2026-11-22',
    admDiag: 'Acute Suppurative Appendicitis with localized peritonitis',
    disDiag: 'Status Post-Emergency Laparoscopic Appendectomy (Uncomplicated)',
    course: 'Presented with severe right iliac fossa rebound pain. Emergency 3-port laparoscopic appendectomy performed under general anesthesia. Non-perforated suppurative appendix successfully excised. Minimal blood loss. Tolerating normal oral diet, fully mobile, passing flatus.',
    vitals: 'BP: 112/74 mmHg | HR: 74 bpm | SpO2: 99% | Temp: 98.6°F',
    condition: 'Satisfactory / Fully Ambulatory / Afebrile',
    meds: `1. Tab. Amoxicillin-Clavulanate 625mg - 1 tab Twice Daily (5 Days)
2. Tab. Paracetamol 650mg - 1 tab SOS for wound pain (Max 3/day)
3. Tab. Pantoprazole 40mg - 1 tab Once Daily before breakfast (7 Days)
4. Syrup Lactulose 15ml - 1 spoon at bedtime as needed`,
    diet: 'High-protein, high-fiber, light non-greasy home diet. Generous oral fluids. Avoid lifting heavy weights (>5kg) for 3 weeks.',
    followDate: '2026-11-29',
    followDoc: 'Dr. Vikram Seth (Surgical OPD - Room 108)',
    warnings: 'CRITICAL RED FLAGS: Return to Emergency if high fever (>101°F), severe abdominal rigidity, vomiting, or port site discharge/redness appears.',
  },
  pneumonia: {
    patientName: 'Suman Lata',
    age: 64,
    gender: 'Female',
    doctorName: 'Dr. Priya Nair',
    department: 'Pulmonology & Respiratory Care',
    admissionDate: '2026-11-17',
    dischargeDate: '2026-11-22',
    admDiag: 'Severe Community-Acquired Pneumonia with Acute Hypoxemic Respiratory Failure',
    disDiag: 'Resolving Lobar Pneumonia, De-escalated Oxygen Requirement, Hemodynamically Stable',
    course: 'Presented in severe respiratory distress (SpO2 84% on air). High-flow nasal cannula support initiated in ICU. Empirical IV Meropenem and Clarithromycin administered. Sputum culture revealed Streptococcus pneumoniae. Marked clinical radiological resolution on Day 4. Successfully weaned to room air.',
    vitals: 'BP: 124/80 mmHg | HR: 78 bpm | SpO2: 97% on Room Air | Temp: 98.2°F',
    condition: 'Clinically Stable & Ambulatory',
    meds: `1. Tab. Cefuroxime Axetil 500mg - 1 tab Twice Daily after food (5 Days)
2. Tab. Azithromycin 500mg - 1 tab Once Daily for 3 more days
3. Inhaler Budesonide-Formoterol 200/6 - 2 puffs Twice Daily with spacer
4. Tab. Montelukast 10mg - 1 tab at night`,
    diet: 'Warm fluids, nutrient-dense home food, steam inhalation twice daily, incentive spirometry exercises 10 times every 2 hours.',
    followDate: '2026-12-01',
    followDoc: 'Dr. Priya Nair (Chest Clinic OPD - Room 302)',
    warnings: 'CRITICAL RED FLAGS: Seek emergency care if recurrent breathing difficulty, SpO2 < 93%, high fever with chills, or hemoptysis (blood in cough) develops.',
  },
};

function onDischargePresetChange() {
  const key = document.getElementById('dsPresetSelect')?.value;
  const p = DISCHARGE_PRESETS[key];
  if (!p) return;

  document.getElementById('dsPatName').value = p.patientName;
  document.getElementById('dsPatAge').value = p.age;
  document.getElementById('dsPatGender').value = p.gender;
  document.getElementById('dsDocName').value = p.doctorName;
  document.getElementById('dsDept').value = p.department;
  document.getElementById('dsAdmDate').value = p.admissionDate;
  document.getElementById('dsDisDate').value = p.dischargeDate;
  document.getElementById('dsAdmDiag').value = p.admDiag;
  document.getElementById('dsDisDiag').value = p.disDiag;
  document.getElementById('dsCourse').value = p.course;
  document.getElementById('dsVitals').value = p.vitals;
  document.getElementById('dsCondition').value = p.condition;
  document.getElementById('dsMeds').value = p.meds;
  document.getElementById('dsDiet').value = p.diet;
  document.getElementById('dsFollowDate').value = p.followDate;
  document.getElementById('dsFollowDoc').value = p.followDoc;
  document.getElementById('dsWarnings').value = p.warnings;
}

async function loadDischargesData() {
  try {
    const res = await fetch('/api/discharges');
    globalDischarges = await res.json();

    const tbody = document.getElementById('dischargesTableBody');
    if (!tbody) return;

    if (!globalDischarges.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">No discharge summaries recorded yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = globalDischarges
      .map(
        (d) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">${d.id}</td>
          <td class="p-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            ${d.patientName}
            <span class="block text-[10px] text-slate-500 font-normal">${d.age}Y / ${d.gender}</span>
          </td>
          <td class="p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
            <span>Adm: ${d.admissionDate}</span>
            <span class="block text-emerald-600 dark:text-emerald-400 font-semibold">Dis: ${d.dischargeDate}</span>
          </td>
          <td class="p-3 max-w-xs truncate text-slate-700 dark:text-slate-200" title="${d.dischargeDiagnosis}">
            ${d.dischargeDiagnosis}
          </td>
          <td class="p-3 whitespace-nowrap">
            <span class="inline-block whitespace-nowrap px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
              ${d.dischargeCondition}
            </span>
          </td>
          <td class="p-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
            ${d.treatingDoctor}
            <span class="block text-[10px] text-slate-500">${d.department}</span>
          </td>
          <td class="p-3 text-right whitespace-nowrap">
            <button onclick="openDischargePrintModal('${d.id}')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow transition whitespace-nowrap">
              🖨️ View & Print
            </button>
          </td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    console.error('Error fetching discharges:', err);
  }
}

async function submitNewDischarge(e) {
  e.preventDefault();
  const payload = {
    patientName: document.getElementById('dsPatName').value,
    age: document.getElementById('dsPatAge').value,
    gender: document.getElementById('dsPatGender').value,
    doctorName: document.getElementById('dsDocName').value,
    department: document.getElementById('dsDept').value,
    admissionDate: document.getElementById('dsAdmDate').value,
    dischargeDate: document.getElementById('dsDisDate').value,
    admissionDiagnosis: document.getElementById('dsAdmDiag').value,
    dischargeDiagnosis: document.getElementById('dsDisDiag').value,
    clinicalCourse: document.getElementById('dsCourse').value,
    dischargeVitals: document.getElementById('dsVitals').value,
    dischargeCondition: document.getElementById('dsCondition').value,
    medications: document.getElementById('dsMeds').value,
    dietInstructions: document.getElementById('dsDiet').value,
    followUpDate: document.getElementById('dsFollowDate').value,
    followUpDoctor: document.getElementById('dsFollowDoc').value,
    warningFlags: document.getElementById('dsWarnings').value,
  };

  try {
    const res = await fetch('/api/discharges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const ds = await res.json();
    showToast(`Official discharge certificate ${ds.id} issued for ${ds.patientName}`);
    const dsForm = document.getElementById('dsForm');
    if (dsForm) dsForm.reset();
    loadDischargesData();
    loadStats();
    loadBedsData();
    loadPatientsData();
    openDischargePrintModal(ds.id);
  } catch (err) {
    showToast('Failed to issue discharge summary: ' + err, 'error');
  }
}

function applyDischargePreset() {
  onDischargePresetChange();
}

function submitDischargeSummary(e) {
  return submitNewDischarge(e);
}

function openDischargePrintModal(dsId) {
  const d = globalDischarges.find((item) => item.id === dsId);
  if (!d) return;
  applyWhiteLabelToPrintables();

  const setSafeText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value ?? '--';
  };

  setSafeText('dpCertId', d.id);
  setSafeText('dpIssuedDate', d.dischargeDate);
  setSafeText('dpPatientName', d.patientName);
  setSafeText('dpAgeGender', `${d.age} Yrs / ${d.gender}`);
  setSafeText('dpDoctor', d.treatingDoctor);
  setSafeText('dpDept', d.department);
  setSafeText('dpAdmissionDate', d.admissionDate);
  setSafeText('dpDischargeDate', d.dischargeDate);

  let stayDays = '3';
  try {
    const a = new Date(d.admissionDate);
    const b = new Date(d.dischargeDate);
    const diff = Math.max(1, Math.round((b - a) / (1000 * 60 * 60 * 24)));
    stayDays = isNaN(diff) ? '3' : String(diff);
  } catch (e) {}
  setSafeText('dpStayDays', stayDays);

  setSafeText('dpAdmDiag', d.admissionDiagnosis);
  setSafeText('dpDisDiag', d.dischargeDiagnosis);
  setSafeText('dpCourse', d.clinicalCourse);
  setSafeText('dpVitals', d.dischargeVitals);
  setSafeText('dpCondition', d.dischargeCondition);
  setSafeText('dpMedications', d.medications);
  setSafeText('dpDiet', d.dietInstructions);
  setSafeText('dpFollowUp', `${d.followUpDate} with ${d.followUpDoctor}`);
  setSafeText('dpWarnings', d.warningFlags);
  setSafeText('dpSignDoc', d.treatingDoctor);

  const modal = document.getElementById('dischargePrintModal');
  if (modal) modal.classList.remove('hidden');
}

// -------------------------------------------------------------
// ADVANCED PATIENT MANAGEMENT (SEARCH, FILTER, SORT, CRUD, EMR)
// -------------------------------------------------------------
async function loadPatientsData() {
  try {
    const res = await fetch('/api/patients');
    globalPatients = await res.json();
    applyPatientFilters();
    populateDoctorFilterDropdown();
    populatePatientsDatalist();
  } catch (err) {
    console.error('Error fetching patients:', err);
  }
}

function onPatientSearchInput(val) {
  patientSearchQuery = (val || '').trim().toLowerCase();
  applyPatientFilters();
}

function onPatientFilterChange() {
  patientDeptFilter = document.getElementById('patientDeptSelect')?.value || 'ALL';
  patientStatusFilter = document.getElementById('patientStatusSelect')?.value || 'ALL';
  patientDoctorFilter = document.getElementById('patientDoctorSelect')?.value || 'ALL';
  applyPatientFilters();
}

function sortPatients(field) {
  if (patientSortField === field) {
    patientSortAsc = !patientSortAsc;
  } else {
    patientSortField = field;
    patientSortAsc = true;
  }
  applyPatientFilters();
}

function populateDoctorFilterDropdown() {
  const sel = document.getElementById('patientDoctorSelect');
  if (!sel) return;
  const current = sel.value || 'ALL';
  const docs = [...new Set([
    ...globalDoctors.map((d) => d.name),
    ...globalPatients.map((p) => p.assignedDoctor)
  ].filter(Boolean))].sort();
  sel.innerHTML = `<option value="ALL">All Doctors</option>` +
    docs.map((doc) => `<option value="${escapeHtml(doc)}">${escapeHtml(doc)}</option>`).join('');
  sel.value = docs.includes(current) ? current : 'ALL';
  patientDoctorFilter = sel.value;
}

function applyPatientFilters() {
  let list = [...globalPatients];

  // 1. Text Search Filter
  if (patientSearchQuery) {
    list = list.filter((p) =>
      (p.name && p.name.toLowerCase().includes(patientSearchQuery)) ||
      (p.id && p.id.toLowerCase().includes(patientSearchQuery)) ||
      (p.phone && p.phone.toLowerCase().includes(patientSearchQuery)) ||
      (p.condition && p.condition.toLowerCase().includes(patientSearchQuery)) ||
      (p.department && p.department.toLowerCase().includes(patientSearchQuery)) ||
      (p.assignedDoctor && p.assignedDoctor.toLowerCase().includes(patientSearchQuery))
    );
  }

  // 2. Department Filter
  if (patientDeptFilter !== 'ALL') {
    list = list.filter((p) => p.department && p.department.toLowerCase().includes(patientDeptFilter.toLowerCase()));
  }

  // 3. Status Filter
  if (patientStatusFilter !== 'ALL') {
    list = list.filter((p) => p.status && p.status.toUpperCase() === patientStatusFilter.toUpperCase());
  }

  // 4. Doctor Filter
  if (patientDoctorFilter !== 'ALL') {
    list = list.filter((p) => p.assignedDoctor === patientDoctorFilter);
  }

  // 5. Sorting
  list.sort((a, b) => {
    let valA = a[patientSortField] || '';
    let valB = b[patientSortField] || '';
    if (typeof valA === 'string') valA = valA.toLowerCase();
    if (typeof valB === 'string') valB = valB.toLowerCase();
    if (valA < valB) return patientSortAsc ? -1 : 1;
    if (valA > valB) return patientSortAsc ? 1 : -1;
    return 0;
  });

  renderPatientsTable(list);
  updatePatientCountInfo(list.length, globalPatients.length);
}

function renderPatientsTable(patients) {
  const tbody = document.getElementById('patientsTableBody');
  if (!tbody) return;

  if (!patients.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="p-8 text-center text-slate-500">
          <div class="text-3xl mb-1">🔍</div>
          <p class="font-medium text-sm">No patients match the selected filter criteria.</p>
          <button onclick="resetPatientFilters()" class="mt-2 text-xs text-cyan-600 dark:text-cyan-400 hover:underline">Reset all filters</button>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = patients
    .map((p) => {
      let statusBadge = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
      if (p.status === 'ADMITTED') {
        statusBadge = 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400 border border-blue-300 dark:border-blue-800';
      } else if (p.status === 'UNDER_TREATMENT') {
        statusBadge = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-300 dark:border-amber-800';
      } else if (p.status === 'DISCHARGED') {
        statusBadge = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800';
      } else if (p.status === 'ACTIVE') {
        statusBadge = 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-400 border border-teal-300 dark:border-teal-800';
      }

      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-xs text-cyan-600 dark:text-cyan-400">${escapeHtml(p.id)}</td>
          <td class="p-3">
            <span class="font-semibold text-slate-900 dark:text-white block">${escapeHtml(p.name)}</span>
            <span class="text-[11px] text-slate-500 font-mono">${escapeHtml(p.phone || 'N/A')}</span>
          </td>
          <td class="p-3 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
            ${p.age} Yrs / ${escapeHtml(p.gender)}
          </td>
          <td class="p-3 text-xs">
            <span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-amber-600 dark:text-amber-400 font-semibold">
              ${escapeHtml(p.bloodGroup)}
            </span>
          </td>
          <td class="p-3 text-xs">
            <span class="font-medium text-slate-800 dark:text-slate-200 block">${escapeHtml(p.department || 'General Medicine')}</span>
            <span class="text-[11px] text-slate-500">${escapeHtml(p.assignedDoctor || 'On Duty')}</span>
          </td>
          <td class="p-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate" title="${escapeHtml(p.condition)}">
            ${escapeHtml(p.condition)}
          </td>
          <td class="p-3 text-xs font-mono">
            ${
              p.bedId
                ? `<span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold">${escapeHtml(p.bedId)}</span>`
                : '<span class="text-slate-400">Outpatient</span>'
            }
          </td>
          <td class="p-3">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusBadge}">
              ${escapeHtml(p.status)}
            </span>
          </td>
          <td class="p-3 text-right whitespace-nowrap space-x-1">
            <button onclick="openPatientChartModal('${escapeHtml(p.id)}')" title="View Patient Full EMR Chart" class="px-2 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-medium transition shadow-sm">
              👁️ Chart
            </button>
            <button onclick="openEditPatientModal('${escapeHtml(p.id)}')" title="Edit Patient Details" class="px-2 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-lg text-xs font-medium transition">
              ✏️
            </button>
            <button onclick="deletePatient('${escapeHtml(p.id)}')" title="Delete Patient Record" class="px-2 py-1 bg-rose-500/10 hover:bg-rose-500 text-rose-600 hover:text-white rounded-lg text-xs font-medium transition">
              🗑️
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function updatePatientCountInfo(filteredCount, totalCount) {
  const info = document.getElementById('patientPaginationInfo');
  if (!info) return;
  if (filteredCount === 0) {
    info.textContent = 'Showing 0 patients';
  } else if (filteredCount === totalCount) {
    info.textContent = `Showing all ${totalCount} patients`;
  } else {
    info.textContent = `Showing ${filteredCount} of ${totalCount} patients`;
  }
}

function resetPatientFilters() {
  patientSearchQuery = '';
  patientDeptFilter = 'ALL';
  patientStatusFilter = 'ALL';
  patientDoctorFilter = 'ALL';
  const sInput = document.getElementById('patientSearchInput');
  const dSel = document.getElementById('patientDeptSelect');
  const stSel = document.getElementById('patientStatusSelect');
  const docSel = document.getElementById('patientDoctorSelect');
  if (sInput) sInput.value = '';
  if (dSel) dSel.value = 'ALL';
  if (stSel) stSel.value = 'ALL';
  if (docSel) docSel.value = 'ALL';
  applyPatientFilters();
}

// -------------------------------------------------------------
// PATIENT EMR PROFILE & CHART MODAL
// -------------------------------------------------------------
function openPatientChartModal(patientId) {
  const p = globalPatients.find((item) => item.id === patientId);
  if (!p) return;

  document.getElementById('emrPatientId').textContent = p.id;
  document.getElementById('emrPatientName').textContent = p.name;
  document.getElementById('emrAgeGender').textContent = `${p.age} Yrs / ${p.gender}`;
  document.getElementById('emrBloodGroup').textContent = p.bloodGroup;
  document.getElementById('emrPhone').textContent = p.phone || 'N/A';
  document.getElementById('emrDept').textContent = p.department || 'General Medicine';
  document.getElementById('emrDoctor').textContent = p.assignedDoctor || 'On Duty';
  document.getElementById('emrBed').textContent = p.bedId || 'Outpatient (No bed)';
  document.getElementById('emrAdmissionDate').textContent = p.admissionDate || 'N/A';
  document.getElementById('emrCondition').textContent = p.condition;
  document.getElementById('emrHistory').textContent = p.medicalHistory || 'No prior medical history recorded.';

  const stBadge = document.getElementById('emrStatusBadge');
  if (stBadge) {
    stBadge.textContent = p.status;
    stBadge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-400 border border-cyan-300 dark:border-cyan-800';
  }

  // Cross-reference Linked Appointments
  const apts = globalAppointments.filter((a) => a.patientName && a.patientName.toLowerCase() === p.name.toLowerCase());
  const aptListEl = document.getElementById('emrAppointmentsList');
  if (aptListEl) {
    if (apts.length) {
      aptListEl.innerHTML = apts
        .map(
          (a) => `
          <div class="p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <div>
              <span class="font-bold text-slate-800 dark:text-white">${escapeHtml(a.date)} at ${escapeHtml(a.time)}</span>
              <p class="text-[11px] text-slate-500">${escapeHtml(a.doctorName)} (${escapeHtml(a.department)})</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">${escapeHtml(a.status)}</span>
          </div>
        `
        )
        .join('');
    } else {
      aptListEl.innerHTML = `<p class="text-xs text-slate-400 italic">No scheduled consultations.</p>`;
    }
  }

  // Cross-reference Linked Pathology Reports
  const labs = globalLabReports.filter((l) => l.patientName && l.patientName.toLowerCase() === p.name.toLowerCase());
  const labListEl = document.getElementById('emrLabsList');
  if (labListEl) {
    if (labs.length) {
      labListEl.innerHTML = labs
        .map(
          (l) => `
          <div class="p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <div>
              <span class="font-bold text-slate-800 dark:text-white">${escapeHtml(l.testParameter)}: ${escapeHtml(l.measuredValue)} ${escapeHtml(l.unit)}</span>
              <p class="text-[11px] text-slate-500">${escapeHtml(l.testType)} | Ref: ${escapeHtml(l.referenceRange)}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${
              l.isCritical ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
            }">${escapeHtml(l.status)}</span>
          </div>
        `
        )
        .join('');
    } else {
      labListEl.innerHTML = `<p class="text-xs text-slate-400 italic">No laboratory investigations recorded.</p>`;
    }
  }

  // Cross-reference Linked Invoices
  const bills = globalBills.filter((b) => b.patientName && b.patientName.toLowerCase() === p.name.toLowerCase());
  const billListEl = document.getElementById('emrBillsList');
  if (billListEl) {
    if (bills.length) {
      billListEl.innerHTML = bills
        .map(
          (b) => `
          <div class="p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
            <div>
              <span class="font-bold text-slate-800 dark:text-white">${escapeHtml(b.id)}: ${formatMoney(b.totalAmount, 2)}</span>
              <p class="text-[11px] text-slate-500">Dated ${escapeHtml(b.date)} | ${escapeHtml(b.ward)}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${
              b.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }">${escapeHtml(b.paymentStatus)}</span>
          </div>
        `
        )
        .join('');
    } else {
      billListEl.innerHTML = `<p class="text-xs text-slate-400 italic">No hospital invoices billed.</p>`;
    }
  }

  document.getElementById('patientChartModal').classList.remove('hidden');
}

function printPatientEmrChart() {
  window.print();
}

// -------------------------------------------------------------
// DEPARTMENT -> SPECIALIST PHYSICIAN AUTOMATIC ROUTING
// -------------------------------------------------------------
function getSpecialistDoctorForDepartment(dept) {
  if (!globalDoctors.length) return null;
  const dLower = (dept || '').trim().toLowerCase();
  if (!dLower) return globalDoctors[0];

  const exact = globalDoctors.find((d) => d.department && d.department.toLowerCase() === dLower);
  if (exact) return exact;

  const partial = globalDoctors.find(
    (d) => d.department && (d.department.toLowerCase().includes(dLower) || dLower.includes(d.department.toLowerCase()))
  );
  if (partial) return partial;

  const deptMap = [
    { match: ['trauma', 'orthoped', 'accident', 'fracture', 'er'], docDept: 'Emergency Medicine' },
    { match: ['surgery', 'gastro', 'abdom', 'appendix'], docDept: 'Gastroenterology' },
    { match: ['general medicine', 'internal', 'renal', 'kidney', 'dialysis'], docDept: 'Nephrology' },
    { match: ['cardio', 'heart', 'chest', 'hypertension'], docDept: 'Cardiology' },
    { match: ['neuro', 'stroke', 'brain'], docDept: 'Neurology' },
    { match: ['pulmo', 'lung', 'asthma', 'respirat'], docDept: 'Pulmonology' }
  ];

  for (const rule of deptMap) {
    if (rule.match.some((kw) => dLower.includes(kw))) {
      const mapped = globalDoctors.find((d) => d.department && d.department.toLowerCase() === rule.docDept.toLowerCase());
      if (mapped) return mapped;
    }
  }
  return globalDoctors[0];
}

function populateDoctorSelectOptions(selectEl, deptToMatch, preferredDocName = null) {
  if (!selectEl || !globalDoctors.length) return;
  const specialist = getSpecialistDoctorForDepartment(deptToMatch);
  const chosenName = preferredDocName || (specialist ? specialist.name : globalDoctors[0].name);

  selectEl.innerHTML = globalDoctors
    .map((d) => {
      const isMatch = specialist && d.name === specialist.name;
      return `<option value="${d.name}">${isMatch ? '★ ' : ''}${d.name} (${d.department} • ${d.availability})</option>`;
    })
    .join('');

  if (globalDoctors.some((d) => d.name === chosenName)) {
    selectEl.value = chosenName;
  } else if (preferredDocName) {
    const extraOpt = document.createElement('option');
    extraOpt.value = preferredDocName;
    extraOpt.textContent = preferredDocName;
    selectEl.appendChild(extraOpt);
    selectEl.value = preferredDocName;
  }
}

function onPatientDeptChanged(deptSelectId, doctorSelectId) {
  const deptVal = document.getElementById(deptSelectId)?.value || 'Cardiology';
  const docSel = document.getElementById(doctorSelectId);
  const specialist = getSpecialistDoctorForDepartment(deptVal);
  populateDoctorSelectOptions(docSel, deptVal, specialist ? specialist.name : null);
}

// -------------------------------------------------------------
// EDIT PATIENT MODAL
// -------------------------------------------------------------
async function openEditPatientModal(patientId) {
  const p = globalPatients.find((item) => item.id === patientId);
  if (!p) return;
  if (!globalDoctors.length) {
    await loadDoctorsAndAppointments();
  }
  if (!globalBeds.length) {
    await loadBedsData();
  }

  document.getElementById('editPatId').value = p.id;
  document.getElementById('editPatName').value = p.name;
  document.getElementById('editPatAge').value = p.age;
  document.getElementById('editPatGender').value = p.gender;
  document.getElementById('editPatBlood').value = p.bloodGroup;
  document.getElementById('editPatPhone').value = p.phone || '';

  const deptSel = document.getElementById('editPatDept');
  const patDept = p.department || 'General Medicine';
  if (deptSel) {
    if (![...deptSel.options].some((o) => o.value === patDept)) {
      const opt = document.createElement('option');
      opt.value = patDept;
      opt.textContent = patDept;
      deptSel.appendChild(opt);
    }
    deptSel.value = patDept;
  }

  populateDoctorSelectOptions(document.getElementById('editPatDoctor'), patDept, p.assignedDoctor || null);
  document.getElementById('editPatStatus').value = p.status || 'ACTIVE';
  document.getElementById('editPatCondition').value = p.condition;
  document.getElementById('editPatHistory').value = p.medicalHistory || '';

  const bedSel = document.getElementById('editPatBed');
  if (bedSel) {
    const eligibleBeds = globalBeds.filter((b) => b.id === p.bedId || b.status === 'AVAILABLE');
    bedSel.innerHTML = `<option value="">Outpatient / No Bed Assigned</option>` +
      eligibleBeds.map((b) => {
        const tag = b.id === p.bedId ? `${b.ward} Ward (Current Bed)` : `${b.ward} Ward — Available`;
        return `<option value="${escapeHtml(b.id)}">${escapeHtml(b.id)} (${tag})</option>`;
      }).join('');
    bedSel.value = p.bedId || '';
  }

  document.getElementById('editPatientModal').classList.remove('hidden');
}

async function submitEditPatient(e) {
  e.preventDefault();
  const payload = {
    id: document.getElementById('editPatId').value,
    name: document.getElementById('editPatName').value,
    age: document.getElementById('editPatAge').value,
    gender: document.getElementById('editPatGender').value,
    bloodGroup: document.getElementById('editPatBlood').value,
    phone: document.getElementById('editPatPhone').value,
    department: document.getElementById('editPatDept').value,
    assignedDoctor: document.getElementById('editPatDoctor').value,
    status: document.getElementById('editPatStatus').value,
    condition: document.getElementById('editPatCondition').value,
    medicalHistory: document.getElementById('editPatHistory').value,
    bedId: document.getElementById('editPatBed').value,
  };

  try {
    const res = await fetch('/api/patients/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(`Patient ${payload.name} (${payload.id}) updated successfully!`);
      document.getElementById('editPatientModal').classList.add('hidden');
      await loadPatientsData();
      await loadBedsData();
      loadStats();
    } else {
      showToast(data.error || 'Error updating patient record', 'error');
    }
  } catch (err) {
    showToast('Failed to update patient: ' + err, 'error');
  }
}

async function deletePatient(patientId) {
  const p = globalPatients.find((item) => item.id === patientId);
  const name = p ? p.name : patientId;

  if (!confirm(`Are you sure you want to permanently delete patient "${name}" (${patientId})?\nAny assigned bed will be marked for sanitization.`)) {
    return;
  }

  try {
    const res = await fetch('/api/patients/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: patientId }),
    });
    const result = await res.json();
    if (result.success) {
      showToast(`Patient ${name} removed from hospital registry`);
      loadPatientsData();
      loadStats();
      loadBedsData();
    }
  } catch (err) {
    showToast('Failed to delete patient: ' + err, 'error');
  }
}

function populatePatientsDatalist() {
  const dl = document.getElementById('registeredPatientsDatalist');
  if (!dl) return;
  dl.innerHTML = globalPatients
    .map((p) => `<option value="${p.name}">${p.id} • ${p.department || 'General'} (${p.status})</option>`)
    .join('');
}

async function openAdmitModal() {
  if (!globalBeds.length) {
    await loadBedsData();
  }
  if (!globalDoctors.length) {
    await loadDoctorsAndAppointments();
  }
  const bedSel = document.getElementById('newPatBed');
  if (bedSel) {
    const availBeds = globalBeds.filter((b) => b.status === 'AVAILABLE');
    bedSel.innerHTML = `<option value="">Outpatient / No Bed Assigned Yet</option>` +
      availBeds.map((b) => `<option value="${b.id}">${b.id} (${b.ward} Ward - Available)</option>`).join('');
  }
  onPatientDeptChanged('newPatDept', 'newPatDoctor');
  document.getElementById('admitModal').classList.remove('hidden');
}

async function submitNewPatient(e) {
  e.preventDefault();
  const bedId = document.getElementById('newPatBed')?.value || '';
  const payload = {
    name: document.getElementById('newPatName').value,
    age: document.getElementById('newPatAge').value,
    gender: document.getElementById('newPatGender').value,
    bloodGroup: document.getElementById('newPatBlood').value,
    phone: document.getElementById('newPatPhone').value,
    department: document.getElementById('newPatDept')?.value || 'General Medicine',
    assignedDoctor: document.getElementById('newPatDoctor')?.value || 'On-Duty Consultant',
    condition: document.getElementById('newPatCondition').value,
    medicalHistory: document.getElementById('newPatHistory')?.value || 'Clinical admission intake.',
    bedId: bedId,
    status: bedId ? 'ADMITTED' : 'ACTIVE',
  };

  try {
    const res = await fetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const p = await res.json();
    if (!res.ok) {
      showToast(p.error || 'Could not admit patient.', 'error');
      return;
    }
    showToast(bedId ? `Patient ${p.name} admitted to bed ${bedId} (${p.id})` : `Patient ${p.name} registered (${p.id})`);
    document.getElementById('admitModal').classList.add('hidden');
    document.getElementById('admitForm').reset();
    await loadPatientsData();
    await loadBedsData();
    loadStats();
  } catch (err) {
    showToast('Failed to register patient: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// DOCTORS & APPOINTMENTS
// -------------------------------------------------------------
async function loadDoctorsAndAppointments() {
  try {
    const [docRes, aptRes] = await fetchAll(['/api/doctors', '/api/appointments']);
    globalDoctors = docRes;
    globalAppointments = aptRes;

    // Populate Doctors Datalist for autocomplete & Patient filter
    const docListData = document.getElementById('doctorsDatalist');
    if (docListData) {
      docListData.innerHTML = globalDoctors
        .map((d) => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.department)} • ${escapeHtml(d.availability)}</option>`)
        .join('');
    }
    populateDoctorFilterDropdown();

    const availCount = globalDoctors.filter((d) => d.availability === 'Available').length;
    const dutyBadge = document.getElementById('doctorsDutyBadge');
    if (dutyBadge) {
      dutyBadge.textContent = `${availCount} Available • ${globalDoctors.length} Total`;
    }

    // Render Doctors List
    const docListEl = document.getElementById('doctorsList');
    if (docListEl) {
      docListEl.innerHTML = globalDoctors
        .map((d) => {
          const upcomingCount = globalAppointments.filter(
            (a) => a.doctorName === d.name && a.status === 'SCHEDULED'
          ).length;
          return `
        <div class="p-4 rounded-xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
          <div class="flex items-center justify-between gap-2">
            <h4 class="font-bold text-sm text-slate-900 dark:text-white">${escapeHtml(d.name)}</h4>
            <select onchange="updateDoctorStatus('${escapeHtml(d.id)}', this.value)" title="Update Physician Duty Status" class="px-2 py-0.5 rounded text-[10px] font-bold shrink-0 cursor-pointer border ${
              d.availability === 'Available'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                : d.availability === 'In Surgery'
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border-amber-300 dark:border-amber-800'
            }">
              <option value="Available" ${d.availability === 'Available' ? 'selected' : ''}>Available</option>
              <option value="In Surgery" ${d.availability === 'In Surgery' ? 'selected' : ''}>In Surgery</option>
              <option value="On Call" ${d.availability === 'On Call' ? 'selected' : ''}>On Call</option>
            </select>
          </div>
          <p class="text-xs text-cyan-600 dark:text-cyan-400 font-medium mt-0.5">${escapeHtml(d.specialty)} (${escapeHtml(d.department)})</p>
          <div class="mt-2 text-[11px] text-slate-500 space-y-0.5">
            <p>Experience: <strong class="text-slate-700 dark:text-slate-300">${d.experienceYears} Years</strong> | ${escapeHtml(d.roomNumber || 'OPD')}</p>
            <p>Contact: ${escapeHtml(d.phone || '+91 11 4988 0100')}</p>
          </div>
          <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span class="text-[10px] font-semibold ${upcomingCount > 0 ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'}">
              📅 ${upcomingCount} Scheduled Slot${upcomingCount === 1 ? '' : 's'}
            </span>
            <button onclick="openAppointmentModal('${escapeHtml(d.name).replace(/&#39;/g, "\\'")}')" class="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[10px] font-semibold transition shadow-2xs">
              + Schedule Patient
            </button>
          </div>
        </div>
      `;
        })
        .join('');
    }

    // Render Appointments Table
    const aptBody = document.getElementById('appointmentsTableBody');
    if (aptBody) {
      if (!globalAppointments.length) {
        aptBody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">No appointments scheduled.</td></tr>`;
        return;
      }

      aptBody.innerHTML = globalAppointments
        .map(
          (a) => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-xs text-amber-600 dark:text-amber-400">${escapeHtml(a.id)}</td>
          <td class="p-3 font-semibold text-slate-900 dark:text-white">${escapeHtml(a.patientName)}</td>
          <td class="p-3 text-xs text-slate-800 dark:text-slate-200">${escapeHtml(a.doctorName)}</td>
          <td class="p-3 text-xs text-slate-500">${escapeHtml(a.department)}</td>
          <td class="p-3 font-mono text-xs text-slate-700 dark:text-slate-300">${escapeHtml(a.date)} at ${escapeHtml(a.time)}</td>
          <td class="p-3">
            <span class="px-2.5 py-0.5 rounded text-[10px] font-bold ${
              a.status === 'COMPLETED'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                : a.status === 'CANCELLED'
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400'
                : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400'
            }">
              ${escapeHtml(a.status)}
            </span>
          </td>
          <td class="p-3 text-right space-x-1 whitespace-nowrap">
            ${
              a.status === 'SCHEDULED'
                ? `
                <button onclick="updateAppointmentStatus('${escapeHtml(a.id)}', 'COMPLETED')" title="Mark as Completed" class="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow transition">
                  ✓ Done
                </button>
                <button onclick="updateAppointmentStatus('${escapeHtml(a.id)}', 'CANCELLED')" title="Cancel Appointment" class="px-2 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded text-[11px] transition">
                  ✕ Cancel
                </button>
              `
                : `<span class="text-slate-400 text-[10px]">Archived</span>`
            }
          </td>
        </tr>
      `
        )
        .join('');
    }
  } catch (err) {
    console.error('Error fetching doctors/appointments:', err);
  }
}

async function updateDoctorStatus(doctorId, availability) {
  try {
    const res = await fetch('/api/doctors/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: doctorId, availability })
    });
    if (res.ok) {
      const updated = await res.json();
      showToast(`${updated.name} status set to ${updated.availability}`);
      await loadDoctorsAndAppointments();
      loadStats();
    }
  } catch (err) {
    showToast('Failed to update doctor status: ' + err, 'error');
  }
}

async function fetchAll(urls) {
  return Promise.all(
    urls.map((url) =>
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`HTTP error ${r.status}`);
        return r.json();
      })
    )
  );
}

async function updateAppointmentStatus(id, status) {
  try {
    const res = await fetch('/api/appointments/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    const result = await res.json();
    if (result.success) {
      showToast(`Appointment ${id} marked as ${status}`);
      loadDoctorsAndAppointments();
    }
  } catch (err) {
    showToast('Failed to update appointment: ' + err, 'error');
  }
}

async function openAppointmentModal(preselectDoctorName = null, preselectPatientName = null, triageId = null) {
  pendingTriageDoctorLinkId = triageId || null;
  if (!globalDoctors.length || !globalAppointments.length) {
    await loadDoctorsAndAppointments();
  }
  if (!globalPatients.length) {
    await loadPatientsData();
  }

  const dateInput = document.getElementById('aptDate');
  if (dateInput && !dateInput.value) {
    dateInput.value = getLocalDateStr();
  }

  refreshAppointmentAvailability(preselectDoctorName);
  renderAppointmentPatientSuggestions();

  const nameInput = document.getElementById('aptPatientName');
  const patSel = document.getElementById('aptPatientSelect');
  const hintEl = document.getElementById('aptPatientHint');
  if (nameInput) nameInput.value = preselectPatientName || '';
  if (patSel) patSel.value = preselectPatientName || '';
  if (hintEl) hintEl.textContent = preselectPatientName ? 'Linked from Emergency Triage Queue' : '';

  if (preselectPatientName) {
    onAptPatientTyped(preselectPatientName, !preselectDoctorName);
  }

  document.getElementById('aptModal').classList.remove('hidden');
}

function getScheduledAppointmentForPatient(patientName) {
  if (!patientName) return null;
  return globalAppointments.find(
    (a) => a.status === 'SCHEDULED' && a.patientName.toLowerCase() === patientName.trim().toLowerCase()
  );
}

function renderAppointmentPatientSuggestions() {
  const sel = document.getElementById('aptPatientSelect');
  const chipsEl = document.getElementById('aptPatientSuggestions');
  const docVal = document.getElementById('aptDoctorSelect')?.value || '';
  const [selectedDocName, selectedDept] = docVal.split('|');

  if (!globalPatients.length) return;

  const activePatients = globalPatients.filter((p) => p.status !== 'DISCHARGED');
  const dischargedPatients = globalPatients.filter((p) => p.status === 'DISCHARGED');
  const needsConsult = [];
  const others = [];

  activePatients.forEach((p) => {
    const existingApt = getScheduledAppointmentForPatient(p.name);
    const matchesDoctorOrDept =
      (selectedDocName && p.assignedDoctor === selectedDocName) ||
      (selectedDept && p.department && p.department.toLowerCase().includes(selectedDept.toLowerCase().split(' ')[0]));
    if (!existingApt) {
      needsConsult.push({ p, matchesDoctorOrDept, existingApt: null });
    } else {
      others.push({ p, matchesDoctorOrDept, existingApt });
    }
  });

  needsConsult.sort((a, b) => (b.matchesDoctorOrDept ? 1 : 0) - (a.matchesDoctorOrDept ? 1 : 0));

  if (sel) {
    const currentSelVal = sel.value;
    const recOpts = needsConsult
      .map(({ p, matchesDoctorOrDept }) => {
        const tag = matchesDoctorOrDept ? 'Needs This Doctor' : 'Needs Consultation';
        return `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.id)}) — ${escapeHtml(p.department || 'General')} • ${tag}</option>`;
      })
      .join('');
    const otherOpts = others
      .map(({ p, existingApt }) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.id)}) — Scheduled ${escapeHtml(existingApt.date)} @ ${escapeHtml(existingApt.time)}</option>`)
      .join('');
    const disOpts = dischargedPatients
      .map((p) => `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)} (${escapeHtml(p.id)}) — Discharged / Follow-Up</option>`)
      .join('');

    sel.innerHTML =
      `<option value="">-- Choose Registered Patient --</option>` +
      (recOpts ? `<optgroup label="Recommended (Needs Consultation)">${recOpts}</optgroup>` : '') +
      (otherOpts ? `<optgroup label="Already Has Upcoming Appointment">${otherOpts}</optgroup>` : '') +
      (disOpts ? `<optgroup label="Discharged / Follow-Up">${disOpts}</optgroup>` : '');

    if (currentSelVal) sel.value = currentSelVal;
  }

  if (chipsEl) {
    const topChips = needsConsult.slice(0, 5);
    if (!topChips.length) {
      chipsEl.innerHTML = `<span class="text-[11px] text-slate-400">All active patients currently have scheduled slots.</span>`;
    } else {
      chipsEl.innerHTML = topChips
        .map(({ p, matchesDoctorOrDept }) => {
          const highlight = matchesDoctorOrDept
            ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-sky-400';
          return `
            <button type="button" onclick="pickSuggestedAptPatient('${escapeHtml(p.name).replace(/&#39;/g, "\\'")}')" class="px-2 py-1 rounded-lg border text-[11px] font-medium transition ${highlight}" title="Primary Doctor: ${escapeHtml(p.assignedDoctor || 'Any')} • Condition: ${escapeHtml(p.condition)}">
              ${matchesDoctorOrDept ? '★ ' : '+ '}${escapeHtml(p.name)} <span class="text-[10px] opacity-75">(${escapeHtml(p.department || 'General')})</span>
            </button>
          `;
        })
        .join('');
    }
  }
}

function pickSuggestedAptPatient(name) {
  const input = document.getElementById('aptPatientName');
  const sel = document.getElementById('aptPatientSelect');
  if (input) input.value = name;
  if (sel) sel.value = name;
  onAptPatientSelected(name);
}

function onAptPatientSelected(name) {
  const input = document.getElementById('aptPatientName');
  const sel = document.getElementById('aptPatientSelect');
  if (input && name) input.value = name;
  if (sel && name) sel.value = name;
  onAptPatientTyped(name, true);
}

function onAptPatientTyped(name, autoMatchDoctor = true) {
  const hintEl = document.getElementById('aptPatientHint');
  const sel = document.getElementById('aptPatientSelect');
  const patient = globalPatients.find((p) => p.name.toLowerCase() === (name || '').trim().toLowerCase());
  if (!patient) {
    if (sel) sel.value = '';
    if (hintEl) hintEl.textContent = name ? 'Walk-in / New patient entry' : '';
    return;
  }
  if (sel) sel.value = patient.name;

  const deptSpecialist = getSpecialistDoctorForDepartment(patient.department);
  const assignedDoc = patient.assignedDoctor ? globalDoctors.find((d) => d.name === patient.assignedDoctor) : null;
  const recommendedDoc = deptSpecialist || assignedDoc;

  const existing = getScheduledAppointmentForPatient(patient.name);
  if (hintEl) {
    hintEl.textContent = existing
      ? `Already booked: ${existing.doctorName} (${existing.date} ${existing.time})`
      : `Needs ${patient.department || 'General'} consult • Specialist: ${recommendedDoc ? recommendedDoc.name : (patient.assignedDoctor || 'Any')}`;
  }
  if (autoMatchDoctor && recommendedDoc) {
    refreshAppointmentAvailability(recommendedDoc.name, true, patient.department);
  }
}

function selectAppointmentDoctorCard(docName) {
  const docSel = document.getElementById('aptDoctorSelect');
  const doc = globalDoctors.find((d) => d.name === docName);
  if (docSel && doc) {
    docSel.value = `${doc.name}|${doc.department}`;
    onAptDoctorChanged();
  }
}

function onAptDoctorChanged() {
  refreshAppointmentAvailability(null, false);
  renderAppointmentPatientSuggestions();
}

function refreshAppointmentAvailability(forceDocName = null, autoPickFree = true, matchDepartment = null) {
  const docSel = document.getElementById('aptDoctorSelect');
  const grid = document.getElementById('aptDoctorAvailabilityGrid');
  const banner = document.getElementById('aptAvailabilityBanner');
  const submitBtn = document.getElementById('aptSubmitBtn');
  const dateVal = document.getElementById('aptDate')?.value || '';
  const timeVal = document.getElementById('aptTime')?.value || '';

  if (!globalDoctors.length) return;

  const typedPatName = document.getElementById('aptPatientName')?.value?.trim() || '';
  const matchedPat = globalPatients.find((p) => p.name.toLowerCase() === typedPatName.toLowerCase());
  const effectiveDept = matchDepartment || matchedPat?.department || '';
  const specialistForPat = effectiveDept ? getSpecialistDoctorForDepartment(effectiveDept) : null;

  const slotStatuses = globalDoctors.map((d) => {
    const bookedApt = globalAppointments.find(
      (a) =>
        a.status === 'SCHEDULED' &&
        a.doctorName === d.name &&
        a.date === dateVal &&
        a.time === timeVal
    );
    const inSurgery = d.availability === 'In Surgery';
    const isBusy = Boolean(bookedApt) || inSurgery;
    const isRecommendedForPatient = specialistForPat && specialistForPat.name === d.name;
    return { doc: d, bookedApt, inSurgery, isBusy, isRecommendedForPatient };
  });

  if (docSel) {
    const prevDocName = forceDocName || (docSel.value ? docSel.value.split('|')[0] : '');
    docSel.innerHTML = slotStatuses
      .map(({ doc, bookedApt, inSurgery, isRecommendedForPatient }) => {
        const recPrefix = isRecommendedForPatient ? '⭐ ' : '';
        const tag = bookedApt
          ? `⛔ BUSY @ ${timeVal} (${bookedApt.patientName})`
          : inSurgery
          ? `⚠️ In Surgery (${doc.availability})`
          : `✅ ${doc.availability} • Free @ ${timeVal}`;
        return `<option value="${doc.name}|${doc.department}">${recPrefix}${doc.name} (${doc.department}) — ${tag}</option>`;
      })
      .join('');

    let targetEntry = slotStatuses.find((s) => s.doc.name === prevDocName);
    if (!targetEntry || (autoPickFree && !forceDocName && targetEntry.isBusy)) {
      targetEntry = slotStatuses.find((s) => !s.isBusy) || slotStatuses[0];
    }
    if (targetEntry) {
      docSel.value = `${targetEntry.doc.name}|${targetEntry.doc.department}`;
    }
  }

  const activeDocName = docSel?.value ? docSel.value.split('|')[0] : '';
  const activeEntry = slotStatuses.find((s) => s.doc.name === activeDocName);

  if (grid) {
    grid.innerHTML = slotStatuses
      .map(({ doc, bookedApt, inSurgery, isBusy, isRecommendedForPatient }) => {
        const isSelected = doc.name === activeDocName;
        const badgeHtml = bookedApt
          ? `<span class="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold text-[9px]">🔴 Booked (${bookedApt.patientName})</span>`
          : inSurgery
          ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-[9px]">⚠️ In Surgery</span>`
          : `<span class="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[9px]">🟢 Free (${doc.availability})</span>`;
        const cls = isSelected
          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 ring-2 ring-sky-500/30'
          : isBusy
          ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 opacity-80 hover:border-rose-300'
          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-emerald-400';

        return `
          <button type="button" onclick="selectAppointmentDoctorCard('${doc.name.replace(/'/g, "\\'")}')" class="text-left p-2.5 rounded-xl border transition ${cls}">
            <div class="flex items-center justify-between gap-1">
              <span class="font-bold text-[11px] text-slate-900 dark:text-white truncate">${isRecommendedForPatient ? '⭐ ' : ''}${doc.name}</span>
              ${badgeHtml}
            </div>
            <div class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">${doc.department} • ${doc.roomNumber || 'OPD'}${isRecommendedForPatient ? ' • Dept Match' : ''}</div>
          </button>
        `;
      })
      .join('');
  }

  if (banner && activeEntry) {
    if (activeEntry.bookedApt) {
      banner.className = 'p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300';
      banner.textContent = `⛔ Busy Slot: ${activeEntry.doc.name} already has a consultation with ${activeEntry.bookedApt.patientName} on ${dateVal} at ${timeVal}. Please choose another time or a Free doctor above.`;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.className = 'px-4 py-2 bg-slate-400 text-white font-bold rounded-xl cursor-not-allowed opacity-70';
      }
    } else if (activeEntry.inSurgery) {
      banner.className = 'p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300';
      banner.textContent = `⚠️ Note: ${activeEntry.doc.name} is currently marked "In Surgery". You can still schedule this slot, or pick a Free & Available physician above.`;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.className = 'px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition';
      }
    } else {
      banner.className = 'p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300';
      banner.textContent = `✅ Ready to Schedule: ${activeEntry.doc.name} (${activeEntry.doc.department}) is ${activeEntry.doc.availability} and FREE on ${dateVal} at ${timeVal}.`;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.className = 'px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs transition';
      }
    }
  }
}

async function submitAppointment(e) {
  e.preventDefault();
  const docVal = document.getElementById('aptDoctorSelect').value;
  const [docName, dept] = docVal.split('|');

  const payload = {
    patientName: document.getElementById('aptPatientName').value,
    doctorName: docName,
    department: dept,
    date: document.getElementById('aptDate').value,
    time: document.getElementById('aptTime').value,
  };

  try {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const apt = await res.json();
    if (!res.ok) {
      showToast(apt.error || 'This doctor slot is already booked.', 'error');
      refreshAppointmentAvailability();
      return;
    }
    showToast(`Appointment booked with ${apt.doctorName} for ${apt.patientName} (${apt.date} ${apt.time})`);
    document.getElementById('aptModal').classList.add('hidden');
    if (pendingTriageDoctorLinkId) {
      const linkId = pendingTriageDoctorLinkId;
      pendingTriageDoctorLinkId = null;
      await updateTriageRecord(linkId, null, 'Under Doctor Consult', apt.doctorName);
    }
    await loadDoctorsAndAppointments();
    loadStats();
  } catch (err) {
    showToast('Failed to book consultation: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// EXECUTIVE HOSPITAL AUDIT & CSV DATA EXPORT
// -------------------------------------------------------------
async function loadAuditData() {
  try {
    const res = await fetch('/api/stats');
    const stats = await res.json();

    const pCount = document.getElementById('auditPatientsCount');
    if (pCount) pCount.textContent = stats.totalPatients;

    const bOcc = document.getElementById('auditBedOccupancy');
    if (bOcc) {
      const pct = stats.totalBeds > 0 ? ((stats.occupiedBeds / stats.totalBeds) * 100).toFixed(1) : 0;
      bOcc.textContent = pct + '%';
    }

    const bRatio = document.getElementById('auditBedsRatio');
    if (bRatio) {
      bRatio.textContent = `${stats.occupiedBeds} of ${stats.totalBeds} beds active in ICU & wards`;
    }

    const crit = document.getElementById('auditCriticalAlerts');
    if (crit) crit.textContent = stats.criticalAlerts;

    const rev = document.getElementById('auditRevenue');
    if (rev) rev.textContent = formatMoney(stats.totalRevenue, 2);

    const activeStream = document.getElementById('csvPreviewSelect')?.value || 'billing';
    previewCsv(activeStream);
  } catch (err) {
    console.error('Failed to load audit metrics:', err);
  }
}

function parseCsvToRows(csvText) {
  const clean = (csvText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return [];
  const rows = [];
  let row = [];
  let val = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        val += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        val += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(val);
        val = '';
      } else if (ch === '\n') {
        row.push(val);
        rows.push(row);
        row = [];
        val = '';
      } else if (ch !== '\r') {
        val += ch;
      }
    }
  }
  if (val.length > 0 || row.length > 0) {
    row.push(val);
    rows.push(row);
  }
  return rows;
}

function setReportViewMode(mode) {
  currentReportMode = mode;
  const tableWrap = document.getElementById('reportFormattedTableWrap');
  const rawWrap = document.getElementById('reportRawCsvWrap');
  const btnTable = document.getElementById('btnReportTableMode');
  const btnRaw = document.getElementById('btnReportRawMode');

  if (mode === 'table') {
    if (tableWrap) tableWrap.classList.remove('hidden');
    if (rawWrap) rawWrap.classList.add('hidden');
    if (btnTable) btnTable.className = 'px-2.5 py-1 rounded-lg font-semibold bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs transition';
    if (btnRaw) btnRaw.className = 'px-2.5 py-1 rounded-lg font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition';
  } else {
    if (tableWrap) tableWrap.classList.add('hidden');
    if (rawWrap) rawWrap.classList.remove('hidden');
    if (btnRaw) btnRaw.className = 'px-2.5 py-1 rounded-lg font-semibold bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs transition';
    if (btnTable) btnTable.className = 'px-2.5 py-1 rounded-lg font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition';
  }
}

function formatReportCell(value) {
  const v = String(value || '').trim();
  const badgeMap = {
    PAID: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    CLEARED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    AVAILABLE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    IN_STOCK: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    ADEQUATE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    NORMAL: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    DISCHARGED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    SANITIZING: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    LOW_STOCK: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    LOW: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    ELEVATED: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    OCCUPIED: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
    CRITICAL: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
    CRITICAL_SHORTAGE: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
    PANIC_VALUE: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
    OUT_OF_STOCK: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
    ADMITTED: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  };
  if (badgeMap[v]) {
    return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${badgeMap[v]}">${v}</span>`;
  }
  return v ? `<span class="text-slate-700 dark:text-slate-200">${v}</span>` : '<span class="text-slate-400">--</span>';
}

async function previewCsv(type) {
  const box = document.getElementById('csvPreviewBox');
  const thead = document.getElementById('reportTableHead');
  const tbody = document.getElementById('reportTableBody');
  const countEl = document.getElementById('reportRecordCount');

  const select = document.getElementById('csvPreviewSelect');
  if (select && select.value !== type) {
    select.value = type;
  }

  if (box) box.value = `Loading ${type} report...`;
  if (tbody) tbody.innerHTML = `<tr><td class="p-6 text-center text-slate-400">Loading formatted report...</td></tr>`;

  try {
    const res = await fetch(`/api/export/csv?type=${type}`);
    const text = await res.text();
    const cleanText = text.replace(/^\uFEFF/, '');
    if (box) box.value = cleanText;

    const rows = parseCsvToRows(cleanText);
    if (!rows.length) {
      if (thead) thead.innerHTML = '';
      if (tbody) tbody.innerHTML = `<tr><td class="p-6 text-center text-slate-400">No records in this report yet.</td></tr>`;
      if (countEl) countEl.textContent = '0 Records';
      return;
    }

    const headers = rows[0];
    const dataRows = rows.slice(1);
    if (countEl) countEl.textContent = `${dataRows.length} Record${dataRows.length === 1 ? '' : 's'}`;

    if (thead) {
      thead.innerHTML = `<tr>${headers.map((h) => `<th class="p-3 whitespace-nowrap">${h}</th>`).join('')}</tr>`;
    }
    if (tbody) {
      if (!dataRows.length) {
        tbody.innerHTML = `<tr><td colspan="${headers.length}" class="p-6 text-center text-slate-400">No entries recorded yet.</td></tr>`;
      } else {
        tbody.innerHTML = dataRows
          .map(
            (r) => `<tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">${r.map((cell) => `<td class="p-3 whitespace-nowrap">${formatReportCell(cell)}</td>`).join('')}</tr>`
          )
          .join('');
      }
    }
  } catch (err) {
    if (box) box.value = 'Failed to fetch report: ' + err;
    if (tbody) tbody.innerHTML = `<tr><td class="p-6 text-center text-rose-500">Failed to load report.</td></tr>`;
  }
}

async function copyCsvPreview() {
  const box = document.getElementById('csvPreviewBox');
  const textToCopy = box ? (box.value || box.textContent) : '';
  if (!textToCopy) return;
  try {
    await navigator.clipboard.writeText(textToCopy);
    showToast('Report data copied cleanly to clipboard!');
  } catch (e) {
    if (box) {
      box.select();
      showToast('Data highlighted. Press Ctrl+C to copy.', 'info');
    }
  }
}

async function openAuditPrintModal() {
  try {
    applyWhiteLabelToPrintables();
    const res = await fetch('/api/stats');
    const stats = await res.json();

    document.getElementById('auditReportPrintDate').textContent = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    document.getElementById('aprintPatients').textContent = stats.totalPatients;
    const occPct = stats.totalBeds > 0 ? ((stats.occupiedBeds / stats.totalBeds) * 100).toFixed(1) : 0;
    document.getElementById('aprintBedOccupancy').textContent = occPct + '%';
    document.getElementById('aprintCritical').textContent = stats.criticalAlerts + ' Cases';
    document.getElementById('aprintRevenue').textContent = formatMoney(stats.totalRevenue, 2);

    const settled = Number(stats.totalRevenue);
    const pendingSum = (globalBills || [])
      .filter((b) => b.paymentStatus !== 'PAID')
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    document.getElementById('aprintGrossBilled').textContent = formatMoney(settled + pendingSum, 2);
    document.getElementById('aprintSettled').textContent = formatMoney(settled, 2);
    document.getElementById('aprintPending').textContent = formatMoney(pendingSum, 2);

    document.getElementById('auditPrintModal').classList.remove('hidden');
  } catch (err) {
    showToast('Failed to formulate audit report: ' + err, 'error');
  }
}

function printAuditSummary() {
  openAuditPrintModal();
}

function loadCsvPreview(type) {
  previewCsv(type || document.getElementById('csvPreviewSelect')?.value || 'billing');
}

function copyCsvToClipboard() {
  copyCsvPreview();
}

function downloadSelectedCsv() {
  const type = document.getElementById('csvPreviewSelect')?.value || 'billing';
  window.location.href = `/api/export/csv?type=${type}`;
}

// -------------------------------------------------------------
// INTERACTIVE CLINICAL ANALYTICS & VISUAL CHARTS (CHART.JS)
// -------------------------------------------------------------
function getFallbackTrendLabels() {
  const labels = [];
  const fmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' });
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    labels.push(i === 0 ? `${fmt.format(d)} (Today)` : fmt.format(d));
  }
  return labels;
}

function getLiveWardOccupancyArray(stats) {
  if (stats && stats.wardOccupied) {
    return [
      stats.wardOccupied.ICU ?? 0,
      stats.wardOccupied.EMERGENCY ?? 0,
      stats.wardOccupied.GENERAL ?? 0,
      stats.wardOccupied.HDU ?? 0
    ];
  }
  if (globalBeds && globalBeds.length) {
    const countOcc = (w) => globalBeds.filter((b) => b.ward === w && b.status === 'OCCUPIED').length;
    return [countOcc('ICU'), countOcc('EMERGENCY'), countOcc('GENERAL'), countOcc('HDU')];
  }
  return [1, 2, 3, 0];
}

function initDashboardCharts() {
  if (typeof Chart === 'undefined') return;

  const isDark = document.body.classList.contains('dark');
  const textColor = isDark ? '#cbd5e1' : '#334155';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
  const s = latestDashboardStats;
  const trendLabels = (s && Array.isArray(s.trendLabels) && s.trendLabels.length) ? s.trendLabels : getFallbackTrendLabels();
  const trendAdmissions = (s && Array.isArray(s.trendAdmissions) && s.trendAdmissions.length) ? s.trendAdmissions : [3, 4, 3, 5, 4, 6, 4];
  const trendDischarges = (s && Array.isArray(s.trendDischarges) && s.trendDischarges.length) ? s.trendDischarges : [1, 2, 2, 3, 2, 3, 2];

  // Chart 1: Admissions vs Discharges Trend
  const admCanvas = document.getElementById('admissionsChartCanvas');
  if (admCanvas && !admissionsChartInstance) {
    const ctx = admCanvas.getContext('2d');
    admissionsChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: trendLabels,
        datasets: [
          {
            label: 'Admissions',
            data: trendAdmissions,
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.12)',
            fill: true,
            tension: 0.35,
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: '#0284c7'
          },
          {
            label: 'Discharges',
            data: trendDischarges,
            borderColor: '#0d9488',
            backgroundColor: 'rgba(13, 148, 136, 0.12)',
            fill: true,
            tension: 0.35,
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: '#0d9488'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { color: textColor, boxWidth: 12, font: { family: 'Inter', size: 11, weight: '500' } }
          },
          tooltip: {
            backgroundColor: isDark ? '#1e293b' : '#0f172a',
            titleColor: '#ffffff',
            bodyColor: '#e2e8f0',
            cornerRadius: 8,
            padding: 10
          }
        },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: { color: textColor, font: { family: 'Inter', size: 10 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: textColor, font: { family: 'Inter', size: 10 }, stepSize: 2 }
          }
        }
      }
    });
  }

  // Chart 2: Bed Distribution Donut
  const bedCanvas = document.getElementById('bedDonutCanvas');
  if (bedCanvas && !bedDonutChartInstance) {
    const ctx = bedCanvas.getContext('2d');
    bedDonutChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['ICU Ward', 'ER Trauma', 'General Ward', 'HDU Care'],
        datasets: [
          {
            data: getLiveWardOccupancyArray(s),
            backgroundColor: ['#f43f5e', '#f59e0b', '#0284c7', '#8b5cf6'],
            borderWidth: 2,
            borderColor: isDark ? '#111827' : '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { top: 4, bottom: 4, left: 6, right: 6 }
        },
        cutout: '70%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: textColor,
              boxWidth: 10,
              padding: 10,
              usePointStyle: true,
              font: { family: 'Inter', size: 10 }
            }
          }
        }
      }
    });
  }
}

function updateDashboardCharts(stats) {
  if (stats) latestDashboardStats = stats;
  if (admissionsChartInstance && stats && Array.isArray(stats.trendLabels)) {
    admissionsChartInstance.data.labels = stats.trendLabels;
    admissionsChartInstance.data.datasets[0].data = stats.trendAdmissions;
    admissionsChartInstance.data.datasets[1].data = stats.trendDischarges;
    admissionsChartInstance.update();
  }
  if (bedDonutChartInstance) {
    bedDonutChartInstance.data.datasets[0].data = getLiveWardOccupancyArray(stats || latestDashboardStats);
    bedDonutChartInstance.update();
  }
}

function updateChartTheme() {
  if (admissionsChartInstance) {
    admissionsChartInstance.destroy();
    admissionsChartInstance = null;
  }
  if (bedDonutChartInstance) {
    bedDonutChartInstance.destroy();
    bedDonutChartInstance = null;
  }
  setTimeout(initDashboardCharts, 100);
}

// -------------------------------------------------------------
// PHARMACY & MEDICINE INVENTORY LOGIC
// -------------------------------------------------------------
async function loadPharmacyData() {
  try {
    const [medsRes, logsRes] = await Promise.all([
      fetch('/api/pharmacy'),
      fetch('/api/pharmacy/logs')
    ]);
    globalMedicines = await medsRes.json();
    globalDispenseLogs = logsRes.ok ? await logsRes.json() : [];
    applyPharmacyFilters();
    updatePharmacyMetrics();
    renderPharmacyDispenseLogs();
  } catch (err) {
    console.error('Error fetching pharmacy medicines:', err);
  }
}

function renderPharmacyDispenseLogs() {
  const tbody = document.getElementById('pharmacyDispenseLogBody');
  if (!tbody) return;
  if (!globalDispenseLogs.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-500">No dispensing records logged yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = globalDispenseLogs
    .map((l) => `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
        <td class="p-3 font-mono font-bold text-xs text-teal-600 dark:text-teal-400">${l.id}</td>
        <td class="p-3 font-semibold text-slate-900 dark:text-white">${l.medicineName}</td>
        <td class="p-3 text-slate-700 dark:text-slate-300">${l.patientName}</td>
        <td class="p-3 font-mono font-bold text-slate-900 dark:text-white">-${l.quantity} units</td>
        <td class="p-3 text-right font-mono text-slate-500">${l.timestamp}</td>
      </tr>
    `)
    .join('');
}

function updatePharmacyMetrics() {
  const skus = globalMedicines.length;
  const low = globalMedicines.filter((m) => m.status === 'LOW_STOCK').length;
  const crit = globalMedicines.filter((m) => m.status === 'CRITICAL' || m.status === 'OUT_OF_STOCK').length;
  const totalUnits = globalMedicines.reduce((sum, m) => sum + (m.stockQuantity || 0), 0);

  const skusEl = document.getElementById('pharmacyTotalSkus');
  const lowEl = document.getElementById('pharmacyLowStock');
  const critEl = document.getElementById('pharmacyCritical');
  const unitsEl = document.getElementById('pharmacyTotalUnits');

  if (skusEl) skusEl.textContent = skus;
  if (lowEl) lowEl.textContent = low;
  if (critEl) critEl.textContent = crit;
  if (unitsEl) unitsEl.textContent = totalUnits;
}

function onPharmacySearchInput(val) {
  pharmacySearchQuery = (val ?? document.getElementById('pharmacySearchInput')?.value ?? '').trim().toLowerCase();
  applyPharmacyFilters();
}

function onPharmacyCategoryChange() {
  pharmacyCategoryFilter = document.getElementById('pharmacyCategorySelect')?.value || 'ALL';
  pharmacyStatusFilter = document.getElementById('pharmacyStatusSelect')?.value || 'ALL';
  applyPharmacyFilters();
}

function resetPharmacyFilters() {
  pharmacySearchQuery = '';
  pharmacyCategoryFilter = 'ALL';
  pharmacyStatusFilter = 'ALL';
  const sInput = document.getElementById('pharmacySearchInput');
  const cSel = document.getElementById('pharmacyCategorySelect');
  const stSel = document.getElementById('pharmacyStatusSelect');
  if (sInput) sInput.value = '';
  if (cSel) cSel.value = 'ALL';
  if (stSel) stSel.value = 'ALL';
  applyPharmacyFilters();
}

function applyPharmacyFilters() {
  let list = [...globalMedicines];

  if (pharmacySearchQuery) {
    list = list.filter((m) =>
      (m.name && m.name.toLowerCase().includes(pharmacySearchQuery)) ||
      (m.category && m.category.toLowerCase().includes(pharmacySearchQuery)) ||
      (m.id && m.id.toLowerCase().includes(pharmacySearchQuery)) ||
      (m.batchNumber && m.batchNumber.toLowerCase().includes(pharmacySearchQuery)) ||
      (m.manufacturer && m.manufacturer.toLowerCase().includes(pharmacySearchQuery))
    );
  }

  if (pharmacyCategoryFilter !== 'ALL') {
    list = list.filter((m) => m.category && m.category.toLowerCase().includes(pharmacyCategoryFilter.toLowerCase()));
  }

  if (pharmacyStatusFilter !== 'ALL') {
    list = list.filter((m) => m.status === pharmacyStatusFilter);
  }

  renderPharmacyTable(list);
}

function renderPharmacyTable(list) {
  const tbody = document.getElementById('pharmacyTableBody');
  if (!tbody) return;

  if (!list.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="p-8 text-center text-slate-500">
          <div class="text-3xl mb-1">🔍</div>
          <p class="font-medium text-sm">No medications match the selected filters.</p>
          <button onclick="resetPharmacyFilters()" class="mt-2 text-xs text-teal-600 dark:text-teal-400 hover:underline">Reset filters</button>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list
    .map((m) => {
      let statusBadge = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800';
      let statusLabel = 'In Stock';
      if (m.status === 'LOW_STOCK') {
        statusBadge = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 border border-amber-300 dark:border-amber-800';
        statusLabel = 'Low Stock';
      } else if (m.status === 'CRITICAL') {
        statusBadge = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 border border-rose-300 dark:border-rose-800';
        statusLabel = 'Critical Depletion';
      } else if (m.status === 'OUT_OF_STOCK') {
        statusBadge = 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300';
        statusLabel = 'Out of Stock';
      }

      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-xs text-teal-600 dark:text-teal-400">${m.id}</td>
          <td class="p-3">
            <span class="font-bold text-slate-900 dark:text-white block">${m.name}</span>
            <span class="text-[11px] text-slate-500 font-mono">${m.dosage}</span>
          </td>
          <td class="p-3 text-xs text-slate-700 dark:text-slate-300 font-medium">
            ${m.category}
          </td>
          <td class="p-3 text-xs text-slate-600 dark:text-slate-400">
            ${m.form}
          </td>
          <td class="p-3 font-mono font-bold text-xs text-slate-900 dark:text-white">
            ${m.stockQuantity} <span class="text-[10px] font-normal text-slate-400">units</span>
          </td>
          <td class="p-3">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge}">
              ${statusLabel}
            </span>
          </td>
          <td class="p-3 font-mono font-bold text-xs text-slate-800 dark:text-slate-200">
            ${formatMoney(m.unitPrice, 2)}
          </td>
          <td class="p-3 text-[11px] text-slate-500 font-mono">
            <span>${m.batchNumber}</span><br>
            <span class="text-[10px] text-slate-400">Exp: ${m.expiryDate}</span>
          </td>
          <td class="p-3 text-right whitespace-nowrap space-x-1">
            <button onclick="openDispenseModal('${m.id}')" title="Dispense to Patient" class="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shadow-xs transition">
              💊 Dispense
            </button>
            <button onclick="openRestockModal('${m.id}')" title="Replenish Stock" class="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 transition">
              + Restock
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function openDispenseModal(medId) {
  const m = globalMedicines.find((item) => item.id === medId);
  if (!m) return;
  document.getElementById('dispenseMedId').value = m.id;
  document.getElementById('dispenseMedName').textContent = `${m.name} (${m.dosage})`;
  document.getElementById('dispenseAvailable').textContent = `${m.stockQuantity} units`;
  document.getElementById('dispenseQty').value = m.stockQuantity > 0 ? 1 : 0;
  document.getElementById('dispenseQty').max = m.stockQuantity;
  document.getElementById('dispensePatient').value = '';
  document.getElementById('dispenseMedModal').classList.remove('hidden');
}

async function submitDispense(event) {
  event.preventDefault();
  const id = document.getElementById('dispenseMedId').value;
  const qty = parseInt(document.getElementById('dispenseQty').value, 10);
  const recipient = document.getElementById('dispensePatient').value.trim();

  const med = globalMedicines.find((item) => item.id === id);
  if (!qty || qty <= 0) {
    showToast('Please enter a valid positive quantity to dispense.', 'error');
    return;
  }
  if (med && qty > med.stockQuantity) {
    showToast(`Cannot dispense ${qty} units: only ${med.stockQuantity} available in stock.`, 'error');
    return;
  }

  try {
    const res = await fetch('/api/pharmacy/dispense', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity: qty, patientName: recipient }),
    });
    const result = await res.json();
    if (res.ok && result.success) {
      showToast(`Dispensed ${qty} unit(s) to ${recipient}. Stock updated.`);
      document.getElementById('dispenseMedModal').classList.add('hidden');
      loadPharmacyData();
      loadStats();
    } else {
      showToast(result.error || 'Insufficient stock or invalid request.', 'error');
    }
  } catch (err) {
    showToast('Failed to dispense medicine: ' + err, 'error');
  }
}

async function restockMedicine(medId) {
  try {
    const res = await fetch('/api/pharmacy/restock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: medId, quantity: 50 }),
    });
    const result = await res.json();
    if (result.success) {
      showToast(`Replenished +50 units to ${medId}. Stock updated.`);
      loadPharmacyData();
      loadStats();
    }
  } catch (err) {
    showToast('Failed to restock: ' + err, 'error');
  }
}

async function submitNewMed(event) {
  event.preventDefault();
  const payload = {
    name: document.getElementById('newMedName').value,
    category: document.getElementById('newMedCategory').value,
    dosage: document.getElementById('newMedDosage').value,
    form: document.getElementById('newMedForm').value,
    unitPrice: document.getElementById('newMedPrice').value,
    stockQuantity: document.getElementById('newMedStock').value,
    reorderLevel: document.getElementById('newMedReorder').value,
    batchNumber: document.getElementById('newMedBatch').value,
    expiryDate: document.getElementById('newMedExpiry').value,
    manufacturer: document.getElementById('newMedMfg').value,
  };

  try {
    const res = await fetch('/api/pharmacy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const created = await res.json();
      showToast(`Added ${created.name} (${created.id}) to pharmacy inventory.`);
      document.getElementById('addMedModal').classList.add('hidden');
      const form = document.getElementById('addMedForm');
      if (form) form.reset();
      loadPharmacyData();
      loadStats();
    } else {
      showToast('Failed to add medication SKU. Please check fields.', 'error');
    }
  } catch (err) {
    showToast('Failed to add medicine SKU: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// BLOOD BANK & TRANSFUSION LOGISTICS
// -------------------------------------------------------------
async function loadBloodBankData() {
  try {
    const res = await fetch('/api/bloodbank');
    const data = await res.json();
    globalBloodInventory = data.inventory || [];
    globalBloodRequests = data.requests || [];
    globalBloodDonations = data.donations || [];
    renderBloodBankCards(globalBloodInventory);
    renderBloodRequestsTable(globalBloodRequests);
    renderBloodDonationsTable(globalBloodDonations);
  } catch (err) {
    console.error('Error fetching blood bank data:', err);
  }
}

function renderBloodBankCards(inv) {
  const container = document.getElementById('bloodBankGrid');
  if (!container) return;

  container.innerHTML = inv
    .map((b) => {
      let badgeColor = 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700';
      let barColor = 'bg-emerald-500';
      let topAccent = 'border-t-emerald-500';
      let statusText = 'Adequate';
      if (b.status === 'CRITICAL_SHORTAGE') {
        badgeColor = 'bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-700';
        barColor = 'bg-rose-500';
        topAccent = 'border-t-rose-500';
        statusText = 'Shortage';
      } else if (b.status === 'LOW') {
        badgeColor = 'bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700';
        barColor = 'bg-amber-500';
        topAccent = 'border-t-amber-500';
        statusText = 'Low Level';
      }
      const fillPct = Math.min(100, Math.max(8, Math.round(((b.unitsAvailable || 0) / 30) * 100)));

      return `
        <div class="kpi-card bg-white dark:bg-[#0e1729] border border-slate-200 dark:border-slate-800 border-t-2 ${topAccent} rounded-2xl p-3.5 shadow-xs flex flex-col justify-between transition">
          <div class="flex items-center justify-between">
            <span class="text-base font-black text-rose-600 dark:text-rose-400 font-mono tracking-tight">${b.bloodGroup}</span>
            <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${badgeColor}">${statusText}</span>
          </div>
          <div class="my-2">
            <span class="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">${b.unitsAvailable}</span>
            <span class="text-[10px] text-slate-600 dark:text-slate-400 block font-medium">Units Available</span>
            <div class="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
              <div class="h-full ${barColor} rounded-full transition-all duration-300" style="width:${fillPct}%"></div>
            </div>
          </div>
          <button onclick="openDonateModalForGroup('${b.bloodGroup}')" title="Record Voluntary Blood Donation" class="w-full py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-950/60 dark:hover:bg-rose-600 dark:text-rose-300 dark:hover:text-white text-[10px] font-bold rounded-lg border border-rose-200 dark:border-rose-800 transition">
            + Donate Blood
          </button>
        </div>
      `;
    })
    .join('');
}

function renderBloodRequestsTable(reqs) {
  const tbody = document.getElementById('bloodRequestsTableBody');
  if (!tbody) return;

  if (!reqs.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-slate-500 italic">No active blood requisitions.</td></tr>`;
    return;
  }

  tbody.innerHTML = reqs
    .map((r) => {
      let urgencyBadge = 'bg-slate-100 text-slate-700';
      if (r.urgency === 'CRITICAL') urgencyBadge = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 font-bold animate-pulse';
      else if (r.urgency === 'URGENT') urgencyBadge = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 font-bold';

      let statusBadge = r.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800';

      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="p-3 font-mono font-bold text-xs text-rose-600 dark:text-rose-400">${r.id}</td>
          <td class="p-3 font-semibold text-slate-900 dark:text-white">${r.patientName}</td>
          <td class="p-3 font-mono font-bold text-xs text-rose-700">${r.bloodGroup}</td>
          <td class="p-3 font-mono font-bold">${r.unitsRequested} Unit(s)</td>
          <td class="p-3"><span class="px-2 py-0.5 rounded text-[10px] ${urgencyBadge}">${r.urgency}</span></td>
          <td class="p-3 text-[11px] text-slate-600 dark:text-slate-300">${r.doctorName}<br><span class="text-slate-400">${r.department}</span></td>
          <td class="p-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${statusBadge}">${r.status}</span></td>
          <td class="p-3 text-right">
            ${
              r.status !== 'COMPLETED'
                ? `<button onclick="fulfillBloodRequest('${r.id}')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition">
                    ✓ Dispatch
                   </button>`
                : '<span class="text-xs text-slate-400">Fulfilled</span>'
            }
          </td>
        </tr>
      `;
    })
    .join('');
}

async function submitBloodRequest(event) {
  event.preventDefault();
  const payload = {
    patientName: document.getElementById('brPatientName').value,
    bloodGroup: document.getElementById('brBloodGroup').value,
    unitsRequested: document.getElementById('brUnits').value,
    urgency: document.getElementById('brUrgency').value,
    department: document.getElementById('brDepartment').value,
    doctorName: document.getElementById('brDoctor').value,
  };

  try {
    const res = await fetch('/api/bloodbank/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(`Blood requisition issued for ${payload.patientName} (${payload.bloodGroup}).`);
      document.getElementById('bloodRequestForm').reset();
      loadBloodBankData();
      loadStats();
    }
  } catch (err) {
    showToast('Failed to submit requisition: ' + err, 'error');
  }
}

async function fulfillBloodRequest(requestId) {
  try {
    const res = await fetch('/api/bloodbank/fulfill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: requestId }),
    });
    const result = await res.json();
    if (res.ok && result.success) {
      showToast(`Requisition ${requestId} fulfilled. Units dispatched from cryo-storage.`);
      loadBloodBankData();
      loadStats();
    } else {
      showToast(result.error || 'Insufficient blood units available in this ABO group.', 'error');
    }
  } catch (err) {
    showToast('Failed to dispatch blood: ' + err, 'error');
  }
}

function renderBloodDonationsTable(donations) {
  const tbody = document.getElementById('bloodDonationsTableBody');
  if (!tbody) return;
  if (!donations.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-500 italic">No donor collections recorded yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = donations
    .map((d) => `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
        <td class="p-3 font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">${d.id}</td>
        <td class="p-3">
          <span class="font-semibold text-slate-900 dark:text-white block">${d.donorName}</span>
          <span class="text-[10px] text-slate-500 font-mono">${d.phone || 'N/A'}</span>
        </td>
        <td class="p-3 font-mono font-bold text-xs text-rose-600">${d.bloodGroup}</td>
        <td class="p-3 font-mono font-bold text-slate-800 dark:text-slate-200">+${d.units} Unit(s)</td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded text-[10px] font-bold ${
            d.screeningStatus === 'CLEARED'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400'
          }">${d.screeningStatus}</span>
        </td>
        <td class="p-3 text-right font-mono text-[11px] text-slate-500">${d.donationDate}</td>
      </tr>
    `)
    .join('');
}

function openDonateModalForGroup(bloodGroup) {
  const form = document.getElementById('donateBloodForm');
  if (form) form.reset();
  const sel = document.getElementById('donorBloodGroup');
  if (sel && bloodGroup) sel.value = bloodGroup;
  const modal = document.getElementById('donateBloodModal');
  if (modal) modal.classList.remove('hidden');
  const nameInput = document.getElementById('donorName');
  if (nameInput) setTimeout(() => nameInput.focus(), 50);
}


// -------------------------------------------------------------
// GLOBAL COMMAND PALETTE SPOTLIGHT (CTRL + K)
// -------------------------------------------------------------
function initCommandPalette() {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    } else if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  // Attach outside-click dismiss to all modals for effortless UX
  document.querySelectorAll('[id$="Modal"]').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });
  });
}

function closeAllModals() {
  pendingTriageDoctorLinkId = null;
  document.querySelectorAll('[id$="Modal"]').forEach((modal) => {
    modal.classList.add('hidden');
  });
}

function openCommandPalette() {
  const modal = document.getElementById('commandPaletteModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  const input = document.getElementById('commandInput');
  if (input) {
    input.value = '';
    input.focus();
    executeCommandSearch('');
  }
}

function closeCommandPalette() {
  const modal = document.getElementById('commandPaletteModal');
  if (modal) modal.classList.add('hidden');
}

function onCommandSearch(query) {
  debouncedCommandSearch(query);
}

function executeCommandSearch(query) {
  const q = query.trim().toLowerCase();
  const list = document.getElementById('commandResultsList');
  if (!list) return;

  const results = [];

  // 1. Navigation items (All 15 modules)
  const navTabs = [
    { title: 'Overview Dashboard', tab: 'dashboard', icon: '📊', category: 'Navigation' },
    { title: 'Patients Directory & EMR', tab: 'patients', icon: '👥', category: 'Navigation' },
    { title: 'Doctors & Consultations', tab: 'doctors', icon: '👨‍⚕️', category: 'Navigation' },
    { title: 'Smart Emergency Triage (ESI)', tab: 'triage', icon: '🚨', category: 'Navigation' },
    { title: 'Ward & ICU Live Telemetry', tab: 'vitals', icon: '💓', category: 'Navigation' },
    { title: 'Live Ward Beds', tab: 'beds', icon: '🛏️', category: 'Navigation' },
    { title: 'Pharmacy & Drug Inventory', tab: 'pharmacy', icon: '💊', category: 'Navigation' },
    { title: 'Blood Bank & Transfusion Logistics', tab: 'bloodbank', icon: '🩸', category: 'Navigation' },
    { title: 'Drug Safety & Contraindication Checker', tab: 'safety', icon: '🛡️', category: 'Navigation' },
    { title: 'Billing & Invoices', tab: 'billing', icon: '💳', category: 'Navigation' },
    { title: 'Diagnostic Pathology Labs', tab: 'labs', icon: '🧪', category: 'Navigation' },
    { title: 'Discharge Summaries', tab: 'discharges', icon: '📜', category: 'Navigation' },
    { title: 'Hospital Reports & Data Export', tab: 'audit', icon: '📑', category: 'Navigation' },
    { title: 'Hospital White-Label & Settings', tab: 'settings', icon: '⚙️', category: 'Navigation' },
    { title: 'Pricing & Licensing', tab: 'licensing', icon: '💎', category: 'Navigation' },
  ];

  navTabs.forEach((n) => {
    if (!q || n.title.toLowerCase().includes(q) || n.tab.includes(q)) {
      results.push({
        label: n.title,
        desc: `Jump to ${n.title} module`,
        icon: n.icon,
        category: 'Navigation',
        action: () => {
          switchTab(n.tab);
          closeCommandPalette();
        },
      });
    }
  });

  // 2. Patients matches
  globalPatients.forEach((p) => {
    if (
      q &&
      (p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.condition && p.condition.toLowerCase().includes(q)) ||
        (p.department && p.department.toLowerCase().includes(q)))
    ) {
      results.push({
        label: `${p.name} (${p.id})`,
        desc: `${p.department || 'General'} | ${p.condition}`,
        icon: '👤',
        category: 'Patient Record',
        action: () => {
          switchTab('patients');
          closeCommandPalette();
          openPatientChartModal(p.id);
        },
      });
    }
  });

  // 3. Ward Beds matches
  globalBeds.forEach((b) => {
    if (
      q &&
      (b.id.toLowerCase().includes(q) ||
        b.ward.toLowerCase().includes(q) ||
        (b.patientName && b.patientName.toLowerCase().includes(q)) ||
        b.status.toLowerCase().includes(q))
    ) {
      results.push({
        label: `Bed ${b.id} (${b.ward})`,
        desc: b.patientName ? `Occupied by ${b.patientName}` : `Status: ${b.status}`,
        icon: '🛏️',
        category: 'Ward Bed',
        action: () => {
          switchTab('beds');
          closeCommandPalette();
          openBedStatusModal(b.id);
        },
      });
    }
  });

  // 4. Medicines matches
  globalMedicines.forEach((m) => {
    if (q && (m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || m.category.toLowerCase().includes(q))) {
      results.push({
        label: `${m.name} ${m.dosage}`,
        desc: `${m.category} | Stock: ${m.stockQuantity} units (${m.status})`,
        icon: '💊',
        category: 'Pharmacy SKU',
        action: () => {
          switchTab('pharmacy');
          closeCommandPalette();
        },
      });
    }
  });

  // 5. Doctors matches
  globalDoctors.forEach((d) => {
    if (q && (d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q) || d.department.toLowerCase().includes(q))) {
      results.push({
        label: d.name,
        desc: `${d.specialty} (${d.department}) • ${d.availability}`,
        icon: '👨‍⚕️',
        category: 'Attending Physician',
        action: () => {
          switchTab('doctors');
          closeCommandPalette();
        },
      });
    }
  });

  if (!results.length) {
    list.innerHTML = `
      <div class="p-6 text-center text-slate-400">
        <p class="font-medium text-xs">No matching results for "${escapeHtml(query)}"</p>
      </div>
    `;
    return;
  }

  list.innerHTML = results
    .slice(0, 12)
    .map(
      (item, idx) => `
      <div onclick="window.__commandActions[${idx}]()" class="command-item p-2.5 rounded-xl flex items-center justify-between cursor-pointer border border-transparent">
        <div class="flex items-center gap-3">
          <span class="text-base p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">${item.icon}</span>
          <div>
            <span class="font-bold text-slate-900 dark:text-white block">${escapeHtml(item.label)}</span>
            <span class="text-[11px] text-slate-500">${escapeHtml(item.desc)}</span>
          </div>
        </div>
        <span class="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">${escapeHtml(item.category)}</span>
      </div>
    `
    )
    .join('');

  window.__commandActions = results.slice(0, 12).map((r) => r.action);
}



// -------------------------------------------------------------
// COMMERCIAL SAAS & MULTI-HOSPITAL WHITE-LABELING LOGIC
// -------------------------------------------------------------
let currentHospitalBranch = 'HOSP-001';
let currentHospitalData = {
  name: 'MedCore Multi-Specialty Hospital',
  branch: 'Apex Super-Specialty [Main Campus]',
  branchCode: 'HOSP-001',
  currency: 'INR',
  gstin: '27AAAAA0000A1Z5',
  tier: 'Enterprise Multi-Tenant'
};

async function loadHospitalSettings() {
  try {
    const res = await fetch('/api/hospital/settings');
    const data = await res.json();
    currentHospitalData = data;
    currentHospitalBranch = data.branchCode || 'HOSP-001';

    // Fill settings form
    const setName = document.getElementById('setHospitalName');
    const setBranch = document.getElementById('setBranchName');
    const setAddr = document.getElementById('setAddress');
    const setContact = document.getElementById('setContact');
    const setHotline = document.getElementById('setHotline');
    const setGstin = document.getElementById('setGstin');
    const setCurr = document.getElementById('setCurrency');
    const setLic = document.getElementById('settingsLicenseToken');

    if (setName) setName.value = data.name || '';
    if (setBranch) setBranch.value = data.branch || '';
    if (setAddr) setAddr.value = data.address || '';
    if (setContact) setContact.value = data.contact || '';
    if (setHotline) setHotline.value = data.hotline || '';
    if (setGstin) setGstin.value = data.gstin || '';
    if (setCurr && data.currency) setCurr.value = data.currency.toUpperCase();
    if (setLic) setLic.textContent = data.license || 'MEDCORE-2026-ENT-9942';

    // Update header, sidebar, printables, and licensing state
    updateHeaderBranding(data);
    applyWhiteLabelToPrintables(data);
    renderHospitalBranchesList(data.branches || []);
    syncLicensingUi(data);
  } catch (err) {
    console.error('Error loading hospital settings:', err);
  }
}

function updateHeaderBranding(data) {
  const hName = document.getElementById('headerHospitalName');
  const sBranch = document.getElementById('sidebarBranchName');
  if (hName) hName.textContent = data.name || 'MedCore Multi-Specialty Hospital';
  if (sBranch) sBranch.textContent = data.branch || 'Apex Super-Specialty [Main]';
}

function applyWhiteLabelToPrintables(data = currentHospitalData) {
  const hName = data?.name || 'MedCore Multi-Specialty Hospital';
  const shortBrand = hName.split(' ')[0] || 'MedCore';
  const gstin = data?.gstin || '27AAAAA0000A1Z5';
  const addr = data?.address || 'Plot 42, Healthcare City, South Sector, Metro 400076';
  const hotline = data?.hotline || '108 / +91 99999 11222';
  const sym = getCurrencySymbol(data?.currency);

  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setT('invPrintBrandTitle', shortBrand);
  setT('invPrintHospitalName', `${hName} — ${data?.branch || 'Main Campus'}`);
  setT('invPrintGstinMeta', `GSTIN: ${gstin} | ${addr}`);
  setT('invPrintCurrencyCol', `Amount (${sym.trim()})`);
  setT('invPrintFooterThanks', `Thank you for choosing ${hName}.`);

  setT('labPrintBrandTitle', shortBrand);
  setT('labPrintHospitalSub', `${hName} — Department of Laboratory Medicine & Pathology`);
  setT('dpPrintBrandTitle', shortBrand);
  setT('dpEmergencyHotline', `Emergency Contact: ${hotline}`);
  setT('auditPrintBrandTitle', shortBrand);
  setT('auditPrintHospitalSub', `${hName} — Operations & Financial Compliance Record`);
  setT('billCurrencyHeading', `Generate Patient Invoice (${(data?.currency || 'INR').toUpperCase()})`);
}

function renderHospitalBranchesList(branches) {
  const container = document.getElementById('hospitalBranchesList');
  if (!container) return;
  container.innerHTML = branches.map(b => `
    <div class="p-2.5 rounded-xl border ${b.active ? 'border-sky-400 bg-sky-50/60 dark:bg-sky-950/30 dark:border-sky-800' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'} flex items-center justify-between gap-2">
      <div class="min-w-0">
        <strong class="text-slate-900 dark:text-white block text-xs truncate">${escapeHtml(b.name)}</strong>
        <span class="text-[10px] text-slate-400 font-mono">${escapeHtml(b.code)} | ${escapeHtml(b.city)} • ${b.beds} Beds</span>
      </div>
      ${
        b.active
          ? `<span class="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">ACTIVE CAMPUS</span>`
          : `<button type="button" onclick="switchHospitalBranch('${escapeHtml(b.code)}')" class="px-2 py-1 rounded-lg text-[10px] font-semibold bg-sky-600 hover:bg-sky-700 text-white shrink-0 transition">Switch</button>`
      }
    </div>
  `).join('');
}

async function switchHospitalBranch(branchCode) {
  try {
    const res = await fetch('/api/hospital/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'switchBranch', branchCode })
    });
    const updated = await res.json();
    currentHospitalData = updated;
    currentHospitalBranch = updated.branchCode || branchCode;
    const setBranch = document.getElementById('setBranchName');
    if (setBranch) setBranch.value = updated.branch || '';
    updateHeaderBranding(updated);
    applyWhiteLabelToPrintables(updated);
    renderHospitalBranchesList(updated.branches || []);
    syncLicensingUi(updated);
    showToast(`Switched active campus to ${updated.branch}`, 'success');
  } catch (err) {
    showToast('Failed to switch hospital branch: ' + err, 'error');
  }
}

async function handleAddBranchTenant() {
  const branch = prompt('Enter New Hospital Campus / Branch Name (e.g. MedCore East Wing):');
  if (!branch || !branch.trim()) return;
  const city = prompt('Enter City / Location (e.g. East Metro):', 'Regional Hub') || 'Regional Hub';
  try {
    const res = await fetch('/api/hospital/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'addBranch', branch: branch.trim(), city: city.trim() })
    });
    const updated = await res.json();
    currentHospitalData = updated;
    currentHospitalBranch = updated.branchCode;
    const setBranch = document.getElementById('setBranchName');
    if (setBranch) setBranch.value = updated.branch || '';
    updateHeaderBranding(updated);
    renderHospitalBranchesList(updated.branches || []);
    syncLicensingUi(updated);
    showToast(`Added & activated branch: ${updated.branch} (${updated.branchCode})`, 'success');
  } catch (err) {
    showToast('Failed to add branch tenant: ' + err, 'error');
  }
}

async function saveHospitalSettings(e) {
  if (e) e.preventDefault();
  const name = document.getElementById('setHospitalName')?.value;
  const branch = document.getElementById('setBranchName')?.value;
  const address = document.getElementById('setAddress')?.value;
  const contact = document.getElementById('setContact')?.value;
  const hotline = document.getElementById('setHotline')?.value;
  const gstin = document.getElementById('setGstin')?.value;
  const currency = document.getElementById('setCurrency')?.value;

  try {
    const res = await fetch('/api/hospital/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, branch, address, contact, hotline, gstin, currency })
    });
    const updated = await res.json();
    currentHospitalData = updated;
    updateHeaderBranding(updated);
    applyWhiteLabelToPrintables(updated);
    renderHospitalBranchesList(updated.branches || []);
    calculateBillTotals();
    if (globalBills.length) loadBillsData();
    if (globalMedicines.length) applyPharmacyFilters();
    loadStats();
    showToast('Hospital profile, GSTIN & currency applied across invoices!', 'success');
  } catch (err) {
    showToast('Failed to save hospital settings: ' + err, 'error');
  }
}

function onSwitchUserRole(roleCode) {
  const roleMeta = {
    CMO: { avatar: 'CMO', label: 'Chief Medical Officer', desc: 'Chief Medical Officer (Dr. Rajesh Sharma)' },
    ADMIN: { avatar: 'ADM', label: 'Hospital Ops Director', desc: 'Hospital Operations Director (Super Admin)' },
    NURSE: { avatar: 'NUR', label: 'Head Nurse • Triage', desc: 'Head Nurse (Triage & Ward Supervisor)' },
    PHARMACIST: { avatar: 'RX', label: 'Pharmacy Lead', desc: 'Head Pharmacist (Drug Logistics Lead)' },
    BILLING: { avatar: 'FIN', label: 'Billing & TPA Lead', desc: 'Billing & Accounts Manager (TPA Lead)' }
  };
  const info = roleMeta[roleCode] || { avatar: 'DR', label: roleCode, desc: roleCode };
  const avatarEl = document.getElementById('userRoleAvatar');
  const statusEl = document.getElementById('userRoleStatusText');
  if (avatarEl) avatarEl.textContent = info.avatar;
  if (statusEl) statusEl.textContent = info.label;
  showToast(`Active session role: ${info.desc}`, 'success');
}

function syncLicensingUi(data = currentHospitalData) {
  const tierRaw = (data?.tier || 'Enterprise Multi-Tenant').trim();
  let normalizedKey = 'ENTERPRISE';
  if (tierRaw.toLowerCase().includes('starter')) normalizedKey = 'STARTER';
  else if (tierRaw.toLowerCase().includes('professional')) normalizedKey = 'PRO';

  const branchCount = Array.isArray(data?.branches) ? data.branches.length : 3;
  const bedCount = globalBeds?.length || 16;
  const docCount = globalDoctors?.length || 6;

  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setText('licSubscribedPlan', tierRaw);
  setText('licBranchCount', `${branchCount} Branch${branchCount === 1 ? '' : 'es'}`);
  setText('licBranchSub', normalizedKey === 'STARTER' ? '1 facility included' : normalizedKey === 'PRO' ? 'Up to 3 branches' : 'Unlimited branches enabled');
  setText('licBedsQuota', normalizedKey === 'STARTER' ? `${bedCount} / 5` : normalizedKey === 'PRO' ? `${bedCount} / 25` : `${bedCount} / Unlimited`);
  setText('licDoctorSeats', normalizedKey === 'STARTER' ? `${docCount} / 3` : normalizedKey === 'PRO' ? `${docCount} / 15` : `${docCount} / Unlimited`);

  const navBadge = document.getElementById('navBadgeLicensing');
  if (navBadge) navBadge.textContent = normalizedKey === 'STARTER' ? 'START' : normalizedKey === 'PRO' ? 'PRO' : 'ENT';

  const tierPill = document.getElementById('headerTierLabel');
  if (tierPill) tierPill.textContent = normalizedKey === 'STARTER' ? 'Starter Tier' : normalizedKey === 'PRO' ? 'Pro Tier' : 'Enterprise Tier';

  const tabBtns = {
    STARTER: document.getElementById('licBtnStarter'),
    PRO: document.getElementById('licBtnPro'),
    ENTERPRISE: document.getElementById('licBtnEnterprise'),
  };
  const modalBtns = {
    STARTER: document.getElementById('modalLicBtnStarter'),
    PRO: document.getElementById('modalLicBtnPro'),
    ENTERPRISE: document.getElementById('modalLicBtnEnterprise'),
  };

  Object.entries(tabBtns).forEach(([k, btn]) => {
    if (!btn) return;
    if (k === normalizedKey) {
      btn.textContent = '✓ Current Active Tier';
      btn.className = 'mt-6 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition';
    } else {
      btn.textContent = k === 'STARTER' ? 'Switch to Starter' : k === 'PRO' ? 'Switch to Professional' : 'Switch to Enterprise';
      btn.className = 'mt-6 w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl transition';
    }
  });

  Object.entries(modalBtns).forEach(([k, btn]) => {
    if (!btn) return;
    if (k === normalizedKey) {
      btn.textContent = 'Current Active Plan ✓';
      btn.className = 'w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm';
    } else {
      btn.textContent = k === 'ENTERPRISE' ? 'Select Enterprise Tier' : `Select ${k === 'PRO' ? 'Professional' : 'Starter'} Plan`;
      btn.className = 'w-full py-2.5 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-sky-600 hover:text-white rounded-xl text-xs font-bold text-slate-800 dark:text-white transition';
    }
  });
}

// -------------------------------------------------------------
// INTERACTIVE BED WARD CONTROLS & MODALS
// -------------------------------------------------------------
let currentManagingBed = null;

function openBedAdmitModal(bedId) {
  openBedStatusModal(bedId, 'OCCUPIED');
}

function openBedStatusModal(bedId, forceStatus = null) {
  const bed = (typeof globalBeds !== 'undefined' ? globalBeds : []).find(b => b.id === bedId);
  if (!bed) {
    toggleBed(bedId, 'AVAILABLE');
    return;
  }
  currentManagingBed = bed;

  const modal = document.getElementById('bedStatusModal');
  if (!modal) return;
  document.getElementById('modalBedId').value = bed.id;
  document.getElementById('modalBedTitle').textContent = `${bed.id} (${bed.ward} Ward)`;
  document.getElementById('modalBedWardBadge').textContent = bed.ward;
  document.getElementById('modalBedPatientDesc').textContent = bed.patientName ? `Assigned to: ${bed.patientName} (${bed.patientId || 'INPATIENT'})` : 'Vacant (No patient assigned)';

  const targetStatus = forceStatus || bed.status;
  document.getElementById('modalBedStatusSelect').value = targetStatus;

  // Populate Patient Dropdown with registered patients (unassigned first)
  const patSel = document.getElementById('modalBedPatientSelect');
  const customInput = document.getElementById('modalBedCustomPatient');
  if (patSel) {
    const sorted = [...globalPatients].sort((a, b) => {
      const aHas = a.bedId ? 1 : 0;
      const bHas = b.bedId ? 1 : 0;
      return aHas - bHas;
    });
    patSel.innerHTML =
      sorted.map((p) => {
        const tag = p.bedId ? ` [Currently: ${p.bedId}]` : ' [Needs Bed]';
        return `<option value="${p.id}">${p.name} (${p.id})${tag}</option>`;
      }).join('') +
      `<option value="__CUSTOM__">-- Enter Walk-in / New Patient Name --</option>`;

    if (bed.patientId && globalPatients.some((p) => p.id === bed.patientId)) {
      patSel.value = bed.patientId;
    } else if (bed.patientName) {
      patSel.value = '__CUSTOM__';
      if (customInput) customInput.value = bed.patientName;
    } else if (sorted.length > 0) {
      patSel.value = sorted[0].id;
      if (customInput) customInput.value = '';
    } else {
      patSel.value = '__CUSTOM__';
    }
  }

  onBedModalStatusChange();
  onBedPatientSelectChange();

  const disBtn = document.getElementById('modalBedDischargeBtn');
  if (disBtn) {
    disBtn.style.display = bed.status === 'OCCUPIED' ? 'inline-block' : 'none';
  }

  modal.classList.remove('hidden');
}

function onBedModalStatusChange() {
  const status = document.getElementById('modalBedStatusSelect')?.value;
  const sec = document.getElementById('modalBedPatientSection');
  if (sec) {
    if (status === 'OCCUPIED') {
      sec.classList.remove('hidden');
    } else {
      sec.classList.add('hidden');
    }
  }
}

function onBedPatientSelectChange() {
  const val = document.getElementById('modalBedPatientSelect')?.value;
  const wrap = document.getElementById('modalBedCustomPatientWrap');
  if (wrap) {
    if (val === '__CUSTOM__') {
      wrap.classList.remove('hidden');
    } else {
      wrap.classList.add('hidden');
    }
  }
}

async function submitBedStatusModal(e) {
  if (e) e.preventDefault();
  const bedId = document.getElementById('modalBedId').value;
  const newStatus = document.getElementById('modalBedStatusSelect').value;

  let patientId = '';
  let patientName = '';

  if (newStatus === 'OCCUPIED') {
    const selVal = document.getElementById('modalBedPatientSelect')?.value;
    if (selVal === '__CUSTOM__') {
      patientName = document.getElementById('modalBedCustomPatient')?.value.trim() || '';
    } else if (selVal) {
      const p = globalPatients.find((item) => item.id === selVal);
      if (p) {
        patientId = p.id;
        patientName = p.name;
      }
    }
    if (!patientName) {
      showToast('Please select or enter a patient name to assign this bed.', 'error');
      return;
    }
  }

  document.getElementById('bedStatusModal').classList.add('hidden');
  await toggleBed(bedId, newStatus, patientId, patientName);
}

async function dischargeBedPatient() {
  if (!currentManagingBed) return;
  document.getElementById('bedStatusModal').classList.add('hidden');
  await toggleBed(currentManagingBed.id, 'SANITIZING');
  showToast(`Bed ${currentManagingBed.id} cleared and set to SANITIZING turnover.`, 'info');
}

// -------------------------------------------------------------
// PHARMACY RESTOCK & DONATE BLOOD MODAL HANDLERS
// -------------------------------------------------------------
function openRestockModal(medId) {
  const m = (typeof globalMedicines !== 'undefined' ? globalMedicines : []).find((item) => item.id === medId);
  if (!m) return;
  document.getElementById('restockMedId').value = m.id;
  document.getElementById('restockMedName').textContent = `${m.name} (${m.dosage})`;
  document.getElementById('restockCurrentStock').textContent = m.stockQuantity;
  document.getElementById('restockQty').value = 50;
  document.getElementById('restockMedModal').classList.remove('hidden');
}

async function submitRestock(event) {
  event.preventDefault();
  const id = document.getElementById('restockMedId').value;
  const qty = parseInt(document.getElementById('restockQty').value, 10);
  try {
    const res = await fetch('/api/pharmacy/restock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity: qty })
    });
    const result = await res.json();
    if (result.success) {
      document.getElementById('restockMedModal').classList.add('hidden');
      showToast(`Restocked +${qty} units successfully!`, 'success');
      loadPharmacyData();
      loadStats();
    } else {
      showToast('Failed to restock: ' + (result.error || 'Server error'), 'error');
    }
  } catch (err) {
    showToast('Failed to restock: ' + err, 'error');
  }
}

async function submitDonateBlood(event) {
  event.preventDefault();
  const donor = document.getElementById('donorName').value.trim();
  const phone = document.getElementById('donorPhone')?.value.trim() || 'N/A';
  const bg = document.getElementById('donorBloodGroup').value;
  const units = parseInt(document.getElementById('donorUnits').value, 10) || 1;
  const screening = document.getElementById('donorScreening')?.value || 'CLEARED';

  try {
    const res = await fetch('/api/bloodbank/donate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        donorName: donor,
        phone: phone,
        bloodGroup: bg,
        units: units,
        screeningStatus: screening,
      }),
    });
    const result = await res.json();
    if (res.ok && result.success) {
      document.getElementById('donateBloodModal').classList.add('hidden');
      const form = document.getElementById('donateBloodForm');
      if (form) form.reset();
      showToast(`Recorded +${units} unit(s) ${bg} donation from ${donor} (${result.donation?.id || 'SAVED'}).`, 'success');
      loadBloodBankData();
      loadStats();
    } else {
      showToast(result.error || 'Failed to record donation.', 'error');
    }
  } catch (err) {
    showToast('Failed to record blood donation: ' + err, 'error');
  }
}

// -------------------------------------------------------------
// COMMERCIAL SAAS PRICING & SUBSCRIPTION MODAL
// -------------------------------------------------------------
function openPricingModal() {
  const modal = document.getElementById('pricingModal');
  if (modal) modal.classList.remove('hidden');
}

function closePricingModal() {
  const modal = document.getElementById('pricingModal');
  if (modal) modal.classList.add('hidden');
}

async function selectSubscriptionTier(tierName, monthlyPrice) {
  closePricingModal();
  try {
    const res = await fetch('/api/hospital/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: tierName })
    });
    if (res.ok) {
      currentHospitalData = await res.json();
      syncLicensingUi(currentHospitalData);
    }
  } catch (e) {}
  showToast(`Switched hospital plan to ${tierName} (${monthlyPrice}/mo). Active features updated!`, 'success');
}

// -------------------------------------------------------------
// CLINICAL STARTUP BOOT ANIMATION & TELEMETRY SEQUENCE
// -------------------------------------------------------------
let bootSequenceTimer = null;

function initBootSequence() {
  playBootSequence();

  // Allow Esc key to dismiss immediately
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const overlay = document.getElementById('clinicalBootOverlay');
      if (overlay && !overlay.classList.contains('boot-finished') && overlay.style.display !== 'none') {
        dismissBootAnimation(true);
      }
    }
  });
}

function playBootSequence() {
  const overlay = document.getElementById('clinicalBootOverlay');
  if (!overlay) return;

  if (bootSequenceTimer) clearTimeout(bootSequenceTimer);

  overlay.style.display = 'flex';
  overlay.classList.remove('boot-finished');

  const logMsg = document.getElementById('bootLogMessage');
  const percentVal = document.getElementById('bootPercentVal');
  const progressBar = document.getElementById('bootProgressBar');
  const hrVal = document.getElementById('bootHrVal');

  const steps = [
    { at: 0, pct: 15, msg: 'Initializing MedCore OS Kernel (Virtual Threads)...', hr: 72 },
    { at: 350, pct: 40, msg: 'Calibrating ICU Telemetry & Bedside Monitors...', hr: 74 },
    { at: 750, pct: 68, msg: 'Synchronizing Multi-Facility Campuses [Apex, City Heart, Sunrise]...', hr: 75 },
    { at: 1150, pct: 89, msg: 'Loading Pharmacological Drug Interaction Safety Rules...', hr: 76 },
    { at: 1450, pct: 100, msg: 'All Clinical Systems Nominal • Entering Command Center...', hr: 74 },
  ];

  steps.forEach((step) => {
    setTimeout(() => {
      if (logMsg) logMsg.textContent = step.msg;
      if (percentVal) percentVal.textContent = step.pct + '%';
      if (progressBar) progressBar.style.width = step.pct + '%';
      if (hrVal) hrVal.textContent = step.hr;
    }, step.at);
  });

  bootSequenceTimer = setTimeout(() => {
    dismissBootAnimation(false);
  }, 1850);
}

function dismissBootAnimation(instant = false) {
  const overlay = document.getElementById('clinicalBootOverlay');
  if (!overlay) return;

  overlay.classList.add('boot-finished');
  setTimeout(() => {
    overlay.style.display = 'none';
    const authScreen = document.getElementById('authScreen');
    if (authScreen && !authScreen.classList.contains('hidden')) {
      authScreen.classList.remove('auth-animate-in');
      void authScreen.offsetWidth;
      authScreen.classList.add('auth-animate-in');
    }
  }, instant ? 200 : 650);
}

function replayBootSequence() {
  playBootSequence();
}

// -------------------------------------------------------------
// ENTERPRISE AUTHENTICATION GATE & SESSION MANAGEMENT
// -------------------------------------------------------------
const AUTH_DEMO_DIRECTORY = {
  ADMIN: { email: 'admin@medcore.org', pass: 'MedCore@2026', role: 'ADMIN' },
  CMO: { email: 'rajesh.sharma@medcore.org', pass: 'MedCore@2026', role: 'CMO' },
  NURSE: { email: 'nurse.triage@medcore.org', pass: 'MedCore@2026', role: 'NURSE' },
  PHARMACIST: { email: 'pharmacy@medcore.org', pass: 'MedCore@2026', role: 'PHARMACIST' },
  BILLING: { email: 'billing@medcore.org', pass: 'MedCore@2026', role: 'BILLING' }
};

let selectedAuthRole = 'CMO';

function getStoredAuthSession() {
  try {
    const raw = sessionStorage.getItem('medcore_session') || localStorage.getItem('medcore_session');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function initAuthGate() {
  const authScreen = document.getElementById('authScreen');
  if (!authScreen) return;

  const session = getStoredAuthSession();
  if (session && session.authenticated) {
    authScreen.classList.add('hidden');
    applyAuthenticatedRole(session.role || 'CMO', true);
  } else {
    authScreen.classList.remove('hidden', 'auth-exiting');
    selectAuthRole(selectedAuthRole);
  }
}

function selectAuthRole(role) {
  selectedAuthRole = role || 'CMO';
  document.querySelectorAll('#authRoleGrid .auth-role-pill').forEach((btn) => {
    const isMatch = btn.getAttribute('data-auth-role') === selectedAuthRole;
    btn.classList.toggle('active', isMatch);
  });

  const meta = AUTH_DEMO_DIRECTORY[selectedAuthRole] || AUTH_DEMO_DIRECTORY.CMO;
  const staffInput = document.getElementById('authStaffId');
  if (staffInput) {
    staffInput.placeholder = meta.email;
    const currentVal = staffInput.value.trim().toLowerCase();
    const isKnownDemoEmail = Object.values(AUTH_DEMO_DIRECTORY).some((d) => d.email === currentVal);
    if (isKnownDemoEmail) {
      staffInput.value = meta.email;
    }
  }
  clearAuthError();
}

function fillDemoCredentials() {
  const meta = AUTH_DEMO_DIRECTORY[selectedAuthRole] || AUTH_DEMO_DIRECTORY.CMO;
  const staffInput = document.getElementById('authStaffId');
  const pwInput = document.getElementById('authPassword');
  if (staffInput) staffInput.value = meta.email;
  if (pwInput) pwInput.value = meta.pass;
  clearAuthError();
}

function toggleAuthPasswordVisibility() {
  const pwInput = document.getElementById('authPassword');
  const btn = document.getElementById('authTogglePwBtn');
  if (!pwInput) return;
  const isPassword = pwInput.type === 'password';
  pwInput.type = isPassword ? 'text' : 'password';
  if (btn) btn.textContent = isPassword ? '🙈' : '👁️';
}

function clearAuthError() {
  const banner = document.getElementById('authErrorBanner');
  if (banner) banner.classList.add('hidden');
}

function triggerAuthError(message) {
  const banner = document.getElementById('authErrorBanner');
  const textEl = document.getElementById('authErrorText');
  const card = document.getElementById('authGlassCard');

  if (textEl) textEl.textContent = message || 'Invalid clinical credentials.';
  if (banner) banner.classList.remove('hidden');

  if (card) {
    card.classList.remove('auth-shake');
    void card.offsetWidth;
    card.classList.add('auth-shake');
  }
}

function resetAuthSubmitButton() {
  const btn = document.getElementById('authSubmitBtn');
  const label = document.getElementById('authSubmitLabel');
  if (!btn) return;
  btn.disabled = false;
  btn.classList.remove('from-emerald-600', 'to-emerald-500');
  btn.classList.add('from-sky-600', 'via-sky-500', 'to-teal-500');
  if (label) label.innerHTML = 'Authenticate &amp; Enter MedCore OS &rarr;';
}

function applyAuthenticatedRole(roleCode, silent = false) {
  const roleSelect = document.getElementById('userRoleSelect');
  if (roleSelect && roleCode) {
    roleSelect.value = roleCode;
  }
  if (silent) {
    const roleMeta = {
      CMO: { avatar: 'CMO', label: 'Chief Medical Officer' },
      ADMIN: { avatar: 'ADM', label: 'Hospital Ops Director' },
      NURSE: { avatar: 'NUR', label: 'Head Nurse • Triage' },
      PHARMACIST: { avatar: 'RX', label: 'Pharmacy Lead' },
      BILLING: { avatar: 'FIN', label: 'Billing & TPA Lead' }
    };
    const info = roleMeta[roleCode] || { avatar: 'DR', label: roleCode };
    const avatarEl = document.getElementById('userRoleAvatar');
    const statusEl = document.getElementById('userRoleStatusText');
    if (avatarEl) avatarEl.textContent = info.avatar;
    if (statusEl) statusEl.textContent = info.label;
  } else if (typeof onSwitchUserRole === 'function') {
    onSwitchUserRole(roleCode);
  }
}

async function handleAuthLogin(event) {
  if (event) event.preventDefault();
  clearAuthError();

  const staffId = document.getElementById('authStaffId')?.value.trim() || '';
  const password = document.getElementById('authPassword')?.value || '';
  const branch = document.getElementById('authBranchSelect')?.value || 'HOSP-001';
  const remember = document.getElementById('authRememberSession')?.checked || false;

  if (!staffId || !password) {
    triggerAuthError('Please enter your Staff ID and clinical passcode (or use Fill Demo Credentials).');
    return;
  }

  const btn = document.getElementById('authSubmitBtn');
  const label = document.getElementById('authSubmitLabel');
  if (btn) btn.disabled = true;
  if (label) label.innerHTML = '<span class="auth-spinner inline-block"></span><span>Verifying Clinical Credentials...</span>';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        staffId,
        password,
        role: selectedAuthRole,
        branch
      })
    });
    const data = await res.json();

    if (!res.ok || !data.authenticated) {
      resetAuthSubmitButton();
      triggerAuthError(data.error || 'Authentication failed. Check your Staff ID and passcode.');
      return;
    }

    if (btn) {
      btn.classList.remove('from-sky-600', 'via-sky-500', 'to-teal-500');
      btn.classList.add('from-emerald-600', 'to-emerald-500');
    }
    if (label) {
      label.innerHTML = '<span>✅ Access Granted • Initializing Command Shell...</span>';
    }

    const sessionPayload = JSON.stringify({
      authenticated: true,
      role: data.role || selectedAuthRole,
      staffName: data.staffName || 'Clinical Staff',
      badgeId: data.badgeId || 'MC-001',
      branch: data.branch || branch
    });
    sessionStorage.setItem('medcore_session', sessionPayload);
    if (remember) {
      localStorage.setItem('medcore_session', sessionPayload);
    } else {
      localStorage.removeItem('medcore_session');
    }

    applyAuthenticatedRole(data.role || selectedAuthRole, false);
    if (branch && typeof currentHospitalBranch !== 'undefined' && branch !== currentHospitalBranch && typeof switchHospitalBranch === 'function') {
      switchHospitalBranch(branch);
    }
    loadStats();
    loadPatientsData();
    loadDoctorsAndAppointments();
    loadBedsData();
    loadTriageData();

    setTimeout(() => {
      const authScreen = document.getElementById('authScreen');
      if (authScreen) {
        authScreen.classList.add('auth-exiting');
        setTimeout(() => {
          authScreen.classList.add('hidden');
          authScreen.classList.remove('auth-exiting', 'auth-animate-in');
          resetAuthSubmitButton();
          window.dispatchEvent(new Event('resize'));
        }, 450);
      }
    }, 520);
  } catch (err) {
    resetAuthSubmitButton();
    triggerAuthError('Unable to reach MedCore authentication service.');
  }
}

function signOutMedCore() {
  sessionStorage.removeItem('medcore_session');
  localStorage.removeItem('medcore_session');

  if (typeof toggleMobileSidebar === 'function') {
    toggleMobileSidebar(false);
  }
  const pwInput = document.getElementById('authPassword');
  if (pwInput) {
    pwInput.value = '';
    pwInput.type = 'password';
  }
  const toggleBtn = document.getElementById('authTogglePwBtn');
  if (toggleBtn) toggleBtn.textContent = '👁️';

  clearAuthError();
  resetAuthSubmitButton();

  const authScreen = document.getElementById('authScreen');
  if (authScreen) {
    authScreen.classList.remove('hidden', 'auth-exiting', 'auth-animate-in');
    void authScreen.offsetWidth;
    authScreen.classList.add('auth-animate-in');
  }
  showToast('Session locked. Please authenticate to re-enter MedCore OS.', 'info');
}

