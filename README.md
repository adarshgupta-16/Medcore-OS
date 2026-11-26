# MedCore OS — Multi-Specialty Hospital Command Center

[![Live Demo on Render](https://img.shields.io/badge/Live%20Demo-medcore--os--voyv.onrender.com-0284c7?style=for-the-badge&logo=render)](https://medcore-os-voyv.onrender.com/)
[![Java 21+](https://img.shields.io/badge/Backend-Java%2021%2B%20HttpServer-0d9488?style=for-the-badge&logo=openjdk)](#architecture--tech-stack)
[![SQLite JDBC](https://img.shields.io/badge/Database-SQLite%20JDBC%20(WAL%20%2B%20ACID)-059669?style=for-the-badge&logo=sqlite)](#architecture--tech-stack)

A full-stack **Hospital Management & Clinical Operations System** built with a lightweight **Java 21+ Virtual Threads HTTP server**, **SQLite JDBC persistence**, and a **Clinical Ivory / Surgical Command Midnight (Light & Dark)** SaaS frontend featuring **15 integrated hospital modules**, an **animated clinical login portal**, real-time **Chart.js** analytics, and one-click **Docker / Render** deployment.

> **Live Website:** https://medcore-os-voyv.onrender.com/  
> *(Note: Hosted on Render's free tier — if the service has been idle for 15+ minutes, allow ~30–50 seconds on the first load for the container to wake up.)*

---

## ✨ What's New & Implemented

### 1. Clinical Boot Sequence & Animated Login Portal (`#authScreen`)
* **Startup Boot Telemetry:** Smooth SVG Lead II ECG sweep, pulsing vitals monitor, and progress log leading cleanly into authentication (`ESC` or **Skip Intro** supported).
* **Enterprise Split-Screen Login Gate (`POST /api/auth/login`):**
  * Deep midnight showcase panel with animated grid, ambient orbs, scanline, compliance chips, and live-style central telemetry bus.
  * Frosted-glass authentication card supporting **Light & Dark themes**, role selector pills, show/hide passcode toggle, facility branch selector, shake animation + inline error feedback (`401`), session persistence (`sessionStorage` / optional `localStorage`), and **Lock / Sign Out** controls in both the top header and sidebar footer.
  * **1-Click Demo Fill (`MedCore@2026`):**

| Clinical Role | Demo Email | Staff Badge ID | Passcode |
| :--- | :--- | :--- | :--- |
| **Admin Ops (`ADMIN`)** | `admin@medcore.org` | `MC-ADM-001` | `MedCore@2026` |
| **Chief Physician (`CMO`)** | `rajesh.sharma@medcore.org` | `MC-CMO-001` | `MedCore@2026` |
| **ICU / Triage Nurse (`NURSE`)** | `nurse.triage@medcore.org` | `MC-NUR-004` | `MedCore@2026` |
| **Pharmacy Lead (`PHARMACIST`)** | `pharmacy@medcore.org` | `MC-RX-002` | `MedCore@2026` |
| **Billing Lead (`BILLING`)** | `billing@medcore.org` | `MC-FIN-003` | `MedCore@2026` |

### 2. Core Hospital Modules (15 Integrated Views)
1. **Overview Dashboard & Global Search (<kbd>Ctrl</kbd> + <kbd>K</kbd>):** 7 live KPI cards, Quick Action menu, Spotlight search across patients, physicians, medicines, beds, and all modules, plus live Chart.js 7-day Admissions vs. Discharges & Ward Capacity graphs.
2. **Patients Directory & EMR:** Real-time search, multi-filter (department, status, attending physician), sorting, pagination, auto-matched specialist assignment by department, validated bed editing (preventing double-booking), and **printable EMR Charts**.
3. **Doctors & Consultations:** Interactive physician duty toggles (`Available`, `In Surgery`, `On Call`), smart patient consultation suggestions indicating which patients need a specialist, slot conflict checks, and status transitions (`SCHEDULED` → `COMPLETED` / `CANCELLED`).
4. **Emergency Triage Engine (ESI 1–5):** Dynamic ESI priority calculation from vitals & acute symptoms, 5-tier ESI criteria cards, standing criteria notes, manual queue ordering controls, and instant doctor assignment / treatment completion.
5. **Ward & ICU Telemetry Monitor:** Multi-parameter vitals console (HR, SpO2, BP, MAP, Temp) with Lead II ECG animation and occupied/vacant room badges.
6. **Live Ward Beds:** 16 beds across **ICU**, **Emergency**, **General**, and **HDU** wards (`AVAILABLE`, `OCCUPIED`, `SANITIZING`, `MAINTENANCE`) with live occupancy sync.
7. **Pharmacy & Inventory:** Stock depletion alerts (`In Stock`, `Low Stock`, `Critical`), transactional bedside dispensing, quick restock (`+50`), and new SKU creation.
8. **Blood Bank Reserves:** 8 ABO/Rh blood group inventories with visual fill indicators, donor collection logs, and transactional cross-match request fulfillment.
9. **Drug Safety Checker:** Bidirectional drug-drug interaction screening, duplicate-therapy alerts (`MODERATE`), and patient allergy contraindication checks (`DrugSafetyEngine`).
10. **Billing & Checkout Gateway:** Itemized inpatient invoices (bed charges, doctor fees, meds, labs, GST), interactive **Checkout Modal** with payment method tabs & QR code generation, and printable tax invoices.
11. **Diagnostic Labs:** Automated biomarker range evaluation detecting both low and high `PANIC_VALUE` / `CRITICAL` thresholds with printable lab reports.
12. **Discharge Summaries:** Full clinical course, vitals, multiline medications, dietary/warning advice, and printable discharge certificates.
13. **Reports & RFC-4180 CSV Exports:** Revenue reconciliation scorecard, in-browser CSV preview/download across datasets, and printable compliance audit reports.
14. **Hospital White-Label Settings:** Multi-campus branch switcher & new campus creation, custom branding, GSTIN, and multi-currency formatting (`INR`, `USD`, `EUR`, `GBP`, `AED`) synced across billing and printouts.
15. **SaaS Licensing:** Interactive tier switcher persisted to SQLite.

### 3. Security & Backend Hardening
* **Path Traversal Prevention:** Static file serving strictly enforces normalized paths under `web/` and sets `Cache-Control: no-store`.
* **Strict HTTP Method Routing & RFC-8259 JSON Escaping:** Shared [JsonUtil.java](src/com/hospital/model/JsonUtil.java) serializer and finite-state request body parser across all endpoints (`405 Method Not Allowed` on unsupported methods).
* **SQLite Concurrency & ACID Transactions:** `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout=5000`, `PRAGMA foreign_keys=ON`, and atomic commit/rollback transactions for pharmacy dispensing, blood bank fulfillment, and blood donations.

---

## 🛠️ Architecture & Tech Stack

```text
hospital-management-system/
├── Dockerfile                          # Multi-platform Java 21 container build (Render-ready)
├── run.bat / run.ps1                   # One-click local Windows & PowerShell launchers
├── lib/                                # sqlite-jdbc-3.54.1.0.jar & SLF4J drivers
├── src/com/hospital/
│   ├── Main.java                       # Entry point with dynamic PORT env support (default 8080)
│   ├── server/
│   │   └── HospitalWebServer.java      # Virtual-thread HttpServer, static files & /api/* routes
│   ├── service/
│   │   ├── HospitalDataService.java    # Core domain orchestration & live statistics
│   │   ├── JdbcDatabaseManager.java    # SQLite schema, seed data & ACID transactions
│   │   ├── DrugSafetyEngine.java       # Contraindication, duplicate & allergy screening
│   │   └── TriageEngine.java           # Emergency Severity Index (ESI 1–5) rules
│   └── model/                          # 13 domain models + shared JsonUtil serializer
└── web/
    ├── index.html                      # Boot overlay, animated login portal, 15 modules & print modals
    ├── style.css                       # Light/Dark design tokens, ECG & login animations, print rules
    └── app.js                          # Session gate, state cache, Chart.js, QR billing & API client
```

> `data/hospital.db` is automatically created and seeded with realistic sample data on first startup.

---

## 🚀 Run Locally

### Option 1: Windows Batch / PowerShell
```powershell
# Command Prompt / Explorer:
.\run.bat

# Or PowerShell:
.\run.ps1
```
Then open **http://localhost:8080** in your browser (press <kbd>Ctrl</kbd> + <kbd>F5</kbd> if updating from an older cached version).

### Option 2: Docker (Same as Render Deployment)
```bash
docker build -t medcore-os .
docker run -p 8080:8080 medcore-os
```
Then visit **http://localhost:8080**.

### Option 3: VS Code
Open [src/com/hospital/Main.java](src/com/hospital/Main.java) and run **Launch Hospital Server** (<kbd>F5</kbd>) using the included [.vscode/launch.json](.vscode/launch.json).

---

## ⚠️ Demo Scope Note
**MedCore OS** is designed as a full-stack academic, portfolio, and interactive demonstration project. Its login endpoint uses seeded demo staff credentials and sample clinical records; before storing real-world patient data in production, replace demo auth with database-backed hashed credentials, per-route session/JWT enforcement, PostgreSQL, and HTTPS-enforced compliance controls.
