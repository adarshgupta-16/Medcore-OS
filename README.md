# MedCore OS – Clinical Command & Hospital Intelligence Platform (HMS 2.0)

A high-performance, full-stack Hospital Management System engineered in **Java 21 (Zero External Dependencies)** with a modern **Healthcare SaaS Command Center** web client.

---

## 📁 Decoupled Architecture (`/web`)

The frontend application code is strictly separated for clean maintainability:
* [`web/index.html`](file:///C:/Users/gupta/.gemini/antigravity/scratch/hospital-management-system/web/index.html) — High-legibility semantic HTML markup, accessible modals, and print drawers.
* [`web/style.css`](file:///C:/Users/gupta/.gemini/antigravity/scratch/hospital-management-system/web/style.css) — Custom SaaS theme styles, Inter typography hierarchy, real-time ECG animations, and print media rules.
* [`web/app.js`](file:///C:/Users/gupta/.gemini/antigravity/scratch/hospital-management-system/web/app.js) — Client-side state manager, real-time search, filtering, pagination, REST API communication, and toast feedback.

---

## 🌟 Core System Modules

1. **Light / Dark Theme Support & Executive Visual Charts:**
   * Pristine, modern medical white/slate interface by default with soft blue (`#0284c7`) and teal (`#0d9488`) accents.
   * Interactive **Chart.js Visual Analytics**: 7-Day Patient Admissions vs. Discharges Line Trend and Ward Bed Capacity Distribution Donut chart.
   * Seamless one-click toggle to Dark Command Center mode in the navigation bar.

2. **Global Command Palette Spotlight (<kbd>Ctrl</kbd> + <kbd>K</kbd>):**
   * Instant universal spotlight search: press <kbd>Ctrl</kbd> + <kbd>K</kbd> anywhere or click the search bar.
   * Search across all 12 patients, 6 physicians, pharmacy medicines, beds, and jump directly to any clinical module.

3. **Hospital Pharmacy & Medicine Inventory:**
   * Real-time stock tracking with automated **Low Stock** and **Critical Depletion** status alerts.
   * Interactive bedside drug dispensing workflow with instant stock deduction.
   * Restock shortcut (+50 units) and "+ Add Medication SKU" modal.

4. **Blood Bank & Transfusion Logistics:**
   * Live cryo-storage inventories across all 8 ABO/Rh blood groups (`A+`, `A-`, `B+`, `B-`, `O+`, `O-`, `AB+`, `AB-`) with shortage alerts.
   * One-click Donor Collection (+1 Unit) button.
   * Emergency cross-match requisition engine with instant dispatch fulfillment.

5. **Advanced Patient Directory & Electronic Medical Records (EMR):**
   * Multi-field real-time search (by Name, ID like `PAT-101`, Phone, Condition, Department, Doctor).
   * Multi-criteria filters: Department, Clinical Status (`ADMITTED`, `ACTIVE`, `UNDER_TREATMENT`, `DISCHARGED`), and Attending Doctor.
   * Sortable columns and customizable pagination.
   * Full CRUD operations: Register Patient, Edit Demographics/Condition, Delete Record, and View Complete EMR Chart.
   * Comprehensive EMR Chart Drawer cross-referencing all linked appointments, diagnostic lab reports, and billing history.

6. **Interconnected Realistic Patient Personas:**
   * 12 realistic patients across Cardiology, Neurology, Pulmonology, Orthopedics, Nephrology, Gastroenterology, and General Surgery.
   * Coherent clinical relationships across admissions, doctor assignments, lab investigations, bed ward allocations, and billing invoices.

7. **Doctor Directory & Appointment Scheduling:**
   * 6 attending specialists across major clinical specialties with contact details, room numbers, and live availability.
   * Interactive appointment scheduling with one-click status transitions (`SCHEDULED` ➔ `COMPLETED` / `CANCELLED`).

8. **Smart Emergency Triage Engine (ESI 1 to 5):**
   * Emergency Severity Index (ESI) calculator prioritizing patients dynamically based on vital signs (HR, SpO2, BP, Temperature, Pain Scale) and acute symptoms.

9. **Live Bed Ward & Allocation Management:**
   * 16 hospital beds across 4 wards: **Intensive Care Unit (ICU)**, **Emergency Trauma Bay (ER)**, **General Medical Ward**, and **High Dependency Unit (HDU)**.
   * Live status tracking (`AVAILABLE`, `OCCUPIED`, `SANITIZING`) with instant occupancy calculations.

10. **Real-Time ICU Telemetry & Vitals Monitor:**
    * Continuous multi-parameter vital signs streaming (HR, SpO2, BP, MAP, Temperature).
    * High-resolution animated Lead II ECG waveform visualizer.

11. **Clinical Pharmacotherapy & Drug Safety Engine:**
    * Automated contraindication screening checking CYP450 drug-drug interactions (e.g. Warfarin + NSAIDs) and patient allergy alerts.

12. **Inpatient Invoicing & Financial Settlement:**
    * Calculates stay duration, bed charges, doctor fees, medication costs, lab tests, and 5% GST.
    * One-click **Pay & Settle** workflow updating hospital revenue in real time.
    * Printable GST Tax Invoices formatted for standard print/PDF export.

13. **Diagnostic Pathology & Laboratory Investigations:**
    * Automated biomarker range evaluation with instant panic value detection (`PANIC_VALUE`, `CRITICAL`, `NORMAL`).
    * Pre-configured clinical templates (Troponin-I, WBC Count, Serum Creatinine, Platelet Count).
    * Official printable NABL-accredited diagnostic laboratory reports.

14. **Discharge Summaries & Continuity Care Plans:**
    * Comprehensive discharge certificates with clinical hospital course, discharge vitals, discharge medications (Rx), dietary advice, and emergency warning flags.
    * Printable official discharge certificates.

15. **Hospital Compliance Audit & RFC-4180 CSV Exporters:**
    * Executive analytics scorecard with revenue reconciliation.
    * Multi-dataset RFC-4180 CSV exporter (Billing, Patients, Pharmacy, Blood Bank, Beds, Triage) with in-browser preview and clipboard copy.
    * Official printable Hospital Operations Compliance Certificate.

---

## 🚀 How to Run in VS Code

### Option 1: Terminal (Recommended)
1. Open terminal (`Ctrl + \``) inside the project folder:
   ```powershell
   .\run.bat
   ```
   *(Or on PowerShell: `.\run.ps1`)*
2. The browser will launch automatically at:
   👉 **http://localhost:8080**
3. Press <kbd>Ctrl</kbd> + <kbd>F5</kbd> in your browser to hard refresh and load the new styles and scripts!

### Option 2: Run via VS Code
1. Open [`src/com/hospital/Main.java`](file:///C:/Users/gupta/.gemini/antigravity/scratch/hospital-management-system/src/com/hospital/Main.java).
2. Click **Run Java** (or press <kbd>F5</kbd>).
3. Open **http://localhost:8080** in your web browser.
