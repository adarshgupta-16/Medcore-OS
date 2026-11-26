package com.hospital.service;

import com.hospital.model.*;

import java.io.File;
import java.sql.*;
import java.util.*;

/**
 * JDBC Database Persistence Manager for MedCore OS.
 * Uses standard Java JDBC (java.sql.*) connected to an embedded SQLite relational database (data/hospital.db).
 */
public final class JdbcDatabaseManager {

    private static final String DB_DIR = "data";
    private static final String DB_FILE = DB_DIR + File.separator + "hospital.db";
    private static final String JDBC_URL = "jdbc:sqlite:" + DB_FILE;

    public JdbcDatabaseManager() {
        try {
            File dir = new File(DB_DIR);
            if (!dir.exists()) {
                dir.mkdirs();
            }
            Class.forName("org.sqlite.JDBC");
            initializeSchema();
            System.out.println("[JDBC] Connected successfully to SQLite database: " + new File(DB_FILE).getAbsolutePath());
        } catch (Exception e) {
            System.err.println("[JDBC] Failed to initialize database connection: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public Connection getConnection() throws SQLException {
        Connection conn = DriverManager.getConnection(JDBC_URL);
        try (Statement st = conn.createStatement()) {
            st.execute("PRAGMA busy_timeout=5000;");
            st.execute("PRAGMA foreign_keys=ON;");
        }
        return conn;
    }

    public void initializeSchema() throws SQLException {
        try (Connection conn = getConnection(); Statement stmt = conn.createStatement()) {
            stmt.execute("PRAGMA journal_mode=WAL;");

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS hospital_settings (
                    branch_code TEXT PRIMARY KEY,
                    hospital_name TEXT NOT NULL,
                    branch_name TEXT NOT NULL,
                    address TEXT,
                    contact TEXT,
                    hotline TEXT,
                    gstin TEXT,
                    currency TEXT DEFAULT 'INR',
                    tier TEXT,
                    license_key TEXT,
                    expiry TEXT
                )
            """);
            try { stmt.execute("ALTER TABLE hospital_settings ADD COLUMN currency TEXT DEFAULT 'INR'"); } catch (SQLException ignored) {}

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS doctors (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    specialty TEXT,
                    department TEXT,
                    availability TEXT,
                    experience_years INTEGER,
                    phone TEXT,
                    email TEXT,
                    room_number TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS beds (
                    id TEXT PRIMARY KEY,
                    ward TEXT NOT NULL,
                    status TEXT NOT NULL,
                    patient_id TEXT,
                    patient_name TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS patients (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    age INTEGER,
                    gender TEXT,
                    blood_group TEXT,
                    phone TEXT,
                    condition TEXT,
                    status TEXT,
                    bed_id TEXT,
                    department TEXT,
                    assigned_doctor TEXT,
                    admission_date TEXT,
                    medical_history TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS appointments (
                    id TEXT PRIMARY KEY,
                    patient_name TEXT NOT NULL,
                    doctor_name TEXT NOT NULL,
                    department TEXT,
                    date TEXT,
                    time TEXT,
                    status TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS triage_queue (
                    id TEXT PRIMARY KEY,
                    patient_name TEXT NOT NULL,
                    age INTEGER,
                    heart_rate INTEGER,
                    spo2 INTEGER,
                    blood_pressure TEXT,
                    temperature REAL,
                    pain_scale INTEGER,
                    symptoms TEXT,
                    esi_level INTEGER,
                    urgency_label TEXT,
                    criteria_summary TEXT,
                    treatment_queue TEXT,
                    assigned_doctor TEXT,
                    timestamp TEXT
                )
            """);
            try { stmt.execute("ALTER TABLE triage_queue ADD COLUMN criteria_summary TEXT"); } catch (SQLException ignored) {}
            try { stmt.execute("ALTER TABLE triage_queue ADD COLUMN treatment_queue TEXT"); } catch (SQLException ignored) {}
            try { stmt.execute("ALTER TABLE triage_queue ADD COLUMN assigned_doctor TEXT"); } catch (SQLException ignored) {}

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS bills (
                    id TEXT PRIMARY KEY,
                    patient_name TEXT NOT NULL,
                    doctor_name TEXT,
                    ward TEXT,
                    days_stayed INTEGER,
                    bed_charges REAL,
                    doctor_fee REAL,
                    medicine_charges REAL,
                    lab_charges REAL,
                    subtotal REAL,
                    discount_scheme TEXT,
                    discount_amount REAL,
                    tax REAL,
                    total_amount REAL,
                    payment_status TEXT,
                    payment_method TEXT,
                    transaction_ref TEXT,
                    date TEXT
                )
            """);
            try { stmt.execute("ALTER TABLE bills ADD COLUMN payment_method TEXT"); } catch (SQLException ignored) {}
            try { stmt.execute("ALTER TABLE bills ADD COLUMN transaction_ref TEXT"); } catch (SQLException ignored) {}

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS lab_reports (
                    id TEXT PRIMARY KEY,
                    patient_name TEXT NOT NULL,
                    doctor_name TEXT,
                    test_type TEXT,
                    test_parameter TEXT,
                    measured_value REAL,
                    unit TEXT,
                    reference_range TEXT,
                    is_critical INTEGER,
                    status TEXT,
                    clinical_notes TEXT,
                    date TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS discharge_summaries (
                    id TEXT PRIMARY KEY,
                    patient_name TEXT NOT NULL,
                    age INTEGER,
                    gender TEXT,
                    treating_doctor TEXT,
                    department TEXT,
                    admission_date TEXT,
                    discharge_date TEXT,
                    admission_diagnosis TEXT,
                    discharge_diagnosis TEXT,
                    clinical_course TEXT,
                    discharge_vitals TEXT,
                    discharge_condition TEXT,
                    medications TEXT,
                    diet_instructions TEXT,
                    follow_up_date TEXT,
                    follow_up_doctor TEXT,
                    warning_flags TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS medicines (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT,
                    dosage TEXT,
                    form TEXT,
                    stock_quantity INTEGER,
                    reorder_level INTEGER,
                    unit_price REAL,
                    batch_number TEXT,
                    expiry_date TEXT,
                    manufacturer TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS pharmacy_dispense_logs (
                    id TEXT PRIMARY KEY,
                    medicine_id TEXT,
                    medicine_name TEXT,
                    patient_name TEXT,
                    quantity INTEGER,
                    timestamp TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS blood_inventory (
                    blood_group TEXT PRIMARY KEY,
                    units_available INTEGER,
                    critical_level INTEGER,
                    storage_location TEXT,
                    last_updated TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS blood_requests (
                    id TEXT PRIMARY KEY,
                    patient_name TEXT NOT NULL,
                    blood_group TEXT,
                    units_requested INTEGER,
                    urgency TEXT,
                    department TEXT,
                    doctor_name TEXT,
                    status TEXT,
                    request_date TEXT
                )
            """);

            stmt.execute("""
                CREATE TABLE IF NOT EXISTS blood_donations (
                    id TEXT PRIMARY KEY,
                    donor_name TEXT NOT NULL,
                    phone TEXT,
                    blood_group TEXT,
                    units INTEGER,
                    screening_status TEXT,
                    donation_date TEXT
                )
            """);
        }
    }

    public boolean hasSeededData() {
        try (Connection conn = getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM doctors")) {
            if (rs.next()) {
                return rs.getInt(1) > 0;
            }
        } catch (SQLException e) {
            System.err.println("[JDBC] Error checking database seed state: " + e.getMessage());
        }
        return false;
    }

    // -------------------------------------------------------------
    // INDIVIDUAL JDBC UPSERT / DELETE OPERATIONS & TRANSACTIONS
    // -------------------------------------------------------------
    public void saveHospitalSettings(String branchCode, String name, String branch, String address,
                                     String contact, String hotline, String gstin, String currency, String tier,
                                     String license, String expiry) {
        String sql = """
            INSERT INTO hospital_settings(branch_code, hospital_name, branch_name, address, contact, hotline, gstin, currency, tier, license_key, expiry)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(branch_code) DO UPDATE SET
                hospital_name=excluded.hospital_name,
                branch_name=excluded.branch_name,
                address=excluded.address,
                contact=excluded.contact,
                hotline=excluded.hotline,
                gstin=excluded.gstin,
                currency=excluded.currency,
                tier=excluded.tier,
                license_key=excluded.license_key,
                expiry=excluded.expiry
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, branchCode);
            ps.setString(2, name);
            ps.setString(3, branch);
            ps.setString(4, address);
            ps.setString(5, contact);
            ps.setString(6, hotline);
            ps.setString(7, gstin);
            ps.setString(8, (currency != null && !currency.isBlank()) ? currency : "INR");
            ps.setString(9, tier);
            ps.setString(10, license);
            ps.setString(11, expiry);
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new IllegalStateException("Failed to persist hospital settings: " + e.getMessage(), e);
        }
    }

    public String[] loadHospitalSettings() {
        try (Connection conn = getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT * FROM hospital_settings LIMIT 1")) {
            if (rs.next()) {
                return new String[] {
                    rs.getString("branch_code"),
                    rs.getString("hospital_name"),
                    rs.getString("branch_name"),
                    rs.getString("address"),
                    rs.getString("contact"),
                    rs.getString("hotline"),
                    rs.getString("gstin"),
                    rs.getString("tier"),
                    rs.getString("license_key"),
                    rs.getString("expiry"),
                    rs.getString("currency")
                };
            }
        } catch (SQLException e) {
            System.err.println("[JDBC] loadHospitalSettings error: " + e.getMessage());
        }
        return null;
    }

    public boolean saveDispenseTransaction(Medicine m, PharmacyDispenseLog log) {
        String sqlMed = "UPDATE medicines SET stock_quantity = ? WHERE id = ?";
        String sqlLog = "INSERT OR REPLACE INTO pharmacy_dispense_logs(id, medicine_id, medicine_name, patient_name, quantity, timestamp) VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement psMed = conn.prepareStatement(sqlMed);
                 PreparedStatement psLog = conn.prepareStatement(sqlLog)) {
                psMed.setInt(1, m.getStockQuantity());
                psMed.setString(2, m.getId());
                psMed.executeUpdate();

                psLog.setString(1, log.getId());
                psLog.setString(2, log.getMedicineId());
                psLog.setString(3, log.getMedicineName());
                psLog.setString(4, log.getPatientName());
                psLog.setInt(5, log.getQuantity());
                psLog.setString(6, log.getTimestamp());
                psLog.executeUpdate();

                conn.commit();
                return true;
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            }
        } catch (SQLException e) {
            System.err.println("[JDBC] saveDispenseTransaction error: " + e.getMessage());
            return false;
        }
    }

    public boolean saveBloodFulfillTransaction(BloodInventory bi, BloodRequest req) {
        String sqlInv = "UPDATE blood_inventory SET units_available = ?, last_updated = ? WHERE blood_group = ?";
        String sqlReq = "UPDATE blood_requests SET status = ? WHERE id = ?";
        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement psInv = conn.prepareStatement(sqlInv);
                 PreparedStatement psReq = conn.prepareStatement(sqlReq)) {
                psInv.setInt(1, bi.getUnitsAvailable());
                psInv.setString(2, bi.getLastUpdated());
                psInv.setString(3, bi.getBloodGroup());
                psInv.executeUpdate();

                psReq.setString(1, req.getStatus());
                psReq.setString(2, req.getId());
                psReq.executeUpdate();

                conn.commit();
                return true;
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            }
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBloodFulfillTransaction error: " + e.getMessage());
            return false;
        }
    }

    public boolean saveBloodDonationTransaction(BloodInventory bi, BloodDonation don) {
        String sqlInv = "UPDATE blood_inventory SET units_available = ?, last_updated = ? WHERE blood_group = ?";
        String sqlDon = "INSERT OR REPLACE INTO blood_donations(id, donor_name, phone, blood_group, units, screening_status, donation_date) VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement psInv = conn.prepareStatement(sqlInv);
                 PreparedStatement psDon = conn.prepareStatement(sqlDon)) {
                psInv.setInt(1, bi.getUnitsAvailable());
                psInv.setString(2, bi.getLastUpdated());
                psInv.setString(3, bi.getBloodGroup());
                psInv.executeUpdate();

                psDon.setString(1, don.getId());
                psDon.setString(2, don.getDonorName());
                psDon.setString(3, don.getPhone());
                psDon.setString(4, don.getBloodGroup());
                psDon.setInt(5, don.getUnits());
                psDon.setString(6, don.getScreeningStatus());
                psDon.setString(7, don.getDonationDate());
                psDon.executeUpdate();

                conn.commit();
                return true;
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            }
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBloodDonationTransaction error: " + e.getMessage());
            return false;
        }
    }

    public void saveDoctor(Doctor d) {
        String sql = """
            INSERT INTO doctors(id, name, specialty, department, availability, experience_years, phone, email, room_number)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=excluded.name, specialty=excluded.specialty, department=excluded.department,
                availability=excluded.availability, experience_years=excluded.experience_years,
                phone=excluded.phone, email=excluded.email, room_number=excluded.room_number
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, d.getId());
            ps.setString(2, d.getName());
            ps.setString(3, d.getSpecialty());
            ps.setString(4, d.getDepartment());
            ps.setString(5, d.getAvailability());
            ps.setInt(6, d.getExperienceYears());
            ps.setString(7, d.getPhone());
            ps.setString(8, d.getEmail());
            ps.setString(9, d.getRoomNumber());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveDoctor error: " + e.getMessage());
        }
    }

    public void saveBed(Bed b) {
        String sql = """
            INSERT INTO beds(id, ward, status, patient_id, patient_name)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                ward=excluded.ward, status=excluded.status,
                patient_id=excluded.patient_id, patient_name=excluded.patient_name
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, b.getId());
            ps.setString(2, b.getWard());
            ps.setString(3, b.getStatus());
            ps.setString(4, b.getPatientId());
            ps.setString(5, b.getPatientName());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBed error: " + e.getMessage());
        }
    }

    public void savePatient(Patient p) {
        String sql = """
            INSERT INTO patients(id, name, age, gender, blood_group, phone, condition, status, bed_id, department, assigned_doctor, admission_date, medical_history)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=excluded.name, age=excluded.age, gender=excluded.gender, blood_group=excluded.blood_group,
                phone=excluded.phone, condition=excluded.condition, status=excluded.status, bed_id=excluded.bed_id,
                department=excluded.department, assigned_doctor=excluded.assigned_doctor,
                admission_date=excluded.admission_date, medical_history=excluded.medical_history
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, p.getId());
            ps.setString(2, p.getName());
            ps.setInt(3, p.getAge());
            ps.setString(4, p.getGender());
            ps.setString(5, p.getBloodGroup());
            ps.setString(6, p.getPhone());
            ps.setString(7, p.getCondition());
            ps.setString(8, p.getStatus());
            ps.setString(9, p.getBedId());
            ps.setString(10, p.getDepartment());
            ps.setString(11, p.getAssignedDoctor());
            ps.setString(12, p.getAdmissionDate());
            ps.setString(13, p.getMedicalHistory());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] savePatient error: " + e.getMessage());
        }
    }

    public void deletePatientById(String id) {
        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM patients WHERE id = ?")) {
            ps.setString(1, id);
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] deletePatientById error: " + e.getMessage());
        }
    }

    public void saveAppointment(Appointment a) {
        String sql = """
            INSERT INTO appointments(id, patient_name, doctor_name, department, date, time, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                patient_name=excluded.patient_name, doctor_name=excluded.doctor_name,
                department=excluded.department, date=excluded.date, time=excluded.time, status=excluded.status
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, a.getId());
            ps.setString(2, a.getPatientName());
            ps.setString(3, a.getDoctorName());
            ps.setString(4, a.getDepartment());
            ps.setString(5, a.getDate());
            ps.setString(6, a.getTime());
            ps.setString(7, a.getStatus());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveAppointment error: " + e.getMessage());
        }
    }

    public void saveTriage(TriageRecord t) {
        String sql = """
            INSERT INTO triage_queue(id, patient_name, age, heart_rate, spo2, blood_pressure, temperature, pain_scale, symptoms, esi_level, urgency_label, criteria_summary, treatment_queue, assigned_doctor, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                patient_name=excluded.patient_name, esi_level=excluded.esi_level, urgency_label=excluded.urgency_label,
                criteria_summary=excluded.criteria_summary, treatment_queue=excluded.treatment_queue, assigned_doctor=excluded.assigned_doctor
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, t.getId());
            ps.setString(2, t.getPatientName());
            ps.setInt(3, t.getAge());
            ps.setInt(4, t.getHeartRate());
            ps.setInt(5, t.getSpo2());
            ps.setString(6, t.getBloodPressure());
            ps.setDouble(7, t.getTemperature());
            ps.setInt(8, t.getPainScale());
            ps.setString(9, t.getSymptoms());
            ps.setInt(10, t.getEsiLevel());
            ps.setString(11, t.getUrgencyLabel());
            ps.setString(12, t.getCriteriaSummary());
            ps.setString(13, t.getTreatmentQueue());
            ps.setString(14, t.getAssignedDoctor());
            ps.setString(15, t.getTimestamp());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveTriage error: " + e.getMessage());
        }
    }

    public void deleteTriageById(String id) {
        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM triage_queue WHERE id = ?")) {
            ps.setString(1, id);
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] deleteTriageById error: " + e.getMessage());
        }
    }

    public void deleteTriageByPatientName(String patientName) {
        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM triage_queue WHERE LOWER(patient_name) = LOWER(?)")) {
            ps.setString(1, patientName);
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] deleteTriageByPatientName error: " + e.getMessage());
        }
    }

    public void saveBill(Bill b) {
        String sql = """
            INSERT INTO bills(id, patient_name, doctor_name, ward, days_stayed, bed_charges, doctor_fee, medicine_charges, lab_charges, subtotal, discount_scheme, discount_amount, tax, total_amount, payment_status, payment_method, transaction_ref, date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                payment_status=excluded.payment_status, payment_method=excluded.payment_method,
                transaction_ref=excluded.transaction_ref, discount_scheme=excluded.discount_scheme,
                discount_amount=excluded.discount_amount, tax=excluded.tax, total_amount=excluded.total_amount
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, b.getId());
            ps.setString(2, b.getPatientName());
            ps.setString(3, b.getDoctorName());
            ps.setString(4, b.getWard());
            ps.setInt(5, b.getDaysStayed());
            ps.setDouble(6, b.getBedCharges());
            ps.setDouble(7, b.getDoctorFee());
            ps.setDouble(8, b.getMedicineCharges());
            ps.setDouble(9, b.getLabCharges());
            ps.setDouble(10, b.getSubtotal());
            ps.setString(11, b.getDiscountScheme());
            ps.setDouble(12, b.getDiscountAmount());
            ps.setDouble(13, b.getTax());
            ps.setDouble(14, b.getTotalAmount());
            ps.setString(15, b.getPaymentStatus());
            ps.setString(16, b.getPaymentMethod());
            ps.setString(17, b.getTransactionRef());
            ps.setString(18, b.getDate());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBill error: " + e.getMessage());
        }
    }

    public void saveLabReport(LabReport l) {
        String sql = """
            INSERT INTO lab_reports(id, patient_name, doctor_name, test_type, test_parameter, measured_value, unit, reference_range, is_critical, status, clinical_notes, date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET status=excluded.status
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, l.getId());
            ps.setString(2, l.getPatientName());
            ps.setString(3, l.getDoctorName());
            ps.setString(4, l.getTestType());
            ps.setString(5, l.getTestParameter());
            ps.setDouble(6, l.getMeasuredValue());
            ps.setString(7, l.getUnit());
            ps.setString(8, l.getReferenceRange());
            ps.setInt(9, l.isCritical() ? 1 : 0);
            ps.setString(10, l.getStatus());
            ps.setString(11, l.getClinicalNotes());
            ps.setString(12, l.getDate());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveLabReport error: " + e.getMessage());
        }
    }

    public void saveDischargeSummary(DischargeSummary d) {
        String sql = """
            INSERT INTO discharge_summaries(id, patient_name, age, gender, treating_doctor, department, admission_date, discharge_date, admission_diagnosis, discharge_diagnosis, clinical_course, discharge_vitals, discharge_condition, medications, diet_instructions, follow_up_date, follow_up_doctor, warning_flags)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET discharge_condition=excluded.discharge_condition
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, d.getId());
            ps.setString(2, d.getPatientName());
            ps.setInt(3, d.getAge());
            ps.setString(4, d.getGender());
            ps.setString(5, d.getTreatingDoctor());
            ps.setString(6, d.getDepartment());
            ps.setString(7, d.getAdmissionDate());
            ps.setString(8, d.getDischargeDate());
            ps.setString(9, d.getAdmissionDiagnosis());
            ps.setString(10, d.getDischargeDiagnosis());
            ps.setString(11, d.getClinicalCourse());
            ps.setString(12, d.getDischargeVitals());
            ps.setString(13, d.getDischargeCondition());
            ps.setString(14, d.getMedications());
            ps.setString(15, d.getDietInstructions());
            ps.setString(16, d.getFollowUpDate());
            ps.setString(17, d.getFollowUpDoctor());
            ps.setString(18, d.getWarningFlags());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveDischargeSummary error: " + e.getMessage());
        }
    }

    public void saveMedicine(Medicine m) {
        String sql = """
            INSERT INTO medicines(id, name, category, dosage, form, stock_quantity, reorder_level, unit_price, batch_number, expiry_date, manufacturer)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                stock_quantity=excluded.stock_quantity, reorder_level=excluded.reorder_level,
                unit_price=excluded.unit_price, batch_number=excluded.batch_number, expiry_date=excluded.expiry_date
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, m.getId());
            ps.setString(2, m.getName());
            ps.setString(3, m.getCategory());
            ps.setString(4, m.getDosage());
            ps.setString(5, m.getForm());
            ps.setInt(6, m.getStockQuantity());
            ps.setInt(7, m.getReorderLevel());
            ps.setDouble(8, m.getUnitPrice());
            ps.setString(9, m.getBatchNumber());
            ps.setString(10, m.getExpiryDate());
            ps.setString(11, m.getManufacturer());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveMedicine error: " + e.getMessage());
        }
    }

    public void saveDispenseLog(PharmacyDispenseLog log) {
        String sql = """
            INSERT OR REPLACE INTO pharmacy_dispense_logs(id, medicine_id, medicine_name, patient_name, quantity, timestamp)
            VALUES (?, ?, ?, ?, ?, ?)
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, log.getId());
            ps.setString(2, log.getMedicineId());
            ps.setString(3, log.getMedicineName());
            ps.setString(4, log.getPatientName());
            ps.setInt(5, log.getQuantity());
            ps.setString(6, log.getTimestamp());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveDispenseLog error: " + e.getMessage());
        }
    }

    public void saveBloodInventory(BloodInventory bi) {
        String sql = """
            INSERT INTO blood_inventory(blood_group, units_available, critical_level, storage_location, last_updated)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(blood_group) DO UPDATE SET
                units_available=excluded.units_available, last_updated=excluded.last_updated
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, bi.getBloodGroup());
            ps.setInt(2, bi.getUnitsAvailable());
            ps.setInt(3, bi.getCriticalLevel());
            ps.setString(4, bi.getStorageLocation());
            ps.setString(5, bi.getLastUpdated());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBloodInventory error: " + e.getMessage());
        }
    }

    public void saveBloodRequest(BloodRequest req) {
        String sql = """
            INSERT INTO blood_requests(id, patient_name, blood_group, units_requested, urgency, department, doctor_name, status, request_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET status=excluded.status
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, req.getId());
            ps.setString(2, req.getPatientName());
            ps.setString(3, req.getBloodGroup());
            ps.setInt(4, req.getUnitsRequested());
            ps.setString(5, req.getUrgency());
            ps.setString(6, req.getDepartment());
            ps.setString(7, req.getDoctorName());
            ps.setString(8, req.getStatus());
            ps.setString(9, req.getRequestDate());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBloodRequest error: " + e.getMessage());
        }
    }

    public void saveBloodDonation(BloodDonation don) {
        String sql = """
            INSERT OR REPLACE INTO blood_donations(id, donor_name, phone, blood_group, units, screening_status, donation_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """;
        try (Connection conn = getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, don.getId());
            ps.setString(2, don.getDonorName());
            ps.setString(3, don.getPhone());
            ps.setString(4, don.getBloodGroup());
            ps.setInt(5, don.getUnits());
            ps.setString(6, don.getScreeningStatus());
            ps.setString(7, don.getDonationDate());
            ps.executeUpdate();
        } catch (SQLException e) {
            System.err.println("[JDBC] saveBloodDonation error: " + e.getMessage());
        }
    }

    // -------------------------------------------------------------
    // BULK HYDRATION FROM SQLITE (SELECT QUERIES)
    // -------------------------------------------------------------
    public List<Doctor> loadAllDoctors() {
        List<Doctor> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM doctors")) {
            while (rs.next()) {
                list.add(new Doctor(rs.getString("id"), rs.getString("name"), rs.getString("specialty"),
                    rs.getString("department"), rs.getString("availability"), rs.getInt("experience_years"),
                    rs.getString("phone"), rs.getString("email"), rs.getString("room_number")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllDoctors error: " + e.getMessage()); }
        return list;
    }

    public List<Bed> loadAllBeds() {
        List<Bed> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM beds")) {
            while (rs.next()) {
                list.add(new Bed(rs.getString("id"), rs.getString("ward"), rs.getString("status"),
                    rs.getString("patient_id"), rs.getString("patient_name")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllBeds error: " + e.getMessage()); }
        return list;
    }

    public List<Patient> loadAllPatients() {
        List<Patient> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM patients")) {
            while (rs.next()) {
                list.add(new Patient(rs.getString("id"), rs.getString("name"), rs.getInt("age"),
                    rs.getString("gender"), rs.getString("blood_group"), rs.getString("phone"),
                    rs.getString("condition"), rs.getString("status"), rs.getString("bed_id"),
                    rs.getString("department"), rs.getString("assigned_doctor"),
                    rs.getString("admission_date"), rs.getString("medical_history")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllPatients error: " + e.getMessage()); }
        return list;
    }

    public List<Appointment> loadAllAppointments() {
        List<Appointment> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM appointments ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new Appointment(rs.getString("id"), rs.getString("patient_name"), rs.getString("doctor_name"),
                    rs.getString("department"), rs.getString("date"), rs.getString("time"), rs.getString("status")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllAppointments error: " + e.getMessage()); }
        return list;
    }

    public List<TriageRecord> loadAllTriage() {
        List<TriageRecord> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM triage_queue ORDER BY esi_level ASC")) {
            while (rs.next()) {
                list.add(new TriageRecord(rs.getString("id"), rs.getString("patient_name"), rs.getInt("age"),
                    rs.getInt("heart_rate"), rs.getInt("spo2"), rs.getString("blood_pressure"),
                    rs.getDouble("temperature"), rs.getInt("pain_scale"), rs.getString("symptoms"),
                    rs.getInt("esi_level"), rs.getString("urgency_label"),
                    rs.getString("criteria_summary"), rs.getString("treatment_queue"), rs.getString("assigned_doctor"),
                    rs.getString("timestamp")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllTriage error: " + e.getMessage()); }
        return list;
    }

    public List<Bill> loadAllBills() {
        List<Bill> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM bills ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new Bill(rs.getString("id"), rs.getString("patient_name"), rs.getString("doctor_name"),
                    rs.getString("ward"), rs.getInt("days_stayed"), rs.getDouble("bed_charges"),
                    rs.getDouble("doctor_fee"), rs.getDouble("medicine_charges"), rs.getDouble("lab_charges"),
                    rs.getDouble("subtotal"), rs.getString("discount_scheme"), rs.getDouble("discount_amount"),
                    rs.getDouble("tax"), rs.getDouble("total_amount"), rs.getString("payment_status"),
                    rs.getString("payment_method"), rs.getString("transaction_ref"), rs.getString("date")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllBills error: " + e.getMessage()); }
        return list;
    }

    public List<LabReport> loadAllLabReports() {
        List<LabReport> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM lab_reports ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new LabReport(rs.getString("id"), rs.getString("patient_name"), rs.getString("doctor_name"),
                    rs.getString("test_type"), rs.getString("test_parameter"), rs.getDouble("measured_value"),
                    rs.getString("unit"), rs.getString("reference_range"), rs.getInt("is_critical") == 1,
                    rs.getString("status"), rs.getString("clinical_notes"), rs.getString("date")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllLabReports error: " + e.getMessage()); }
        return list;
    }

    public List<DischargeSummary> loadAllDischarges() {
        List<DischargeSummary> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM discharge_summaries ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new DischargeSummary(rs.getString("id"), rs.getString("patient_name"), rs.getInt("age"),
                    rs.getString("gender"), rs.getString("treating_doctor"), rs.getString("department"),
                    rs.getString("admission_date"), rs.getString("discharge_date"), rs.getString("admission_diagnosis"),
                    rs.getString("discharge_diagnosis"), rs.getString("clinical_course"), rs.getString("discharge_vitals"),
                    rs.getString("discharge_condition"), rs.getString("medications"), rs.getString("diet_instructions"),
                    rs.getString("follow_up_date"), rs.getString("follow_up_doctor"), rs.getString("warning_flags")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllDischarges error: " + e.getMessage()); }
        return list;
    }

    public List<Medicine> loadAllMedicines() {
        List<Medicine> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM medicines")) {
            while (rs.next()) {
                list.add(new Medicine(rs.getString("id"), rs.getString("name"), rs.getString("category"),
                    rs.getString("dosage"), rs.getString("form"), rs.getInt("stock_quantity"),
                    rs.getInt("reorder_level"), rs.getDouble("unit_price"), rs.getString("batch_number"),
                    rs.getString("expiry_date"), rs.getString("manufacturer")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllMedicines error: " + e.getMessage()); }
        return list;
    }

    public List<PharmacyDispenseLog> loadAllDispenseLogs() {
        List<PharmacyDispenseLog> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM pharmacy_dispense_logs ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new PharmacyDispenseLog(rs.getString("id"), rs.getString("medicine_id"),
                    rs.getString("medicine_name"), rs.getString("patient_name"), rs.getInt("quantity"), rs.getString("timestamp")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllDispenseLogs error: " + e.getMessage()); }
        return list;
    }

    public List<BloodInventory> loadAllBloodInventory() {
        List<BloodInventory> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM blood_inventory")) {
            while (rs.next()) {
                list.add(new BloodInventory(rs.getString("blood_group"), rs.getInt("units_available"),
                    rs.getInt("critical_level"), rs.getString("storage_location"), rs.getString("last_updated")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllBloodInventory error: " + e.getMessage()); }
        return list;
    }

    public List<BloodRequest> loadAllBloodRequests() {
        List<BloodRequest> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM blood_requests ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new BloodRequest(rs.getString("id"), rs.getString("patient_name"), rs.getString("blood_group"),
                    rs.getInt("units_requested"), rs.getString("urgency"), rs.getString("department"),
                    rs.getString("doctor_name"), rs.getString("status"), rs.getString("request_date")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllBloodRequests error: " + e.getMessage()); }
        return list;
    }

    public List<BloodDonation> loadAllBloodDonations() {
        List<BloodDonation> list = new ArrayList<>();
        try (Connection conn = getConnection(); Statement st = conn.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM blood_donations ORDER BY id DESC")) {
            while (rs.next()) {
                list.add(new BloodDonation(rs.getString("id"), rs.getString("donor_name"), rs.getString("phone"),
                    rs.getString("blood_group"), rs.getInt("units"), rs.getString("screening_status"), rs.getString("donation_date")));
            }
        } catch (SQLException e) { System.err.println("[JDBC] loadAllBloodDonations error: " + e.getMessage()); }
        return list;
    }
}
