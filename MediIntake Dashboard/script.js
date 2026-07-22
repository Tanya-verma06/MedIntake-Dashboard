// Paste your deployed Google Apps Script Web App /exec URL here.
const APPS_SCRIPT_API_URL = "https://script.google.com/macros/s/AKfycbzqptV_6ZhGIhL_j7l3s7FbJp_HVAD8CG98fUSB9e-LrXeCQpyvdG64mkK1fouuYAEDaw/exec";
const AUTO_REFRESH_MS = 30000;

let allPatients = [];
let activeFilter = "All";
let searchTerm = "";

const FIELD_ALIASES = {
  caseId: ["Case ID", "CaseID", "case_id"],
  name: ["Patient Name", "Full Name", "Name"],
  age: ["Age"],
  appointmentDate: ["Appointment Date"],
  complaint: ["Chief Complaint", "Reason for Visit"],
  duration: ["Symptom Duration", "Extracted Duration"],
  severity: ["Severity", "Extracted Severity", "Standardized Severity"],
  medications: ["Current Medications", "Extracted Medications", "Medications"],
  allergies: ["Allergies", "Extracted Allergies"],
  urgency: ["Urgency"],
  specialty: ["Likely Specialty", "Specialty"],
  confidence: ["AI Confidence", "Confidence"],
  status: ["Processing Status", "Status"],
  needsReview: ["Needs Nurse Review"],
  reviewReason: ["Nurse Review Reason", "Missing Information", "Contradiction Details"],
  brief: ["Doctor Brief"],
  briefUrl: ["Doctor Brief URL", "Document URL"],
  processedAt: ["Processed At", "Timestamp"]
};

document.addEventListener("DOMContentLoaded", () => {
  setupTheme();
  setupClock();
  setupRippleAndGlow();
  setupFilters();
  setupSearch();
  setupActions();
  loadDashboardData();
  setInterval(loadDashboardData, AUTO_REFRESH_MS);
});

function field(patient, aliasKey) {
  const aliases = FIELD_ALIASES[aliasKey] || [];
  for (const key of aliases) {
    const value = patient?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

async function loadDashboardData(showSuccessToast = false) {
  if (!APPS_SCRIPT_API_URL || APPS_SCRIPT_API_URL.includes("PASTE_YOUR")) {
    showLoadError("Paste your Apps Script /exec URL at the top of script.js.");
    return;
  }

  setLoading(true);
  try {
    const response = await fetch(`${APPS_SCRIPT_API_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const result = await response.json();
    if (result.success === false) throw new Error(result.message || "API returned an error");

    allPatients = Array.isArray(result.patients)
      ? result.patients
      : Array.isArray(result.data)
        ? result.data
        : Array.isArray(result)
          ? result
          : [];

    updateSummaryCards();
    applyFiltersAndRender();
    renderNurseReview();
    renderSpecialtyChart();
    updateLastSynced();
    removeSkeletons();

    if (showSuccessToast) showToast("Dashboard data refreshed.", "success");
  } catch (error) {
    console.error("Dashboard data error:", error);
    showLoadError(`Unable to load live data: ${error.message}`);
  } finally {
    setLoading(false);
  }
}

function updateSummaryCards() {
  const todayKey = new Date().toLocaleDateString("en-CA");
  const todayCount = allPatients.filter(p => {
    const raw = field(p, "appointmentDate") || field(p, "processedAt");
    if (!raw) return true;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? true : d.toLocaleDateString("en-CA") === todayKey;
  }).length;

  const urgent = allPatients.filter(p => normalize(field(p, "urgency")) === "urgent" || normalize(field(p, "urgency")) === "emergency").length;
  const nurseReview = allPatients.filter(isNurseReview).length;
  const completed = allPatients.filter(p => {
    const status = normalize(field(p, "status"));
    return status === "completed" || Boolean(field(p, "briefUrl")) || Boolean(field(p, "brief"));
  }).length;

  setText("today-patients", todayCount);
  setText("urgent-cases", urgent);
  setText("nurse-review-count", nurseReview);
  setText("completed-briefs", completed);

  const bell = document.querySelector(".notification-icon .badge");
  if (bell) bell.textContent = urgent + nurseReview;
}

function applyFiltersAndRender() {
  const filtered = allPatients.filter(patient => {
    const urgency = normalize(field(patient, "urgency"));
    const status = normalize(field(patient, "status"));
    const matchesFilter = activeFilter === "All"
      || (activeFilter === "Needs Nurse Review" && isNurseReview(patient))
      || urgency === normalize(activeFilter)
      || status === normalize(activeFilter);

    const haystack = [
      field(patient, "caseId"), field(patient, "name"), field(patient, "complaint"),
      field(patient, "specialty"), field(patient, "urgency"), field(patient, "status")
    ].join(" ").toLowerCase();

    return matchesFilter && haystack.includes(searchTerm.toLowerCase());
  });
  renderPatientTable(filtered);
}

function renderPatientTable(patients) {
  const tbody = document.getElementById("patient-table-body");
  if (!tbody) return;

  if (!patients.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No matching patient records found.</td></tr>';
    return;
  }

  tbody.innerHTML = patients.map((patient, index) => {
    const confidence = confidencePercent(field(patient, "confidence"));
    const urgency = field(patient, "urgency") || "Unclassified";
    const status = field(patient, "status") || "Processing";
    const briefUrl = field(patient, "briefUrl");
    const actionLabel = isNurseReview(patient) ? "Review" : "View Brief";

    return `
      <tr class="table-row-anim">
        <td><strong>${escapeHtml(field(patient, "name") || "Unknown Patient")}</strong><small class="case-id-small">${escapeHtml(field(patient, "caseId"))}</small></td>
        <td>${escapeHtml(field(patient, "age") || "—")}</td>
        <td>${escapeHtml(field(patient, "complaint") || "Not available")}</td>
        <td><span class="${urgencyBadgeClass(urgency)}">${escapeHtml(displayUrgency(urgency))}</span></td>
        <td>${escapeHtml(field(patient, "specialty") || "General Medicine")}</td>
        <td><div class="confidence-bar"><div class="fill ${confidence >= 80 ? "green" : "yellow"}" style="width:${confidence}%"></div></div> ${confidence}%</td>
        <td><span class="status-indicator ${isNurseReview(patient) ? "status-pending" : "status-ready"}"></span> ${escapeHtml(status)}</td>
        <td><button class="btn-view ${isNurseReview(patient) ? "outline" : ""} btn-ripple" data-patient-index="${allPatients.indexOf(patient)}">${actionLabel}</button>${briefUrl ? `<a class="brief-link" href="${safeUrl(briefUrl)}" target="_blank" rel="noopener noreferrer" title="Open generated document"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ""}</td>
      </tr>`;
  }).join("");

  tbody.querySelectorAll("[data-patient-index]").forEach(button => {
    button.addEventListener("click", () => showPatientBrief(allPatients[Number(button.dataset.patientIndex)]));
  });
}

function showPatientBrief(patient) {
  if (!patient) return;
  setText("brief-name", field(patient, "name") || "Unknown Patient");
  setText("brief-id", field(patient, "caseId") ? `ID: ${field(patient, "caseId")}` : "Case ID unavailable");
  setText("brief-cc", field(patient, "complaint") || "Not available");
  setText("brief-duration", field(patient, "duration") || "Not available");
  setText("brief-severity", field(patient, "severity") || "Not available");
  setText("brief-medications", field(patient, "medications") || "None reported");
  setText("brief-allergies", field(patient, "allergies") || "None reported");
  setText("brief-summary", field(patient, "brief") || field(patient, "reviewReason") || "Doctor brief is not available yet.");
  document.getElementById("brief-container")?.scrollIntoView({ behavior: "smooth", block: "center" });
  showToast(`Loaded brief for ${field(patient, "name") || "patient"}.`, "info");
}

function renderNurseReview() {
  const list = document.getElementById("review-list");
  const reviewPatients = allPatients.filter(isNurseReview);
  setText("review-case-count", `${reviewPatients.length} ${reviewPatients.length === 1 ? "Case" : "Cases"}`);
  if (!list) return;

  if (!reviewPatients.length) {
    list.innerHTML = '<div class="empty-state">No nurse-review cases.</div>';
    return;
  }

  list.innerHTML = reviewPatients.slice(0, 5).map(patient => `
    <div class="review-item">
      <div class="review-meta"><strong>${escapeHtml(field(patient, "name") || "Unknown Patient")} (${escapeHtml(field(patient, "age") || "—")})</strong><span class="time">${escapeHtml(relativeTime(field(patient, "processedAt")))}</span></div>
      <p class="issue">AI Flag: ${escapeHtml(field(patient, "reviewReason") || "Manual review required.")}</p>
      <button class="btn-action btn-ripple review-preview" data-patient-index="${allPatients.indexOf(patient)}">View Case</button>
    </div>`).join("");

  list.querySelectorAll(".review-preview").forEach(button => {
    button.addEventListener("click", () => showPatientBrief(allPatients[Number(button.dataset.patientIndex)]));
  });
}

function renderSpecialtyChart() {
  const counts = {};
  allPatients.forEach(p => {
    const specialty = field(p, "specialty") || "Other";
    counts[specialty] = (counts[specialty] || 0) + 1;
  });

  const entries = Object.entries(counts).sort((a,b) => b[1] - a[1]);
  const top = entries.slice(0, 3);
  const otherCount = entries.slice(3).reduce((sum, [,count]) => sum + count, 0);
  if (otherCount) top.push(["Other", otherCount]);

  setText("specialty-total", allPatients.length);
  const legend = document.getElementById("specialty-legend");
  const donut = document.getElementById("animated-donut");
  if (!legend || !donut || !allPatients.length) {
    if (legend) legend.innerHTML = '<div class="empty-state">No specialty data yet.</div>';
    if (donut) donut.style.background = "conic-gradient(var(--border-color) 0 100%)";
    return;
  }

  const colors = ["var(--primary-blue)", "var(--warning)", "var(--danger)", "var(--success)"];
  let cumulative = 0;
  const segments = [];
  legend.innerHTML = top.map(([name, count], i) => {
    const pct = Math.round((count / allPatients.length) * 100);
    const start = cumulative;
    cumulative += pct;
    segments.push(`${colors[i]} ${start}% ${cumulative}%`);
    return `<div class="legend-item"><span class="dot" style="background:${colors[i]}"></span> ${escapeHtml(name)} (${pct}%)</div>`;
  }).join("");
  if (cumulative < 100 && segments.length) segments[segments.length - 1] = segments[segments.length - 1].replace(/\d+%$/, "100%");
  donut.style.background = `conic-gradient(${segments.join(",")})`;
}

function setupFilters() {
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter || btn.textContent.trim();
      applyFiltersAndRender();
    });
  });
}

function setupSearch() {
  document.getElementById("patient-search")?.addEventListener("input", event => {
    searchTerm = event.target.value.trim();
    applyFiltersAndRender();
  });
}

function setupActions() {
  document.getElementById("refresh-data-btn")?.addEventListener("click", () => loadDashboardData(true));
  document.getElementById("export-csv-btn")?.addEventListener("click", exportCsv);
}

function exportCsv() {
  if (!allPatients.length) return showToast("No patient data to export.", "info");
  const headers = Array.from(new Set(allPatients.flatMap(Object.keys)));
  const csv = [headers, ...allPatients.map(p => headers.map(h => p[h] ?? ""))]
    .map(row => row.map(csvCell).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `medintake-dashboard-${new Date().toISOString().slice(0,10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("CSV exported successfully.", "success");
}

function isNurseReview(patient) {
  const needs = normalize(field(patient, "needsReview"));
  const status = normalize(field(patient, "status"));
  return ["true", "yes", "1"].includes(needs) || status.includes("nurse review");
}

function urgencyBadgeClass(urgency) {
  const u = normalize(urgency);
  if (u === "urgent" || u === "emergency") return "badge-urgent";
  if (u === "same-day" || u === "same day") return "badge-sameday";
  return "badge-routine";
}

function displayUrgency(value) {
  return value.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function confidencePercent(value) {
  const n = Number(String(value).replace("%", ""));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n <= 1 ? n * 100 : n)));
}

function relativeTime(value) {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return "Recently";
  const minutes = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000));
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  return d.toLocaleDateString();
}

function updateLastSynced() {
  const el = document.getElementById("last-updated");
  if (el) el.textContent = `Synced ${new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"})}`;
}

function showLoadError(message) {
  const tbody = document.getElementById("patient-table-body");
  if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="empty-state error-state">${escapeHtml(message)}</td></tr>`;
  showToast(message, "error");
  removeSkeletons();
}

function setLoading(isLoading) {
  document.getElementById("refresh-data-btn")?.classList.toggle("is-loading", isLoading);
}

function removeSkeletons() {
  document.querySelectorAll(".skeleton").forEach(el => el.classList.remove("skeleton"));
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function normalize(value) { return String(value || "").trim().toLowerCase(); }
function safeUrl(value) { try { const u = new URL(value); return ["http:","https:"].includes(u.protocol) ? u.href : "#"; } catch { return "#"; } }
function csvCell(value) { const s = String(value ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s; }
function escapeHtml(value) { return String(value || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;"); }

function setupTheme() {
  const themeBtn = document.getElementById("theme-toggle");
  if (!themeBtn) return;
  const html = document.documentElement;
  const icon = themeBtn.querySelector("i");
  const apply = theme => { html.dataset.theme = theme; localStorage.setItem("theme", theme); icon.className = theme === "light" ? "fa-solid fa-moon" : "fa-solid fa-sun"; };
  apply(localStorage.getItem("theme") || "dark");
  themeBtn.addEventListener("click", () => apply(html.dataset.theme === "dark" ? "light" : "dark"));
}

function setupClock() {
  const tick = () => {
    const now = new Date();
    setText("current-date", now.toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric"}));
    setText("live-clock", now.toLocaleTimeString("en-US", {hour:"numeric",minute:"2-digit",second:"2-digit"}));
    const h = now.getHours();
    setText("greeting", `${h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening"}, Dr. Sharma`);
  };
  tick(); setInterval(tick, 1000);
}

function setupRippleAndGlow() {
  document.addEventListener("mousedown", event => {
    const button = event.target.closest(".btn-ripple");
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    button.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
  document.querySelectorAll(".glow-card").forEach(card => card.addEventListener("mousemove", e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mouse-x", `${e.clientX-r.left}px`);
    card.style.setProperty("--mouse-y", `${e.clientY-r.top}px`);
  }));
}

window.showToast = function(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const icon = type === "success" ? "fa-circle-check" : type === "error" ? "fa-circle-exclamation" : "fa-circle-info";
  toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = "0"; setTimeout(() => toast.remove(), 400); }, 3500);
};
