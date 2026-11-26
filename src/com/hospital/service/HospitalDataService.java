package com.hospital.service;

import com.hospital.model.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public class HospitalDataService {

    private static HospitalDataService instance;

    private final Map<String, Patient> patients = new ConcurrentHashMap<>();
    private final Map<String, Doctor> doctors = new ConcurrentHashMap<>();
    private final Map<String, Bed> beds = new ConcurrentHashMap<>();
    private final List<Appointment> appointments = Collections.synchronizedList(new ArrayList<>());
    private final List<TriageRecord> triageQueue = Collections.synchronizedList(new ArrayList<>());
    private final List<Bill> bills = Collections.synchronizedList(new ArrayList<>());
    private final List<LabReport> labReports = Collections.synchronizedList(new ArrayList<>());
    private final List<DischargeSummary> dischargeSummaries = Collections.synchronizedList(new ArrayList<>());
    private final Map<String, Medicine> medicines = new ConcurrentHashMap<>();
    private final Map<String, BloodInventory> bloodInventory = new ConcurrentHashMap<>();
    private final List<BloodRequest> bloodRequests = Collections.synchronizedList(new ArrayList<>());
    private final List<BloodDonation> bloodDonations = Collections.synchronizedList(new ArrayList<>());
    private final List<PharmacyDispenseLog> dispenseLogs = Collections.synchronizedList(new ArrayList<>());

    private final AtomicInteger patientCounter = new AtomicInteger(112);
    private final AtomicInteger appointmentCounter = new AtomicInteger(508);
    private final AtomicInteger triageCounter = new AtomicInteger(15);
    private final AtomicInteger billCounter = new AtomicInteger(1006);
    private final AtomicInteger labCounter = new AtomicInteger(806);
    private final AtomicInteger dischargeCounter = new AtomicInteger(903);
    private final AtomicInteger medicineCounter = new AtomicInteger(108);
    private final AtomicInteger bloodRequestCounter = new AtomicInteger(203);
    private final AtomicInteger bloodDonationCounter = new AtomicInteger(303);
    private final AtomicInteger dispenseCounter = new AtomicInteger(403);

    // Multi-Hospital SaaS White-label & Licensing Settings
    private String hospitalName = "MedCore Multi-Specialty Hospital";
    private String branchName = "Apex Super-Specialty [Main Campus]";
    private String branchCode = "HOSP-001";
    private String hospitalAddress = "Plot 42, Healthcare City, South Sector, Metro 400076";
    private String hospitalContact = "+91 22 4580 9000";
    private String emergencyHotline = "108 / +91 99999 11222";
    private String gstin = "27AAAAA0000A1Z5";
    private String hospitalCurrency = "INR";
    private String subscriptionTier = "Enterprise Multi-Tenant";
    private String licenseKey = "MEDCORE-2026-ENT-9942";
    private String subscriptionExpiry = "2027-11-24";

    private final List<String[]> networkBranches = Collections.synchronizedList(new ArrayList<>(Arrays.asList(
        new String[]{"HOSP-001", "Apex Super-Specialty [Main Campus]", "Metro Central", "ACTIVE"},
        new String[]{"HOSP-002", "City Heart & Emergency Center", "North Hub", "ACTIVE"},
        new String[]{"HOSP-003", "Sunrise Mother & Child Specialty", "West Valley", "ACTIVE"}
    )));

    private final JdbcDatabaseManager db = new JdbcDatabaseManager();

    private HospitalDataService() {
        if (db.hasSeededData()) {
            loadFromDatabase();
        } else {
            seedInitialData();
            persistAllSeedData();
        }
    }

    private void persistAllSeedData() {
        db.saveHospitalSettings(branchCode, hospitalName, branchName, hospitalAddress, hospitalContact, emergencyHotline, gstin, hospitalCurrency, subscriptionTier, licenseKey, subscriptionExpiry);
        for (Doctor d : doctors.values()) db.saveDoctor(d);
        for (Bed b : beds.values()) db.saveBed(b);
        for (Patient p : patients.values()) db.savePatient(p);
        for (Appointment a : appointments) db.saveAppointment(a);
        for (TriageRecord t : triageQueue) db.saveTriage(t);
        for (Bill b : bills) db.saveBill(b);
        for (LabReport l : labReports) db.saveLabReport(l);
        for (DischargeSummary d : dischargeSummaries) db.saveDischargeSummary(d);
        for (Medicine m : medicines.values()) db.saveMedicine(m);
        for (PharmacyDispenseLog log : dispenseLogs) db.saveDispenseLog(log);
        for (BloodInventory bi : bloodInventory.values()) db.saveBloodInventory(bi);
        for (BloodRequest r : bloodRequests) db.saveBloodRequest(r);
        for (BloodDonation don : bloodDonations) db.saveBloodDonation(don);
        System.out.println("[JDBC] Seeded initial MedCore OS dataset into SQLite (data/hospital.db).");
    }

    private void loadFromDatabase() {
        String[] settings = db.loadHospitalSettings();
        if (settings != null && settings.length >= 10) {
            if (settings[0] != null) this.branchCode = settings[0];
            if (settings[1] != null) this.hospitalName = settings[1];
            if (settings[2] != null) this.branchName = settings[2];
            if (settings[3] != null) this.hospitalAddress = settings[3];
            if (settings[4] != null) this.hospitalContact = settings[4];
            if (settings[5] != null) this.emergencyHotline = settings[5];
            if (settings[6] != null) this.gstin = settings[6];
            if (settings[7] != null) this.subscriptionTier = settings[7];
            if (settings[8] != null) this.licenseKey = settings[8];
            if (settings[9] != null) this.subscriptionExpiry = settings[9];
            if (settings.length >= 11 && settings[10] != null && !settings[10].isBlank()) {
                this.hospitalCurrency = settings[10];
            }

            boolean migratedBrand = false;
            if ("AuraCare Multi-Specialty Hospital".equals(this.hospitalName)) {
                this.hospitalName = "MedCore Multi-Specialty Hospital";
                migratedBrand = true;
            }
            if ("AURA-2026-ENT-9942".equals(this.licenseKey)) {
                this.licenseKey = "MEDCORE-2026-ENT-9942";
                migratedBrand = true;
            }
            if (migratedBrand) {
                db.saveHospitalSettings(branchCode, hospitalName, branchName, hospitalAddress, hospitalContact, emergencyHotline, gstin, hospitalCurrency, subscriptionTier, licenseKey, subscriptionExpiry);
            }
        }

        for (Doctor d : db.loadAllDoctors()) doctors.put(d.getId(), d);
        for (Bed b : db.loadAllBeds()) beds.put(b.getId(), b);
        for (Patient p : db.loadAllPatients()) {
            patients.put(p.getId(), p);
            syncCounter(patientCounter, p.getId());
        }
        List<Appointment> loadedApts = db.loadAllAppointments();
        loadedApts.sort(Comparator.comparingInt((Appointment a) -> extractNumericId(a.getId())).reversed());
        appointments.addAll(loadedApts);
        for (Appointment a : appointments) syncCounter(appointmentCounter, a.getId());

        triageQueue.addAll(db.loadAllTriage());
        for (TriageRecord t : triageQueue) syncCounter(triageCounter, t.getId());

        List<Bill> loadedBills = db.loadAllBills();
        loadedBills.sort(Comparator.comparingInt((Bill b) -> extractNumericId(b.getId())).reversed());
        bills.addAll(loadedBills);
        for (Bill b : bills) syncCounter(billCounter, b.getId());

        List<LabReport> loadedLabs = db.loadAllLabReports();
        loadedLabs.sort(Comparator.comparingInt((LabReport l) -> extractNumericId(l.getId())).reversed());
        labReports.addAll(loadedLabs);
        for (LabReport l : labReports) syncCounter(labCounter, l.getId());

        List<DischargeSummary> loadedDischarges = db.loadAllDischarges();
        loadedDischarges.sort(Comparator.comparingInt((DischargeSummary d) -> extractNumericId(d.getId())).reversed());
        dischargeSummaries.addAll(loadedDischarges);
        for (DischargeSummary d : dischargeSummaries) syncCounter(dischargeCounter, d.getId());

        for (Medicine m : db.loadAllMedicines()) {
            medicines.put(m.getId(), m);
            syncCounter(medicineCounter, m.getId());
        }

        List<PharmacyDispenseLog> loadedLogs = db.loadAllDispenseLogs();
        loadedLogs.sort(Comparator.comparingInt((PharmacyDispenseLog l) -> extractNumericId(l.getId())).reversed());
        dispenseLogs.addAll(loadedLogs);
        for (PharmacyDispenseLog log : dispenseLogs) syncCounter(dispenseCounter, log.getId());

        for (BloodInventory bi : db.loadAllBloodInventory()) bloodInventory.put(bi.getBloodGroup(), bi);

        List<BloodRequest> loadedBr = db.loadAllBloodRequests();
        loadedBr.sort(Comparator.comparingInt((BloodRequest r) -> extractNumericId(r.getId())).reversed());
        bloodRequests.addAll(loadedBr);
        for (BloodRequest r : bloodRequests) syncCounter(bloodRequestCounter, r.getId());

        List<BloodDonation> loadedDon = db.loadAllBloodDonations();
        loadedDon.sort(Comparator.comparingInt((BloodDonation d) -> extractNumericId(d.getId())).reversed());
        bloodDonations.addAll(loadedDon);
        for (BloodDonation don : bloodDonations) syncCounter(bloodDonationCounter, don.getId());

        System.out.printf("[JDBC] Loaded %d patients, %d beds, %d invoices, %d medicines from SQLite (data/hospital.db).%n",
            patients.size(), beds.size(), bills.size(), medicines.size());
    }

    private void syncCounter(AtomicInteger counter, String id) {
        int val = extractNumericId(id);
        counter.accumulateAndGet(val, Math::max);
    }

    private int extractNumericId(String id) {
        if (id == null) return 0;
        int dash = id.lastIndexOf('-');
        if (dash >= 0 && dash + 1 < id.length()) {
            try {
                return Integer.parseInt(id.substring(dash + 1));
            } catch (NumberFormatException ignored) { }
        }
        return 0;
    }

    public static synchronized HospitalDataService getInstance() {
        if (instance == null) {
            instance = new HospitalDataService();
        }
        return instance;
    }

    private void seedInitialData() {
        // -------------------------------------------------------------
        // 1. SEED SPECIALIST CONSULTANTS & ATTENDING PHYSICIANS
        // -------------------------------------------------------------
        doctors.put("DOC-01", new Doctor("DOC-01", "Dr. Rajesh Sharma", "Director of Interventional Cardiology", "Cardiology", "Available", 16, "+91 98101 22334", "r.sharma@medcore.org", "OPD Suite 204"));
        doctors.put("DOC-02", new Doctor("DOC-02", "Dr. Ananya Patel", "Head of Neurology & Neuro-Critical Care", "Neurology", "In Surgery", 12, "+91 98202 33445", "a.patel@medcore.org", "OPD Suite 301"));
        doctors.put("DOC-03", new Doctor("DOC-03", "Dr. Vikram Seth", "Chief of Trauma & Orthopedic Surgery", "Emergency Medicine", "On Call", 18, "+91 98303 44556", "v.seth@medcore.org", "Trauma Bay Room 108"));
        doctors.put("DOC-04", new Doctor("DOC-04", "Dr. Priya Nair", "Senior Consultant Pulmonologist", "Pulmonology", "Available", 10, "+91 98404 55667", "p.nair@medcore.org", "Chest Clinic Suite 305"));
        doctors.put("DOC-05", new Doctor("DOC-05", "Dr. Sameer Sen", "Consultant Nephrologist & Transplant", "Nephrology", "Available", 14, "+91 98505 66778", "s.sen@medcore.org", "Renal OPD Suite 210"));
        doctors.put("DOC-06", new Doctor("DOC-06", "Dr. Neha Kulkarni", "Laparoscopic Surgeon & Gastro Lead", "Gastroenterology", "Available", 11, "+91 98606 77889", "n.kulkarni@medcore.org", "Surgical OPD Room 112"));

        // -------------------------------------------------------------
        // 2. SEED HOSPITAL WARDS & BED INVENTORY (16 BEDS)
        // -------------------------------------------------------------
        // Intensive Care Unit (ICU)
        beds.put("ICU-101", new Bed("ICU-101", "ICU", "OCCUPIED", "PAT-101", "Rohan Mehta"));
        beds.put("ICU-102", new Bed("ICU-102", "ICU", "OCCUPIED", "PAT-102", "Suman Lata"));
        beds.put("ICU-103", new Bed("ICU-103", "ICU", "OCCUPIED", "PAT-106", "Sunita Rao"));
        beds.put("ICU-104", new Bed("ICU-104", "ICU", "SANITIZING", null, null));

        // Emergency Trauma Bay (ER)
        beds.put("ER-201", new Bed("ER-201", "EMERGENCY", "OCCUPIED", "PAT-103", "Amit Verma"));
        beds.put("ER-202", new Bed("ER-202", "EMERGENCY", "OCCUPIED", "PAT-109", "Vikramaditya Rathore"));
        beds.put("ER-203", new Bed("ER-203", "EMERGENCY", "AVAILABLE", null, null));
        beds.put("ER-204", new Bed("ER-204", "EMERGENCY", "AVAILABLE", null, null));

        // General Medical Ward (GEN)
        beds.put("GEN-301", new Bed("GEN-301", "GENERAL", "OCCUPIED", "PAT-104", "Sneha Kapoor"));
        beds.put("GEN-302", new Bed("GEN-302", "GENERAL", "OCCUPIED", "PAT-105", "Kabir Khan"));
        beds.put("GEN-303", new Bed("GEN-303", "GENERAL", "OCCUPIED", "PAT-107", "Rajeshwar Gupta"));
        beds.put("GEN-304", new Bed("GEN-304", "GENERAL", "AVAILABLE", null, null));

        // High Dependency Unit / Special Care (HDU)
        beds.put("HDU-401", new Bed("HDU-401", "HDU", "AVAILABLE", null, null));
        beds.put("HDU-402", new Bed("HDU-402", "HDU", "SANITIZING", null, null));
        beds.put("HDU-403", new Bed("HDU-403", "HDU", "AVAILABLE", null, null));
        beds.put("HDU-404", new Bed("HDU-404", "HDU", "AVAILABLE", null, null));

        // -------------------------------------------------------------
        // 3. SEED REALISTIC PATIENTS DIRECTORY (12 DIVERSE PERSONAS)
        // -------------------------------------------------------------
        patients.put("PAT-101", new Patient("PAT-101", "Rohan Mehta", 58, "Male", "O+", "+91 98765 43210", 
            "Acute ST-Elevation Myocardial Infarction", "ADMITTED", "ICU-101", "Cardiology", "Dr. Rajesh Sharma", "2026-11-18", 
            "Hypertension (8 yrs), Dyslipidemia. Heavy smoker. Primary PCI with DES deployed in proximal LAD."));

        patients.put("PAT-102", new Patient("PAT-102", "Suman Lata", 64, "Female", "B+", "+91 98111 22334", 
            "Severe Bacterial Pneumonia with Type-1 Hypoxia", "ADMITTED", "ICU-102", "Pulmonology", "Dr. Priya Nair", "2026-11-17", 
            "Type 2 Diabetes (12 yrs), Bronchial Asthma. IV Meropenem & HFNC oxygen support ongoing."));

        patients.put("PAT-103", new Patient("PAT-103", "Amit Verma", 32, "Male", "A+", "+91 97222 33445", 
            "Right Femur Diaphyseal Fracture (RTA)", "ADMITTED", "ER-201", "Emergency Medicine", "Dr. Vikram Seth", "2026-11-20", 
            "No prior chronic illness. Post-emergency closed reduction & IMILN interlocking nailing."));

        patients.put("PAT-104", new Patient("PAT-104", "Sneha Kapoor", 27, "Female", "AB+", "+91 96333 44556", 
            "Post-Emergency Laparoscopic Appendectomy", "ADMITTED", "GEN-301", "General Surgery", "Dr. Vikram Seth", "2026-11-19", 
            "No known drug allergies. Ambulatory, surgical port dressing clean, afebrile, tolerating soft diet."));

        patients.put("PAT-105", new Patient("PAT-105", "Kabir Khan", 45, "Male", "O-", "+91 95444 55667", 
            "Refractory Essential Hypertension & Crisis", "UNDER_TREATMENT", "GEN-302", "Cardiology", "Dr. Rajesh Sharma", "2026-11-21", 
            "Chronic work-related stress, borderline dyslipidemia. BP responding well to dual ACEi/CCB titration."));

        patients.put("PAT-106", new Patient("PAT-106", "Sunita Rao", 51, "Female", "B+", "+91 94555 66778", 
            "Acute Left MCA Ischemic Stroke with Dysphasia", "ADMITTED", "ICU-103", "Neurology", "Dr. Ananya Patel", "2026-11-20", 
            "Atrial Fibrillation, prior TIA in 2024. IV thrombolysis window passed; started on dual antiplatelets and neuro-rehab."));

        patients.put("PAT-107", new Patient("PAT-107", "Rajeshwar Gupta", 62, "Male", "A-", "+91 93666 77889", 
            "Chronic Kidney Disease Stage 4 with Hyperkalemia", "ADMITTED", "GEN-303", "Nephrology", "Dr. Sameer Sen", "2026-11-19", 
            "Longstanding Diabetic Nephropathy, GFR 22 mL/min. Electrolyte stabilization & hemodialysis vascular access plan."));

        patients.put("PAT-108", new Patient("PAT-108", "Meera Sengupta", 38, "Female", "O+", "+91 92777 88990", 
            "Acute Bronchial Asthma Exacerbation", "ACTIVE", null, "Pulmonology", "Dr. Priya Nair", "2026-11-22", 
            "Extrinsic asthma since childhood. Nebulized with bronchodilators in Day-care, peak flow improving."));

        patients.put("PAT-109", new Patient("PAT-109", "Vikramaditya Rathore", 49, "Male", "B-", "+91 91888 99001", 
            "Acute Biliary Pancreatitis & Cholelithiasis", "UNDER_TREATMENT", "ER-202", "Gastroenterology", "Dr. Neha Kulkarni", "2026-11-21", 
            "Mild fatty liver disease. Serum amylase/lipase elevated 4x normal. Vigorous hydration & pain management active."));

        patients.put("PAT-110", new Patient("PAT-110", "Pooja Nair", 34, "Female", "A+", "+91 90999 00112", 
            "Gestational Diabetes with Mild Pre-eclampsia", "ACTIVE", null, "Gastroenterology", "Dr. Neha Kulkarni", "2026-11-22", 
            "Primigravida at 32 weeks gestation. Routine fetal surveillance non-stress test reassuring. Diet controlled."));

        patients.put("PAT-111", new Patient("PAT-111", "Harish Chawla", 71, "Male", "AB-", "+91 99000 11223", 
            "Congestive Cardiac Failure (NYHA Class III)", "DISCHARGED", null, "Cardiology", "Dr. Rajesh Sharma", "2026-11-15", 
            "Ischemic cardiomyopathy, EF 30%, ICD in-situ. Successfully stabilized on Sacubitril/Valsartan and Spironolactone."));

        patients.put("PAT-112", new Patient("PAT-112", "Anjali Deshmukh", 22, "Female", "O+", "+91 98112 33441", 
            "Cervical Spine Soft Tissue Sprain (Sports)", "DISCHARGED", null, "Emergency Medicine", "Dr. Vikram Seth", "2026-11-21", 
            "Collegiate athlete. Neuro exams normal, cervical collar issued with NSAIDs and physical therapy guidance."));

        // -------------------------------------------------------------
        // 4. SEED MATCHED APPOINTMENTS
        // -------------------------------------------------------------
        appointments.add(new Appointment("APT-501", "Rohan Mehta", "Dr. Rajesh Sharma", "Cardiology", "2026-11-23", "10:30 AM", "SCHEDULED"));
        appointments.add(new Appointment("APT-502", "Sneha Kapoor", "Dr. Vikram Seth", "Emergency Medicine", "2026-11-23", "11:45 AM", "SCHEDULED"));
        appointments.add(new Appointment("APT-503", "Sunita Rao", "Dr. Ananya Patel", "Neurology", "2026-11-24", "02:15 PM", "SCHEDULED"));
        appointments.add(new Appointment("APT-504", "Meera Sengupta", "Dr. Priya Nair", "Pulmonology", "2026-11-24", "03:30 PM", "SCHEDULED"));
        appointments.add(new Appointment("APT-505", "Rajeshwar Gupta", "Dr. Sameer Sen", "Nephrology", "2026-11-25", "10:00 AM", "SCHEDULED"));
        appointments.add(new Appointment("APT-506", "Harish Chawla", "Dr. Rajesh Sharma", "Cardiology", "2026-11-21", "04:00 PM", "COMPLETED"));
        appointments.add(new Appointment("APT-507", "Anjali Deshmukh", "Dr. Vikram Seth", "Emergency Medicine", "2026-11-21", "01:30 PM", "COMPLETED"));

        // -------------------------------------------------------------
        // 5. SEED EMERGENCY TRIAGE QUEUE (ESI 1 TO 5)
        // -------------------------------------------------------------
        triageQueue.add(TriageEngine.evaluate("TRG-01", "Rohan Mehta", 58, 142, 84, "175/105", 38.6, 9, "Severe crushing chest pain radiating to left arm, diaphoresis"));
        triageQueue.add(TriageEngine.evaluate("TRG-02", "Suman Lata", 64, 115, 89, "130/85", 39.2, 6, "High fever, labored breathing, persistent purulent cough"));
        triageQueue.add(TriageEngine.evaluate("TRG-03", "Amit Verma", 32, 108, 97, "125/80", 37.2, 8, "Fractured femur, intense deformity, road accident"));
        triageQueue.add(TriageEngine.evaluate("TRG-04", "Sunita Rao", 51, 88, 96, "185/110", 37.0, 7, "Right-sided hemiparesis, acute facial droop, slurred speech"));
        triageQueue.add(TriageEngine.evaluate("TRG-05", "Vikramaditya Rathore", 49, 102, 98, "135/88", 38.1, 8, "Severe epigastric pain radiating to back, intractable nausea"));

        // -------------------------------------------------------------
        // 6. SEED BILLING & INVOICES
        // -------------------------------------------------------------
        bills.add(new Bill("INV-1001", "Rohan Mehta", "Dr. Rajesh Sharma", "ICU", 3, 4500.0, 2000.0, 3200.0, 2500.0, "PAID"));
        bills.add(new Bill("INV-1002", "Sneha Kapoor", "Dr. Vikram Seth", "GENERAL", 2, 1200.0, 1500.0, 1800.0, 1200.0, "PAID"));
        bills.add(new Bill("INV-1003", "Kabir Khan", "Dr. Rajesh Sharma", "GENERAL", 1, 1500.0, 1000.0, 850.0, 600.0, "PENDING"));
        bills.add(new Bill("INV-1004", "Sunita Rao", "Dr. Ananya Patel", "ICU", 2, 4500.0, 2500.0, 2400.0, 1800.0, "PAID"));
        bills.add(new Bill("INV-1005", "Amit Verma", "Dr. Vikram Seth", "EMERGENCY", 2, 2500.0, 1800.0, 2100.0, 1400.0, "PAID"));
        bills.add(new Bill("INV-1006", "Rajeshwar Gupta", "Dr. Sameer Sen", "GENERAL", 3, 1200.0, 1600.0, 1950.0, 1500.0, "PENDING"));

        // -------------------------------------------------------------
        // 7. SEED DIAGNOSTIC PATHOLOGY LAB REPORTS
        // -------------------------------------------------------------
        labReports.add(new LabReport("LAB-801", "Rohan Mehta", "Dr. Rajesh Sharma", "Cardiac Marker Panel", "High-Sensitivity Troponin-I", 0.28, "ng/mL", "< 0.04 ng/mL", true, "PANIC_VALUE", "Critical myocardial necrosis detected. Acute coronary syndrome / STEMI confirmation."));
        labReports.add(new LabReport("LAB-802", "Suman Lata", "Dr. Priya Nair", "Arterial Blood Gas (ABG)", "Arterial PaO2", 56.0, "mmHg", "75 - 100 mmHg", true, "PANIC_VALUE", "Severe type-1 respiratory failure with acute hypoxemia. High-flow oxygen therapy active."));
        labReports.add(new LabReport("LAB-803", "Amit Verma", "Dr. Vikram Seth", "Complete Blood Count (CBC)", "Platelet Count", 210000.0, "/mcL", "150,000 - 450,000 /mcL", false, "NORMAL", "Platelet count within adequate hemostatic safety threshold."));
        labReports.add(new LabReport("LAB-804", "Sneha Kapoor", "Dr. Vikram Seth", "Inflammatory Serology", "C-Reactive Protein (CRP)", 24.5, "mg/L", "< 5.0 mg/L", false, "ELEVATED", "Mild post-operative tissue inflammation."));
        labReports.add(new LabReport("LAB-805", "Rajeshwar Gupta", "Dr. Sameer Sen", "Renal Function Panel", "Serum Potassium (K+)", 6.4, "mEq/L", "3.5 - 5.0 mEq/L", true, "PANIC_VALUE", "Severe hyperkalemia. Immediate cardiac monitoring and anti-hyperkalemic measures indicated."));
        labReports.add(new LabReport("LAB-806", "Vikramaditya Rathore", "Dr. Neha Kulkarni", "Pancreatic Enzyme Profile", "Serum Lipase", 380.0, "U/L", "10 - 140 U/L", false, "ELEVATED", "Marked pancreatic enzyme elevation supporting acute pancreatitis diagnosis."));

        // -------------------------------------------------------------
        // 8. SEED CLINICAL DISCHARGE SUMMARIES
        // -------------------------------------------------------------
        dischargeSummaries.add(new DischargeSummary(
            "DS-901",
            "Rohan Mehta",
            58,
            "Male",
            "Dr. Rajesh Sharma",
            "Cardiology & Critical Care",
            "2026-11-18",
            "2026-11-22",
            "Acute ST-Elevation Myocardial Infarction (Anterior STEMI)",
            "Post-Primary PCI to LAD with Drug-Eluting Stent (DES), Resolving LV Dysfunction",
            "Presented via ED in cardiogenic crisis. Emergency angiography showed 95% proximal LAD stenosis. Successful primary angioplasty performed with 3.0 x 18 mm Everolimus-eluting stent. Post-procedure TIMI-3 flow achieved. Monitored in CCU for 72 hrs. Hemodynamically stable, pain-free, ambulating comfortably.",
            "BP: 118/76 mmHg | HR: 68 bpm (Sinus) | SpO2: 99% (RA) | Temp: 98.4°F",
            "Clinically Stable & Ambulatory",
            "1. Tab. Aspirin 75mg - 1 tab Once Daily after breakfast (Indefinite)\n2. Tab. Ticagrelor 90mg - 1 tab Twice Daily (12 Months)\n3. Tab. Atorvastatin 80mg - 1 tab at Bedtime (High-Intensity)\n4. Tab. Metoprolol Succinate 25mg - 1 tab Once Daily morning\n5. Tab. Ramipril 2.5mg - 1 tab Once Daily evening",
            "Low-sodium (<2g/day), diabetic cardiac diet. Fluid limit 1.8L/24hr. No smoking/alcohol. Daily light walking.",
            "2026-12-02",
            "Dr. Rajesh Sharma (Cardiology OPD - Room 204)",
            "CRITICAL RED FLAGS: Return to Emergency immediately if acute chest heaviness, radiation to jaw/left arm, sudden dyspnea, presyncope, or access site bleeding occurs."
        ));

        dischargeSummaries.add(new DischargeSummary(
            "DS-902",
            "Sneha Kapoor",
            27,
            "Female",
            "Dr. Vikram Seth",
            "General & Laparoscopic Surgery",
            "2026-11-19",
            "2026-11-22",
            "Acute Suppurative Appendicitis with localized peritonitis",
            "Status Post-Emergency Laparoscopic Appendectomy (Uncomplicated)",
            "Presented with severe right iliac fossa rebound pain. Emergency 3-port laparoscopic appendectomy performed under general anesthesia. Non-perforated suppurative appendix successfully excised. Minimal blood loss. Tolerating normal oral diet, fully mobile, passing flatus.",
            "BP: 112/74 mmHg | HR: 74 bpm | SpO2: 99% | Temp: 98.6°F",
            "Satisfactory / Ambulatory / Afebrile",
            "1. Tab. Amoxicillin-Clavulanate 625mg - 1 tab Twice Daily (5 Days)\n2. Tab. Paracetamol 650mg - 1 tab SOS for wound pain (Max 3/day)\n3. Tab. Pantoprazole 40mg - 1 tab Once Daily before breakfast (7 Days)\n4. Syrup Lactulose 15ml - 1 spoon at bedtime as needed",
            "High-protein, high-fiber, light non-greasy home diet. Generous oral fluids. Avoid lifting heavy weights (>5kg) for 3 weeks.",
            "2026-11-29",
            "Dr. Vikram Seth (Surgical OPD - Room 108)",
            "CRITICAL RED FLAGS: Return to Emergency if high fever (>101°F), severe abdominal rigidity, vomiting, or port site discharge/redness appears."
        ));

        dischargeSummaries.add(new DischargeSummary(
            "DS-903",
            "Harish Chawla",
            71,
            "Male",
            "Dr. Rajesh Sharma",
            "Cardiology",
            "2026-11-15",
            "2026-11-21",
            "Acute Decompensated Heart Failure with Biventricular Fluid Overload",
            "Heart Failure with Reduced Ejection Fraction (HFrEF, EF 30%), Congestion Resolved",
            "Admitted with orthopnea and bilateral pedal edema. Intravenous loop diuretic infusions given under continuous telemetry. Diuresis target reached (-4.5 kg fluid balance). Transitioned safely to oral GDMT guideline-directed heart failure therapy.",
            "BP: 114/72 mmHg | HR: 64 bpm | SpO2: 98% (RA) | JVP Normal",
            "Clinically Stable & Ambulatory",
            "1. Tab. Sacubitril/Valsartan 24/26mg - 1 tab Twice Daily\n2. Tab. Dapagliflozin 10mg - 1 tab Once Daily morning\n3. Tab. Carvedilol 6.25mg - 1 tab Twice Daily\n4. Tab. Torsemide 10mg - 1 tab Once Daily morning",
            "Strict sodium restriction (<1.5 g/day). Fluid restriction to 1.5 Liters/24h. Daily weight monitoring.",
            "2026-12-05",
            "Dr. Rajesh Sharma (Cardiology OPD - Room 204)",
            "CRITICAL RED FLAGS: Return to hospital if weight increases >1.5 kg in 2 days, nocturnal dyspnea, or severe lower extremity swelling recurs."
        ));

        // -------------------------------------------------------------
        // 9. SEED PHARMACY & MEDICINE INVENTORY
        // -------------------------------------------------------------
        medicines.put("MED-101", new Medicine("MED-101", "Atorvastatin Calcium", "Cardiology", "40mg", "Tablet", 140, 40, 18.50, "BAT-AT24A", "2028-06-30", "Sun Pharma"));
        medicines.put("MED-102", new Medicine("MED-102", "Ceftriaxone Sodium IV", "Antibiotics", "1g", "Injection", 28, 30, 85.00, "BAT-CF24B", "2027-11-30", "Cipla"));
        medicines.put("MED-103", new Medicine("MED-103", "Warfarin Sodium", "Anticoagulants", "5mg", "Tablet", 85, 30, 12.00, "BAT-WF24C", "2028-01-15", "GSK"));
        medicines.put("MED-104", new Medicine("MED-104", "Normal Saline (0.9% NaCl)", "IV Fluids", "500ml", "IV Infusion", 220, 50, 45.00, "BAT-NS24D", "2029-03-31", "Baxter"));
        medicines.put("MED-105", new Medicine("MED-105", "Metformin Hydrochloride", "Endocrinology", "500mg", "Tablet", 190, 40, 6.50, "BAT-MF24E", "2028-08-31", "Torrent"));
        medicines.put("MED-106", new Medicine("MED-106", "Enoxaparin Sodium", "Antithrombotic", "40mg/0.4ml", "Pre-filled Syringe", 14, 25, 420.00, "BAT-EN24F", "2027-09-30", "Sanofi"));
        medicines.put("MED-107", new Medicine("MED-107", "Furosemide Injection", "Diuretics", "20mg/2ml", "Ampoule", 75, 20, 22.00, "BAT-FR24G", "2028-04-30", "Lupin"));
        medicines.put("MED-108", new Medicine("MED-108", "Propofol Emulsion", "Anesthesia / Sedation", "1% 20ml", "Vial", 9, 20, 210.00, "BAT-PR24H", "2027-05-31", "AstraZeneca"));

        // -------------------------------------------------------------
        // 10. SEED BLOOD BANK INVENTORY & ACTIVE REQUESTS
        // -------------------------------------------------------------
        bloodInventory.put("A+", new BloodInventory("A+", 14, 5, "Cryo-Storage Unit A1", "2026-11-23"));
        bloodInventory.put("A-", new BloodInventory("A-", 4, 5, "Cryo-Storage Unit A2", "2026-11-23"));
        bloodInventory.put("B+", new BloodInventory("B+", 22, 5, "Cryo-Storage Unit B1", "2026-11-23"));
        bloodInventory.put("B-", new BloodInventory("B-", 3, 5, "Cryo-Storage Unit B2", "2026-11-23"));
        bloodInventory.put("O+", new BloodInventory("O+", 26, 6, "Cryo-Storage Unit O1", "2026-11-23"));
        bloodInventory.put("O-", new BloodInventory("O-", 2, 6, "Cryo-Storage Unit O2 (Universal)", "2026-11-23"));
        bloodInventory.put("AB+", new BloodInventory("AB+", 9, 4, "Cryo-Storage Unit AB1", "2026-11-23"));
        bloodInventory.put("AB-", new BloodInventory("AB-", 1, 4, "Cryo-Storage Unit AB2", "2026-11-23"));

        bloodRequests.add(new BloodRequest("BR-201", "Amit Verma", "O-", 2, "CRITICAL", "Emergency & Trauma", "Dr. Vikram Seth", "COMPLETED", "2026-11-23 08:30"));
        bloodRequests.add(new BloodRequest("BR-202", "Vikramaditya Rathore", "B+", 1, "URGENT", "Gastroenterology", "Dr. Neha Kulkarni", "APPROVED", "2026-11-23 11:15"));
        bloodRequests.add(new BloodRequest("BR-203", "Kabir Khan", "A+", 2, "ROUTINE", "Trauma & Orthopedics", "Dr. Vikram Seth", "PENDING", "2026-11-23 14:00"));

        // Seed Recent Blood Donors Registry
        bloodDonations.add(new BloodDonation("DON-301", "Arjun Malhotra", "+91 98211 44501", "O+", 2, "CLEARED", "2026-11-23 09:40"));
        bloodDonations.add(new BloodDonation("DON-302", "Neha Deshpande", "+91 97654 11890", "B+", 1, "CLEARED", "2026-11-23 12:20"));
        bloodDonations.add(new BloodDonation("DON-303", "Siddharth Nair", "+91 99102 33712", "A+", 1, "CLEARED", "2026-11-24 10:05"));

        // Seed Recent Pharmacy Dispensing Log
        dispenseLogs.add(new PharmacyDispenseLog("DSP-401", "MED-101", "Atorvastatin Calcium (40mg)", "Rohan Mehta (PAT-101)", 10, "2026-11-24 09:15"));
        dispenseLogs.add(new PharmacyDispenseLog("DSP-402", "MED-102", "Ceftriaxone Sodium IV (1g)", "Suman Lata (PAT-102)", 4, "2026-11-24 11:30"));
        dispenseLogs.add(new PharmacyDispenseLog("DSP-403", "MED-104", "Normal Saline (0.9% NaCl) (500ml)", "Amit Verma (PAT-103)", 6, "2026-11-24 14:10"));
    }

    // -------------------------------------------------------------
    // COLLECTIONS ACCESSORS (DETERMINISTICALLY ORDERED)
    // -------------------------------------------------------------
    public Collection<Patient> getAllPatients() {
        List<Patient> sorted = new ArrayList<>(patients.values());
        sorted.sort(Comparator.comparing(Patient::getId));
        return sorted;
    }

    public Collection<Doctor> getAllDoctors() {
        List<Doctor> sorted = new ArrayList<>(doctors.values());
        sorted.sort(Comparator.comparing(Doctor::getId));
        return sorted;
    }

    public Collection<Bed> getAllBeds() {
        List<String> wardOrder = List.of("ICU", "EMERGENCY", "GENERAL", "HDU");
        List<Bed> sorted = new ArrayList<>(beds.values());
        sorted.sort(Comparator.comparingInt((Bed b) -> {
            int idx = wardOrder.indexOf(b.getWard());
            return idx >= 0 ? idx : 99;
        }).thenComparing(Bed::getId));
        return sorted;
    }

    public List<Appointment> getAllAppointments() { return appointments; }
    public List<Bill> getAllBills() { return bills; }
    public List<LabReport> getAllLabReports() { return labReports; }
    public List<DischargeSummary> getAllDischargeSummaries() { return dischargeSummaries; }

    public synchronized Doctor updateDoctorAvailability(String idOrName, String availability) {
        if (idOrName == null || availability == null || availability.isBlank()) return null;
        String target = idOrName.trim();
        for (Doctor d : doctors.values()) {
            if (d.getId().equalsIgnoreCase(target) || d.getName().equalsIgnoreCase(target)) {
                d.setAvailability(availability.trim());
                db.saveDoctor(d);
                return d;
            }
        }
        return null;
    }

    public List<TriageRecord> getTriageQueue() {
        List<TriageRecord> copy = new ArrayList<>(triageQueue);
        copy.sort(Comparator.comparingInt(TriageRecord::getEsiLevel));
        return copy;
    }

    // -------------------------------------------------------------
    // PATIENT CRUD OPERATIONS (SYNCED WITH WARD BEDS)
    // -------------------------------------------------------------
    public Patient addPatient(String name, int age, String gender, String bloodGroup, String phone,
                              String condition, String department, String assignedDoctor, String medicalHistory) {
        return addPatient(name, age, gender, bloodGroup, phone, condition, department, assignedDoctor, medicalHistory, null, null);
    }

    public synchronized Patient addPatient(String name, int age, String gender, String bloodGroup, String phone,
                                           String condition, String department, String assignedDoctor,
                                           String medicalHistory, String bedId, String requestedStatus) {
        String cleanBed = (bedId != null && !bedId.isBlank() && !"null".equalsIgnoreCase(bedId.trim()) && !"NONE".equalsIgnoreCase(bedId.trim()))
            ? bedId.trim() : null;
        if (cleanBed != null) {
            Bed targetBed = beds.get(cleanBed);
            if (targetBed == null) {
                throw new IllegalArgumentException("Invalid bed ID: " + cleanBed);
            }
            if ("OCCUPIED".equalsIgnoreCase(targetBed.getStatus()) && targetBed.getPatientName() != null && !targetBed.getPatientName().isBlank()) {
                throw new IllegalStateException("Bed " + cleanBed + " is currently occupied by " + targetBed.getPatientName() + ". Choose an available bed.");
            }
        }

        String id = "PAT-" + patientCounter.incrementAndGet();
        String initialStatus = (requestedStatus != null && !requestedStatus.isBlank())
            ? requestedStatus.trim().toUpperCase()
            : (cleanBed != null ? "ADMITTED" : "ACTIVE");
        int safeAge = Math.max(0, Math.min(130, age));

        Patient p = new Patient(id, name.trim(), safeAge, gender, bloodGroup, phone, condition.trim(), initialStatus, cleanBed, department, assignedDoctor, null, medicalHistory);
        patients.put(id, p);

        if (cleanBed != null) {
            assignBed(cleanBed, "OCCUPIED", p.getId(), p.getName());
        }
        db.savePatient(p);
        return p;
    }

    // Backward-compatible overload
    public Patient addPatient(String name, int age, String gender, String bloodGroup, String phone, String condition) {
        return addPatient(name, age, gender, bloodGroup, phone, condition, "General Medicine", "On-Duty Consultant", "Standard clinical intake.", null, "ADMITTED");
    }

    public synchronized Patient updatePatient(String id, String name, int age, String gender, String bloodGroup,
                                              String phone, String condition, String department, String assignedDoctor,
                                              String status, String medicalHistory, String bedId) {
        Patient p = patients.get(id);
        if (p != null) {
            String oldBedId = p.getBedId();
            String normalizedNewBed = (bedId != null && !bedId.isBlank() && !"null".equalsIgnoreCase(bedId.trim()) && !"NONE".equalsIgnoreCase(bedId.trim()))
                ? bedId.trim().toUpperCase() : null;

            boolean willDischarge = status != null && "DISCHARGED".equalsIgnoreCase(status.trim());
            if (!willDischarge && normalizedNewBed != null) {
                Bed targetBed = beds.get(normalizedNewBed);
                if (targetBed == null) {
                    throw new IllegalArgumentException("Invalid bed ID '" + normalizedNewBed + "'. Choose an existing ward bed.");
                }
                if ("OCCUPIED".equalsIgnoreCase(targetBed.getStatus())
                        && targetBed.getPatientId() != null
                        && !targetBed.getPatientId().isBlank()
                        && !id.equals(targetBed.getPatientId())) {
                    throw new IllegalStateException("Bed " + normalizedNewBed + " is currently occupied by " + targetBed.getPatientName() + ". Discharge or transfer them first.");
                }
            }

            p.setName(name.trim());
            p.setAge(Math.max(0, Math.min(130, age)));
            p.setGender(gender);
            p.setBloodGroup(bloodGroup);
            p.setPhone(phone);
            p.setCondition(condition.trim());
            if (department != null && !department.isBlank()) p.setDepartment(department);
            if (assignedDoctor != null && !assignedDoctor.isBlank()) p.setAssignedDoctor(assignedDoctor);
            if (status != null && !status.isBlank()) p.setStatus(status);
            if (medicalHistory != null) p.setMedicalHistory(medicalHistory);

            // If patient discharged, free any assigned bed
            if ("DISCHARGED".equalsIgnoreCase(p.getStatus())) {
                if (oldBedId != null && !oldBedId.isBlank()) {
                    assignBed(oldBedId, "SANITIZING", null, null);
                }
                p.setBedId(null);
                db.savePatient(p);
                return p;
            }

            if (bedId != null) {
                if (oldBedId != null && !oldBedId.isBlank() && !oldBedId.equals(normalizedNewBed)) {
                    Bed oldBed = beds.get(oldBedId);
                    if (oldBed != null && id.equals(oldBed.getPatientId())) {
                        oldBed.clearPatient();
                        oldBed.setStatus("SANITIZING");
                        db.saveBed(oldBed);
                    }
                }
                if (normalizedNewBed != null) {
                    assignBed(normalizedNewBed, "OCCUPIED", p.getId(), p.getName());
                } else {
                    p.setBedId(null);
                }
            } else if (oldBedId != null && !oldBedId.isBlank()) {
                // Keep bed synced if patient name changed
                Bed curBed = beds.get(oldBedId);
                if (curBed != null && id.equals(curBed.getPatientId())) {
                    curBed.setPatient(p.getId(), p.getName());
                    db.saveBed(curBed);
                }
            }
            db.savePatient(p);
            return p;
        }
        return null;
    }

    public boolean deletePatient(String id) {
        Patient p = patients.remove(id);
        if (p != null) {
            if (p.getBedId() != null && !p.getBedId().isEmpty()) {
                assignBed(p.getBedId(), "SANITIZING", null, null);
            }
            // Clear any bed referencing this deleted patient
            for (Bed b : beds.values()) {
                if (id.equals(b.getPatientId())) {
                    b.clearPatient();
                    b.setStatus("SANITIZING");
                    db.saveBed(b);
                }
            }
            // Remove matching triage if present
            triageQueue.removeIf(t -> t.getPatientName().equalsIgnoreCase(p.getName()));
            db.deleteTriageByPatientName(p.getName());
            db.deletePatientById(id);
            return true;
        }
        return false;
    }

    public Patient getPatientById(String id) {
        return patients.get(id);
    }

    // -------------------------------------------------------------
    // APPOINTMENTS MANAGEMENT
    // -------------------------------------------------------------
    public synchronized String findDoctorSlotConflict(String doctorName, String date, String time) {
        if (doctorName == null || date == null || time == null) return null;
        for (Appointment apt : appointments) {
            if ("SCHEDULED".equalsIgnoreCase(apt.getStatus())
                    && doctorName.trim().equalsIgnoreCase(apt.getDoctorName())
                    && date.trim().equalsIgnoreCase(apt.getDate())
                    && time.trim().equalsIgnoreCase(apt.getTime())) {
                return apt.getPatientName();
            }
        }
        return null;
    }

    public Appointment addAppointment(String patientName, String doctorName, String dept, String date, String time) {
        String id = "APT-" + appointmentCounter.incrementAndGet();
        Appointment apt = new Appointment(id, patientName, doctorName, dept, date, time, "SCHEDULED");
        appointments.add(0, apt);
        db.saveAppointment(apt);
        return apt;
    }

    public boolean updateAppointmentStatus(String id, String newStatus) {
        for (Appointment apt : appointments) {
            if (apt.getId().equalsIgnoreCase(id)) {
                apt.setStatus(newStatus);
                db.saveAppointment(apt);
                return true;
            }
        }
        return false;
    }

    // -------------------------------------------------------------
    // EMERGENCY TRIAGE OPERATIONS
    // -------------------------------------------------------------
    public TriageRecord addTriage(String name, int age, int hr, int spo2, String bp, double temp, int pain, String symptoms) {
        return addTriage(name, age, hr, spo2, bp, temp, pain, symptoms, 0, null, null);
    }

    public TriageRecord addTriage(String name, int age, int hr, int spo2, String bp, double temp, int pain, String symptoms,
                                  int overrideEsi, String manualQueue, String assignedDoctor) {
        String id = "TRG-" + triageCounter.incrementAndGet();
        String cleanName = (name != null && !name.isBlank()) ? name.trim() : "Emergency Patient";
        String cleanSymptoms = (symptoms != null && !symptoms.isBlank()) ? symptoms.trim().replaceAll("\\s+", " ") : "Not specified";
        int safeAge = Math.max(0, Math.min(130, age));
        int safeHr = Math.max(20, Math.min(260, hr));
        int safeSpo2 = Math.max(30, Math.min(100, spo2));
        int safePain = Math.max(0, Math.min(10, pain));

        TriageRecord record = TriageEngine.evaluate(id, cleanName, safeAge, safeHr, safeSpo2, bp, temp, safePain, cleanSymptoms, overrideEsi, manualQueue, assignedDoctor);
        triageQueue.add(record);
        db.saveTriage(record);
        return record;
    }

    public synchronized TriageRecord updateTriageQueue(String id, int newEsi, String treatmentQueue, String assignedDoctor) {
        for (TriageRecord t : triageQueue) {
            if (t.getId().equalsIgnoreCase(id)) {
                if (newEsi >= 1 && newEsi <= 5) {
                    t.setEsiLevel(newEsi);
                    t.setUrgencyLabel(TriageEngine.labelForEsi(newEsi));
                    String baseReason = TriageEngine.buildCriteriaReason(newEsi, t.getHeartRate(), t.getSpo2(), t.getTemperature(), t.getPainScale(), t.getSymptoms());
                    t.setCriteriaSummary("Adjusted Queue (ESI " + newEsi + ") • " + baseReason);
                    if (treatmentQueue == null || treatmentQueue.isBlank()) {
                        t.setTreatmentQueue(TriageEngine.defaultQueueForEsi(newEsi));
                    }
                }
                if (treatmentQueue != null && !treatmentQueue.isBlank()) {
                    t.setTreatmentQueue(treatmentQueue.trim());
                }
                if (assignedDoctor != null) {
                    t.setAssignedDoctor(assignedDoctor.trim());
                }
                db.saveTriage(t);
                return t;
            }
        }
        return null;
    }

    public synchronized boolean deleteTriage(String id) {
        boolean removed = triageQueue.removeIf(t -> t.getId().equalsIgnoreCase(id));
        if (removed) {
            db.deleteTriageById(id);
        }
        return removed;
    }

    // -------------------------------------------------------------
    // INVOICES & BILLING OPERATIONS
    // -------------------------------------------------------------
    public Bill createBill(String patientName, String doctorName, String ward, int days,
                           double bedRate, double docFee, double medCharges, double labCharges, String status) {
        return createBill(patientName, doctorName, ward, days, bedRate, docFee, medCharges, labCharges, status, "NONE");
    }

    public Bill createBill(String patientName, String doctorName, String ward, int days,
                           double bedRate, double docFee, double medCharges, double labCharges,
                           String status, String discountScheme) {
        String id = "INV-" + billCounter.incrementAndGet();
        Bill bill = new Bill(id, patientName, doctorName, ward, days, bedRate, docFee, medCharges, labCharges, status, discountScheme);
        bills.add(0, bill);
        db.saveBill(bill);
        return bill;
    }

    public boolean markBillPaid(String billId) {
        return markBillPaid(billId, "Counter / Direct", "");
    }

    public synchronized boolean markBillPaid(String billId, String paymentMethod, String transactionRef) {
        for (Bill b : bills) {
            if (b.getId().equalsIgnoreCase(billId)) {
                b.setPaymentStatus("PAID");
                b.setPaymentMethod((paymentMethod != null && !paymentMethod.isBlank()) ? paymentMethod.trim() : "Counter / Direct");
                b.setTransactionRef((transactionRef != null && !transactionRef.isBlank()) ? transactionRef.trim() : ("TXN-" + billId));
                db.saveBill(b);
                return true;
            }
        }
        return false;
    }

    // -------------------------------------------------------------
    // PATHOLOGY LAB REPORTS
    // -------------------------------------------------------------
    public LabReport createLabReport(String patientName, String doctorName, String testType,
                                     String testParameter, double measuredValue, String unit,
                                     String refRange, double minNormal, double maxNormal, double panicThreshold, String notes) {
        String id = "LAB-" + labCounter.incrementAndGet();
        boolean isCritical = false;
        String status = "NORMAL";

        boolean isLowPanicRule = panicThreshold > 0 && minNormal > 0 && panicThreshold <= minNormal;
        boolean isHighPanicRule = panicThreshold > 0 && !isLowPanicRule;

        if ((isLowPanicRule && measuredValue <= panicThreshold) || (isHighPanicRule && measuredValue >= panicThreshold)) {
            isCritical = true;
            status = "PANIC_VALUE";
        } else if (measuredValue > maxNormal) {
            status = "ELEVATED";
        } else if (measuredValue < minNormal) {
            status = "LOW";
        }

        LabReport report = new LabReport(id, patientName.trim(), doctorName.trim(), testType.trim(), testParameter.trim(),
            measuredValue, unit.trim(), refRange.trim(), isCritical, status, notes != null ? notes.trim() : "");
        labReports.add(0, report);
        db.saveLabReport(report);
        return report;
    }

    // -------------------------------------------------------------
    // CLINICAL DISCHARGE SUMMARIES
    // -------------------------------------------------------------
    public DischargeSummary createDischargeSummary(String patientName, int age, String gender,
                                                   String treatingDoctor, String department,
                                                   String admissionDate, String dischargeDate,
                                                   String admissionDiagnosis, String dischargeDiagnosis,
                                                   String clinicalCourse, String dischargeVitals,
                                                   String dischargeCondition, String medications,
                                                   String dietInstructions, String followUpDate,
                                                   String followUpDoctor, String warningFlags) {
        String id = "DS-" + dischargeCounter.incrementAndGet();
        DischargeSummary ds = new DischargeSummary(
            id, patientName, age, gender, treatingDoctor, department,
            admissionDate, dischargeDate, admissionDiagnosis, dischargeDiagnosis,
            clinicalCourse, dischargeVitals, dischargeCondition,
            medications, dietInstructions, followUpDate, followUpDoctor, warningFlags
        );
        dischargeSummaries.add(0, ds);
        db.saveDischargeSummary(ds);

        // Clinical Automation: Find patient and update status to DISCHARGED, vacate bed
        for (Patient p : patients.values()) {
            if (p.getName().equalsIgnoreCase(patientName) && ("ADMITTED".equalsIgnoreCase(p.getStatus()) || "UNDER_TREATMENT".equalsIgnoreCase(p.getStatus()))) {
                p.setStatus("DISCHARGED");
                if (p.getBedId() != null && !p.getBedId().isBlank()) {
                    assignBed(p.getBedId(), "SANITIZING", null, null);
                }
                p.setBedId(null);
                db.savePatient(p);
                break;
            }
        }

        return ds;
    }

    // -------------------------------------------------------------
    // WARD BED ALLOCATION & PATIENT SYNC
    // -------------------------------------------------------------
    public synchronized boolean toggleBedStatus(String bedId, String newStatus) {
        return assignBed(bedId, newStatus, null, null);
    }

    public synchronized boolean assignBed(String bedId, String newStatus, String patientId, String patientName) {
        Bed b = beds.get(bedId);
        if (b == null || newStatus == null || newStatus.isBlank()) {
            return false;
        }

        String targetStatus = newStatus.trim().toUpperCase();

        if ("OCCUPIED".equals(targetStatus)) {
            Patient matched = null;
            if (patientId != null && !patientId.isBlank()) {
                matched = patients.get(patientId.trim());
            }
            if (matched == null && patientName != null && !patientName.isBlank()) {
                String cleanName = patientName.trim();
                for (Patient candidate : patients.values()) {
                    if (candidate.getName().equalsIgnoreCase(cleanName)) {
                        matched = candidate;
                        break;
                    }
                }
            }

            // Determine final name to show on bed card
            String finalName = (matched != null) ? matched.getName()
                : (patientName != null && !patientName.isBlank() ? patientName.trim() : null);
            String finalPid = (matched != null) ? matched.getId()
                : (patientId != null && !patientId.isBlank() ? patientId.trim() : null);

            if (finalName == null || finalName.isBlank()) {
                // Prevent setting a bed to OCCUPIED with no patient name
                return false;
            }

            // If another patient previously occupied this bed, detach them cleanly
            if (b.getPatientId() != null && !b.getPatientId().isBlank() && !b.getPatientId().equals(finalPid)) {
                Patient prev = patients.get(b.getPatientId());
                if (prev != null && bedId.equals(prev.getBedId())) {
                    prev.setBedId(null);
                    db.savePatient(prev);
                }
            }

            // If matched patient was already on a different bed, release that old bed cleanly
            if (matched != null) {
                String prevBedId = matched.getBedId();
                if (prevBedId != null && !prevBedId.isBlank() && !prevBedId.equals(bedId)) {
                    Bed prevBed = beds.get(prevBedId);
                    if (prevBed != null && matched.getId().equals(prevBed.getPatientId())) {
                        prevBed.clearPatient();
                        prevBed.setStatus("AVAILABLE");
                        db.saveBed(prevBed);
                    }
                }
                matched.setBedId(bedId);
                if (!"UNDER_TREATMENT".equalsIgnoreCase(matched.getStatus())) {
                    matched.setStatus("ADMITTED");
                }
                db.savePatient(matched);
            }

            b.setPatient(finalPid, finalName);
            b.setStatus("OCCUPIED");
            db.saveBed(b);
            return true;
        } else {
            // Releasing / Sanitizing / Maintenance / Available
            if (b.getPatientId() != null && !b.getPatientId().isBlank()) {
                Patient prev = patients.get(b.getPatientId());
                if (prev != null && bedId.equals(prev.getBedId())) {
                    prev.setBedId(null);
                    db.savePatient(prev);
                }
            }
            b.clearPatient();
            b.setStatus(targetStatus);
            db.saveBed(b);
            return true;
        }
    }

    // -------------------------------------------------------------
    // PHARMACY & DRUG INVENTORY OPERATIONS
    // -------------------------------------------------------------
    public Collection<Medicine> getAllMedicines() {
        List<Medicine> sorted = new ArrayList<>(medicines.values());
        sorted.sort(Comparator.comparing(Medicine::getId));
        return sorted;
    }

    public Medicine getMedicineById(String id) {
        return medicines.get(id);
    }

    public List<PharmacyDispenseLog> getAllDispenseLogs() {
        return Collections.unmodifiableList(dispenseLogs);
    }

    public boolean dispenseMedicine(String id, int qty) {
        return dispenseMedicine(id, qty, "Inpatient Ward Dispense");
    }

    public synchronized boolean dispenseMedicine(String id, int qty, String patientName) {
        Medicine m = medicines.get(id);
        if (m != null && m.deductStock(qty)) {
            String logId = "DSP-" + dispenseCounter.incrementAndGet();
            String ts = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
            String recipient = (patientName != null && !patientName.isBlank()) ? patientName.trim() : "Ward Dispense";
            PharmacyDispenseLog log = new PharmacyDispenseLog(logId, m.getId(), m.getName() + " (" + m.getDosage() + ")", recipient, qty, ts);
            if (!db.saveDispenseTransaction(m, log)) {
                m.addStock(qty);
                return false;
            }
            dispenseLogs.add(0, log);
            return true;
        }
        return false;
    }

    public Medicine addMedicineStock(String id, int qty) {
        Medicine m = medicines.get(id);
        if (m != null && qty > 0) {
            m.addStock(qty);
            db.saveMedicine(m);
            return m;
        }
        return null;
    }

    public Medicine createMedicine(String name, String category, String dosage, String form,
                                  int stock, int reorder, double price, String batch, String expiry, String mfg) {
        String id = "MED-" + medicineCounter.incrementAndGet();
        Medicine m = new Medicine(id, name.trim(), category, dosage.trim(), form, stock, reorder, price, batch.trim(), expiry, mfg.trim());
        medicines.put(id, m);
        db.saveMedicine(m);
        return m;
    }

    // -------------------------------------------------------------
    // BLOOD BANK INVENTORY, DONOR REGISTRY & REQUISITIONS
    // -------------------------------------------------------------
    public Collection<BloodInventory> getBloodInventory() {
        List<String> order = List.of("A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-");
        List<BloodInventory> sorted = new ArrayList<>(bloodInventory.values());
        sorted.sort(Comparator.comparingInt(b -> {
            int idx = order.indexOf(b.getBloodGroup());
            return idx >= 0 ? idx : 99;
        }));
        return sorted;
    }

    public List<BloodRequest> getAllBloodRequests() {
        return Collections.unmodifiableList(bloodRequests);
    }

    public List<BloodDonation> getAllBloodDonations() {
        return Collections.unmodifiableList(bloodDonations);
    }

    public BloodRequest createBloodRequest(String patientName, String bloodGroup, int units, String urgency, String dept, String doc) {
        String id = "BR-" + bloodRequestCounter.incrementAndGet();
        String timeStr = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        BloodRequest req = new BloodRequest(id, patientName.trim(), bloodGroup, units, urgency, dept.trim(), doc.trim(), "PENDING", timeStr);
        bloodRequests.add(0, req);
        db.saveBloodRequest(req);
        return req;
    }

    public BloodRequest getBloodRequestById(String requestId) {
        for (BloodRequest req : bloodRequests) {
            if (req.getId().equalsIgnoreCase(requestId)) return req;
        }
        return null;
    }

    public synchronized boolean fulfillBloodRequest(String requestId) {
        for (BloodRequest req : bloodRequests) {
            if (req.getId().equalsIgnoreCase(requestId)) {
                if ("COMPLETED".equalsIgnoreCase(req.getStatus())) {
                    return false;
                }
                BloodInventory bi = bloodInventory.get(req.getBloodGroup());
                if (bi != null && bi.deductUnits(req.getUnitsRequested())) {
                    String prevStatus = req.getStatus();
                    req.setStatus("COMPLETED");
                    if (!db.saveBloodFulfillTransaction(bi, req)) {
                        req.setStatus(prevStatus);
                        bi.addUnits(req.getUnitsRequested());
                        return false;
                    }
                    return true;
                }
            }
        }
        return false;
    }

    public BloodInventory getBloodInventoryByGroup(String bloodGroup) {
        return bloodInventory.get(bloodGroup);
    }

    public synchronized BloodDonation recordBloodDonation(String donorName, String phone, String bloodGroup, int count, String screeningStatus) {
        BloodInventory bi = bloodInventory.get(bloodGroup);
        if (bi == null || count <= 0) {
            return null;
        }
        bi.addUnits(count);
        String id = "DON-" + bloodDonationCounter.incrementAndGet();
        String timeStr = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
        BloodDonation donation = new BloodDonation(
            id,
            (donorName != null && !donorName.isBlank()) ? donorName.trim() : "Walk-In Voluntary Donor",
            phone,
            bloodGroup,
            count,
            screeningStatus,
            timeStr
        );
        if (!db.saveBloodDonationTransaction(bi, donation)) {
            bi.deductUnits(count);
            return null;
        }
        bloodDonations.add(0, donation);
        return donation;
    }

    public boolean addBloodUnits(String bloodGroup, int count) {
        return recordBloodDonation("Hospital Blood Drive Donor", "N/A", bloodGroup, count, "CLEARED") != null;
    }

    public String getHospitalStatsJson() {
        long totalBeds = beds.size();
        long occupiedBeds = beds.values().stream().filter(b -> "OCCUPIED".equalsIgnoreCase(b.getStatus())).count();
        long availableBeds = beds.values().stream().filter(b -> "AVAILABLE".equalsIgnoreCase(b.getStatus())).count();
        long icuOcc = beds.values().stream().filter(b -> "ICU".equalsIgnoreCase(b.getWard()) && "OCCUPIED".equalsIgnoreCase(b.getStatus())).count();
        long erOcc = beds.values().stream().filter(b -> "EMERGENCY".equalsIgnoreCase(b.getWard()) && "OCCUPIED".equalsIgnoreCase(b.getStatus())).count();
        long genOcc = beds.values().stream().filter(b -> "GENERAL".equalsIgnoreCase(b.getWard()) && "OCCUPIED".equalsIgnoreCase(b.getStatus())).count();
        long hduOcc = beds.values().stream().filter(b -> "HDU".equalsIgnoreCase(b.getWard()) && "OCCUPIED".equalsIgnoreCase(b.getStatus())).count();
        long criticalTotal = beds.values().stream().filter(b -> "ICU".equalsIgnoreCase(b.getWard()) || "EMERGENCY".equalsIgnoreCase(b.getWard())).count();
        long inpatientTotal = beds.values().stream().filter(b -> "GENERAL".equalsIgnoreCase(b.getWard()) || "HDU".equalsIgnoreCase(b.getWard())).count();

        long criticalPatients = triageQueue.stream().filter(t -> t.getEsiLevel() <= 2).count();
        double totalRevenue = bills.stream().filter(b -> "PAID".equalsIgnoreCase(b.getPaymentStatus())).mapToDouble(Bill::getTotalAmount).sum();
        long pendingBills = bills.stream().filter(b -> !"PAID".equalsIgnoreCase(b.getPaymentStatus())).count();
        long criticalLabs = labReports.stream().filter(LabReport::isCritical).count();
        long lowStockMed = medicines.values().stream().filter(m -> !"IN_STOCK".equals(m.getStatus())).count();
        int totalBloodUnits = bloodInventory.values().stream().mapToInt(BloodInventory::getUnitsAvailable).sum();
        long doctorsAvailable = doctors.values().stream().filter(d -> "Available".equalsIgnoreCase(d.getAvailability())).count();

        // Build live 7-day trend ending today from actual patient admissions and discharges
        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.format.DateTimeFormatter dayFmt = java.time.format.DateTimeFormatter.ofPattern("dd MMM", Locale.ENGLISH);
        int[] baselineAdm = {3, 4, 3, 5, 4, 6, 4};
        int[] baselineDis = {1, 2, 2, 3, 2, 3, 2};
        StringBuilder labelsJson = new StringBuilder("[");
        StringBuilder admJson = new StringBuilder("[");
        StringBuilder disJson = new StringBuilder("[");
        for (int offset = 6; offset >= 0; offset--) {
            java.time.LocalDate d = today.minusDays(offset);
            String iso = d.toString();
            String label = (offset == 0) ? (d.format(dayFmt) + " (Today)") : d.format(dayFmt);
            long admCount = patients.values().stream().filter(p -> iso.equals(p.getAdmissionDate())).count();
            long disCount = dischargeSummaries.stream().filter(ds -> iso.equals(ds.getDischargeDate())).count();
            int idx = 6 - offset;
            if (idx > 0) {
                labelsJson.append(",");
                admJson.append(",");
                disJson.append(",");
            }
            labelsJson.append("\"").append(JsonUtil.escape(label)).append("\"");
            admJson.append(baselineAdm[idx] + admCount);
            disJson.append(baselineDis[idx] + disCount);
        }
        labelsJson.append("]");
        admJson.append("]");
        disJson.append("]");

        return String.format(
            Locale.US,
            "{\"totalPatients\":%d,\"totalDoctors\":%d,\"doctorsAvailable\":%d,\"totalBeds\":%d,\"occupiedBeds\":%d,\"availableBeds\":%d,\"criticalAlerts\":%d,\"appointmentsToday\":%d,\"totalRevenue\":%.2f,\"pendingBills\":%d,\"criticalLabs\":%d,\"totalLabs\":%d,\"totalDischarges\":%d,\"totalMedicines\":%d,\"lowStockMedicines\":%d,\"totalBloodUnits\":%d,\"criticalWardTotal\":%d,\"inpatientWardTotal\":%d,\"wardOccupied\":{\"ICU\":%d,\"EMERGENCY\":%d,\"GENERAL\":%d,\"HDU\":%d},\"trendLabels\":%s,\"trendAdmissions\":%s,\"trendDischarges\":%s}",
            patients.size(), doctors.size(), doctorsAvailable, totalBeds, occupiedBeds, availableBeds, criticalPatients,
            appointments.size(), totalRevenue, pendingBills, criticalLabs, labReports.size(), dischargeSummaries.size(),
            medicines.size(), lowStockMed, totalBloodUnits, criticalTotal, inpatientTotal,
            icuOcc, erOcc, genOcc, hduOcc, labelsJson.toString(), admJson.toString(), disJson.toString()
        );
    }

    public String getHospitalInfoJson() {
        StringBuilder branchesJson = new StringBuilder("[");
        synchronized (networkBranches) {
            for (int i = 0; i < networkBranches.size(); i++) {
                String[] br = networkBranches.get(i);
                int brBeds = "HOSP-001".equals(br[0]) ? beds.size() : ("HOSP-002".equals(br[0]) ? 12 : 8);
                int brDocs = "HOSP-001".equals(br[0]) ? doctors.size() : ("HOSP-002".equals(br[0]) ? 4 : 3);
                if (i > 0) branchesJson.append(",");
                branchesJson.append(String.format(
                    Locale.US,
                    "{\"code\":\"%s\",\"name\":\"%s\",\"city\":\"%s\",\"beds\":%d,\"doctors\":%d,\"status\":\"%s\",\"active\":%b}",
                    JsonUtil.escape(br[0]), JsonUtil.escape(br[1]), JsonUtil.escape(br[2]),
                    brBeds, brDocs, JsonUtil.escape(br[3]), br[0].equalsIgnoreCase(this.branchCode)
                ));
            }
        }
        branchesJson.append("]");

        return String.format(
            Locale.US,
            "{\"name\":\"%s\",\"branch\":\"%s\",\"branchCode\":\"%s\",\"address\":\"%s\",\"contact\":\"%s\",\"hotline\":\"%s\",\"gstin\":\"%s\",\"currency\":\"%s\",\"tier\":\"%s\",\"license\":\"%s\",\"expiry\":\"%s\",\"branches\":%s}",
            JsonUtil.escape(hospitalName),
            JsonUtil.escape(branchName),
            JsonUtil.escape(branchCode),
            JsonUtil.escape(hospitalAddress),
            JsonUtil.escape(hospitalContact),
            JsonUtil.escape(emergencyHotline),
            JsonUtil.escape(gstin),
            JsonUtil.escape(hospitalCurrency),
            JsonUtil.escape(subscriptionTier),
            JsonUtil.escape(licenseKey),
            JsonUtil.escape(subscriptionExpiry),
            branchesJson.toString()
        );
    }

    public synchronized void updateHospitalInfo(String action, String name, String branch, String requestedBranchCode, String city,
                                                String address, String contact, String hotline,
                                                String newGstin, String currency, String tier) {
        if ("addBranch".equalsIgnoreCase(action) && branch != null && !branch.isBlank()) {
            String newCode = (requestedBranchCode != null && !requestedBranchCode.isBlank())
                ? requestedBranchCode.trim().toUpperCase()
                : String.format("HOSP-%03d", networkBranches.size() + 1);
            String cleanCity = (city != null && !city.isBlank()) ? city.trim() : "Regional Campus";
            networkBranches.add(new String[]{newCode, branch.trim(), cleanCity, "ACTIVE"});
            this.branchCode = newCode;
            this.branchName = branch.trim();
        } else if ("switchBranch".equalsIgnoreCase(action) && requestedBranchCode != null && !requestedBranchCode.isBlank()) {
            synchronized (networkBranches) {
                for (String[] br : networkBranches) {
                    if (br[0].equalsIgnoreCase(requestedBranchCode.trim())) {
                        this.branchCode = br[0];
                        this.branchName = br[1];
                        break;
                    }
                }
            }
        } else {
            if (name != null && !name.isBlank()) this.hospitalName = name.trim();
            if (branch != null && !branch.isBlank()) {
                this.branchName = branch.trim();
                synchronized (networkBranches) {
                    for (String[] br : networkBranches) {
                        if (br[0].equalsIgnoreCase(this.branchCode)) {
                            br[1] = this.branchName;
                            break;
                        }
                    }
                }
            }
            if (address != null && !address.isBlank()) this.hospitalAddress = address.trim();
            if (contact != null && !contact.isBlank()) this.hospitalContact = contact.trim();
            if (hotline != null && !hotline.isBlank()) this.emergencyHotline = hotline.trim();
            if (newGstin != null && !newGstin.isBlank()) this.gstin = newGstin.trim();
            if (currency != null && !currency.isBlank()) this.hospitalCurrency = currency.trim().toUpperCase();
            if (tier != null && !tier.isBlank()) this.subscriptionTier = tier.trim();
        }
        db.saveHospitalSettings(branchCode, hospitalName, branchName, hospitalAddress, hospitalContact, emergencyHotline, gstin, hospitalCurrency, subscriptionTier, licenseKey, subscriptionExpiry);
    }

    // -------------------------------------------------------------
    // EXCEL / CSV AUDIT DATA GENERATORS (RFC-4180 COMPLIANT)
    // -------------------------------------------------------------
    private String escapeCsv(Object obj) {
        if (obj == null) return "";
        String s = String.valueOf(obj);
        if (s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r")) {
            return "\"" + s.replace("\"", "\"\"") + "\"";
        }
        return s;
    }

    public String generateBillingCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Invoice ID,Patient Name,Attending Doctor,Ward,Days Stayed,Bed Charges (INR),Doctor Fee (INR),Medicine Charges (INR),Lab Charges (INR),Subtotal (INR),Coverage Scheme,Discount (INR),GST 5% (INR),Total Amount (INR),Payment Status,Invoice Date\n");
        for (Bill b : bills) {
            sb.append(escapeCsv(b.getId())).append(",")
              .append(escapeCsv(b.getPatientName())).append(",")
              .append(escapeCsv(b.getDoctorName())).append(",")
              .append(escapeCsv(b.getWard())).append(",")
              .append(b.getDaysStayed()).append(",")
              .append(String.format(Locale.US, "%.2f", b.getBedCharges())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getDoctorFee())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getMedicineCharges())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getLabCharges())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getSubtotal())).append(",")
              .append(escapeCsv(b.getDiscountScheme())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getDiscountAmount())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getTax())).append(",")
              .append(String.format(Locale.US, "%.2f", b.getTotalAmount())).append(",")
              .append(escapeCsv(b.getPaymentStatus())).append(",")
              .append(escapeCsv(b.getDate())).append("\n");
        }
        return sb.toString();
    }

    public String generatePatientsCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Patient ID,Full Name,Age,Gender,Blood Group,Phone,Department,Assigned Doctor,Admission Date,Primary Diagnosis,Inpatient Status,Assigned Bed,Medical History\n");
        for (Patient p : getAllPatients()) {
            sb.append(escapeCsv(p.getId())).append(",")
              .append(escapeCsv(p.getName())).append(",")
              .append(p.getAge()).append(",")
              .append(escapeCsv(p.getGender())).append(",")
              .append(escapeCsv(p.getBloodGroup())).append(",")
              .append(escapeCsv(p.getPhone())).append(",")
              .append(escapeCsv(p.getDepartment())).append(",")
              .append(escapeCsv(p.getAssignedDoctor())).append(",")
              .append(escapeCsv(p.getAdmissionDate())).append(",")
              .append(escapeCsv(p.getCondition())).append(",")
              .append(escapeCsv(p.getStatus())).append(",")
              .append(escapeCsv(p.getBedId() != null && !p.getBedId().isEmpty() ? p.getBedId() : "NONE")).append(",")
              .append(escapeCsv(p.getMedicalHistory())).append("\n");
        }
        return sb.toString();
    }

    public String generateLabsCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Lab Report ID,Patient Name,Ordering Physician,Test Panel,Test Biomarker,Measured Value,Unit,Biological Reference Range,Critical Flag,Evaluation Status,Date,Pathologist Clinical Notes\n");
        for (LabReport l : labReports) {
            sb.append(escapeCsv(l.getId())).append(",")
              .append(escapeCsv(l.getPatientName())).append(",")
              .append(escapeCsv(l.getDoctorName())).append(",")
              .append(escapeCsv(l.getTestType())).append(",")
              .append(escapeCsv(l.getTestParameter())).append(",")
              .append(String.format(Locale.US, "%.2f", l.getMeasuredValue())).append(",")
              .append(escapeCsv(l.getUnit())).append(",")
              .append(escapeCsv(l.getReferenceRange())).append(",")
              .append(l.isCritical() ? "CRITICAL" : "NORMAL").append(",")
              .append(escapeCsv(l.getStatus())).append(",")
              .append(escapeCsv(l.getDate())).append(",")
              .append(escapeCsv(l.getClinicalNotes())).append("\n");
        }
        return sb.toString();
    }

    public String generateDischargesCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Discharge ID,Patient Name,Age,Gender,Treating Consultant,Department,Admission Date,Discharge Date,Provisional Diagnosis,Final Discharge Diagnosis,Discharge Vitals,Discharge Condition,Follow Up Date,Follow Up Doctor\n");
        for (DischargeSummary d : dischargeSummaries) {
            sb.append(escapeCsv(d.getId())).append(",")
              .append(escapeCsv(d.getPatientName())).append(",")
              .append(d.getAge()).append(",")
              .append(escapeCsv(d.getGender())).append(",")
              .append(escapeCsv(d.getTreatingDoctor())).append(",")
              .append(escapeCsv(d.getDepartment())).append(",")
              .append(escapeCsv(d.getAdmissionDate())).append(",")
              .append(escapeCsv(d.getDischargeDate())).append(",")
              .append(escapeCsv(d.getAdmissionDiagnosis())).append(",")
              .append(escapeCsv(d.getDischargeDiagnosis())).append(",")
              .append(escapeCsv(d.getDischargeVitals())).append(",")
              .append(escapeCsv(d.getDischargeCondition())).append(",")
              .append(escapeCsv(d.getFollowUpDate())).append(",")
              .append(escapeCsv(d.getFollowUpDoctor())).append("\n");
        }
        return sb.toString();
    }

    public String generateTriageCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Triage ID,Patient Name,Age,Heart Rate (BPM),SpO2 (%),Blood Pressure,Temperature (C),Pain Scale (1-10),Chief Symptoms,ESI Urgency Level,Category,Timestamp\n");
        for (TriageRecord t : getTriageQueue()) {
            sb.append(escapeCsv(t.getId())).append(",")
              .append(escapeCsv(t.getPatientName())).append(",")
              .append(t.getAge()).append(",")
              .append(t.getHeartRate()).append(",")
              .append(t.getSpo2()).append(",")
              .append(escapeCsv(t.getBloodPressure())).append(",")
              .append(String.format(Locale.US, "%.1f", t.getTemperature())).append(",")
              .append(t.getPainScale()).append(",")
              .append(escapeCsv(t.getSymptoms())).append(",")
              .append(t.getEsiLevel()).append(",")
              .append(escapeCsv(t.getUrgencyLabel())).append(",")
              .append(escapeCsv(t.getTimestamp())).append("\n");
        }
        return sb.toString();
    }

    public String generateBedsCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Bed ID,Ward Type,Current Status,Assigned Patient ID,Assigned Patient Name\n");
        for (Bed b : getAllBeds()) {
            sb.append(escapeCsv(b.getId())).append(",")
              .append(escapeCsv(b.getWard())).append(",")
              .append(escapeCsv(b.getStatus())).append(",")
              .append(escapeCsv(b.getPatientId() != null && !b.getPatientId().isEmpty() ? b.getPatientId() : "NONE")).append(",")
              .append(escapeCsv(b.getPatientName() != null && !b.getPatientName().isEmpty() ? b.getPatientName() : "VACANT")).append("\n");
        }
        return sb.toString();
    }

    public String generatePharmacyCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Medicine ID,Name,Category,Dosage,Form,Stock Quantity,Reorder Level,Unit Price (INR),Batch Number,Expiry Date,Manufacturer,Status\n");
        for (Medicine m : getAllMedicines()) {
            sb.append(escapeCsv(m.getId())).append(",")
              .append(escapeCsv(m.getName())).append(",")
              .append(escapeCsv(m.getCategory())).append(",")
              .append(escapeCsv(m.getDosage())).append(",")
              .append(escapeCsv(m.getForm())).append(",")
              .append(m.getStockQuantity()).append(",")
              .append(m.getReorderLevel()).append(",")
              .append(String.format(Locale.US, "%.2f", m.getUnitPrice())).append(",")
              .append(escapeCsv(m.getBatchNumber())).append(",")
              .append(escapeCsv(m.getExpiryDate())).append(",")
              .append(escapeCsv(m.getManufacturer())).append(",")
              .append(escapeCsv(m.getStatus())).append("\n");
        }
        return sb.toString();
    }

    public String generateBloodBankCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Blood Group,Units Available,Critical Threshold,Storage Unit,Inventory Status,Last Inspected\n");
        for (BloodInventory b : getBloodInventory()) {
            sb.append(escapeCsv(b.getBloodGroup())).append(",")
              .append(b.getUnitsAvailable()).append(",")
              .append(b.getCriticalLevel()).append(",")
              .append(escapeCsv(b.getStorageLocation())).append(",")
              .append(escapeCsv(b.getStatus())).append(",")
              .append(escapeCsv(b.getLastUpdated())).append("\n");
        }
        return sb.toString();
    }

    public String generateBloodDonorsCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Donation ID,Donor Name,Contact Phone,Blood Group,Units Donated,Screening Status,Donation Date\n");
        for (BloodDonation d : bloodDonations) {
            sb.append(escapeCsv(d.getId())).append(",")
              .append(escapeCsv(d.getDonorName())).append(",")
              .append(escapeCsv(d.getPhone())).append(",")
              .append(escapeCsv(d.getBloodGroup())).append(",")
              .append(d.getUnits()).append(",")
              .append(escapeCsv(d.getScreeningStatus())).append(",")
              .append(escapeCsv(d.getDonationDate())).append("\n");
        }
        return sb.toString();
    }
}
