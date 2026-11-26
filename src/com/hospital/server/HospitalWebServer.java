package com.hospital.server;

import com.hospital.model.*;
import com.hospital.service.DrugSafetyEngine;
import com.hospital.service.HospitalDataService;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.*;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

public class HospitalWebServer {

    private final int port;
    private final Path webRoot;
    private final HospitalDataService dataService;

    public HospitalWebServer(int port) {
        this(port, "web");
    }

    public HospitalWebServer(int port, String webPath) {
        this.port = port;
        this.webRoot = Paths.get(webPath != null && !webPath.isBlank() ? webPath : "web");
        this.dataService = HospitalDataService.getInstance();
    }

    public void start() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor()); // Java 21+ Virtual Threads!

        // Static files (Web dashboard)
        server.createContext("/", this::handleStaticFiles);

        // REST API routes
        server.createContext("/api/stats", this::handleStats);
        server.createContext("/api/patients", this::handlePatients);
        server.createContext("/api/patients/update", this::handlePatientUpdate);
        server.createContext("/api/patients/delete", this::handlePatientDelete);
        server.createContext("/api/doctors", this::handleDoctors);
        server.createContext("/api/doctors/status", this::handleDoctorStatus);
        server.createContext("/api/beds", this::handleBeds);
        server.createContext("/api/beds/toggle", this::handleBedToggle);
        server.createContext("/api/appointments", this::handleAppointments);
        server.createContext("/api/appointments/status", this::handleAppointmentStatus);
        server.createContext("/api/triage", this::handleTriage);
        server.createContext("/api/triage/update", this::handleTriageUpdate);
        server.createContext("/api/triage/delete", this::handleTriageDelete);
        server.createContext("/api/bills", this::handleBills);
        server.createContext("/api/bills/pay", this::handleBillPay);
        server.createContext("/api/labs", this::handleLabReports);
        server.createContext("/api/discharges", this::handleDischarges);
        server.createContext("/api/export/csv", this::handleCsvExport);
        server.createContext("/api/prescriptions/check", this::handleDrugSafety);
        server.createContext("/api/vitals/live", this::handleLiveVitals);
        server.createContext("/api/pharmacy", this::handlePharmacy);
        server.createContext("/api/pharmacy/logs", this::handlePharmacyLogs);
        server.createContext("/api/pharmacy/dispense", this::handlePharmacyDispense);
        server.createContext("/api/pharmacy/restock", this::handlePharmacyRestock);
        server.createContext("/api/bloodbank", this::handleBloodBank);
        server.createContext("/api/bloodbank/request", this::handleBloodBankRequest);
        server.createContext("/api/bloodbank/fulfill", this::handleBloodBankFulfill);
        server.createContext("/api/bloodbank/donate", this::handleBloodBankDonate);
        server.createContext("/api/hospital/settings", this::handleHospitalSettings);
        server.createContext("/api/auth/login", this::handleAuthLogin);

        server.start();
        System.out.println("==================================================================");
        System.out.println("  + HOSPITAL COMMAND CENTER WEB SERVER STARTED SUCCESSFULLY! +   ");
        System.out.println("  Access Dashboard: http://localhost:" + port);
        System.out.println("==================================================================");
    }

    private boolean enforceMethod(HttpExchange exchange, String... allowedMethods) throws IOException {
        String method = exchange.getRequestMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().set("Access-Control-Allow-Methods", String.join(", ", allowedMethods) + ", OPTIONS");
            exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return false;
        }
        for (String m : allowedMethods) {
            if (m.equalsIgnoreCase(method)) return true;
        }
        sendJsonResponse(exchange, 405, "{\"error\":\"Method not allowed\"}");
        return false;
    }

    private void handleStaticFiles(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "HEAD")) return;

        String pathStr = exchange.getRequestURI().getPath();
        if (pathStr == null || pathStr.equals("/") || pathStr.isEmpty()) {
            pathStr = "/index.html";
        }
        if (pathStr.contains("..")) {
            sendJsonResponse(exchange, 403, "{\"error\":\"Access denied\"}");
            return;
        }

        Path normalizedRoot = webRoot.toAbsolutePath().normalize();
        String relPath = pathStr.startsWith("/") ? pathStr.substring(1) : pathStr;
        Path target = normalizedRoot.resolve(relPath).normalize();
        if (!target.startsWith(normalizedRoot)) {
            sendJsonResponse(exchange, 403, "{\"error\":\"Access denied\"}");
            return;
        }

        if (Files.exists(target) && !Files.isDirectory(target)) {
            byte[] bytes = Files.readAllBytes(target);
            String contentType = "text/html; charset=UTF-8";
            if (pathStr.endsWith(".css")) contentType = "text/css; charset=UTF-8";
            else if (pathStr.endsWith(".js")) contentType = "application/javascript; charset=UTF-8";
            else if (pathStr.endsWith(".json")) contentType = "application/json; charset=UTF-8";

            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.getResponseHeaders().set("Cache-Control", "no-store");
            sendResponse(exchange, 200, bytes);
        } else {
            sendJsonResponse(exchange, 404, "{\"error\":\"File not found\"}");
        }
    }

    private void handleStats(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        sendJsonResponse(exchange, 200, dataService.getHospitalStatsJson());
    }

    private void handlePatients(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getAllPatients().stream().map(Patient::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            try {
                Patient p = dataService.addPatient(
                    body.getOrDefault("name", "Unknown"),
                    parseIntSafe(body.get("age"), 30),
                    body.getOrDefault("gender", "Other"),
                    body.getOrDefault("bloodGroup", "O+"),
                    body.getOrDefault("phone", "N/A"),
                    body.getOrDefault("condition", "General Checkup"),
                    body.getOrDefault("department", "General Medicine"),
                    body.getOrDefault("assignedDoctor", "On-Duty Consultant"),
                    body.getOrDefault("medicalHistory", "Standard clinical intake."),
                    body.get("bedId"),
                    body.get("status")
                );
                sendJsonResponse(exchange, 201, p.toJson());
            } catch (IllegalArgumentException ex) {
                sendJsonResponse(exchange, 400, "{\"error\":\"" + JsonUtil.escape(ex.getMessage()) + "\"}");
            } catch (IllegalStateException ex) {
                sendJsonResponse(exchange, 409, "{\"error\":\"" + JsonUtil.escape(ex.getMessage()) + "\"}");
            }
        }
    }

    private void handlePatientUpdate(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        if (id == null || id.isBlank()) {
            sendJsonResponse(exchange, 400, "{\"error\":\"Missing patient ID\"}");
            return;
        }
        try {
            Patient updated = dataService.updatePatient(
                id,
                body.getOrDefault("name", "Unknown"),
                parseIntSafe(body.get("age"), 30),
                body.getOrDefault("gender", "Other"),
                body.getOrDefault("bloodGroup", "O+"),
                body.getOrDefault("phone", "N/A"),
                body.getOrDefault("condition", "General Checkup"),
                body.getOrDefault("department", "General Medicine"),
                body.getOrDefault("assignedDoctor", "On-Duty Consultant"),
                body.getOrDefault("status", "ACTIVE"),
                body.getOrDefault("medicalHistory", "Updated clinical notes."),
                body.get("bedId")
            );
            if (updated != null) {
                sendJsonResponse(exchange, 200, updated.toJson());
            } else {
                sendJsonResponse(exchange, 404, "{\"error\":\"Patient not found\"}");
            }
        } catch (IllegalArgumentException ex) {
            sendJsonResponse(exchange, 400, "{\"error\":\"" + JsonUtil.escape(ex.getMessage()) + "\"}");
        } catch (IllegalStateException ex) {
            sendJsonResponse(exchange, 409, "{\"error\":\"" + JsonUtil.escape(ex.getMessage()) + "\"}");
        }
    }

    private void handlePatientDelete(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        boolean ok = dataService.deletePatient(id);
        sendJsonResponse(exchange, ok ? 200 : 404, "{\"success\":" + ok + "}");
    }

    private void handleDoctors(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        String json = "[" + dataService.getAllDoctors().stream().map(Doctor::toJson).collect(Collectors.joining(",")) + "]";
        sendJsonResponse(exchange, 200, json);
    }

    private void handleDoctorStatus(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String idOrName = body.containsKey("id") ? body.get("id") : body.get("name");
        String availability = body.get("availability");
        Doctor updated = dataService.updateDoctorAvailability(idOrName, availability);
        if (updated != null) {
            sendJsonResponse(exchange, 200, updated.toJson());
        } else {
            sendJsonResponse(exchange, 404, "{\"error\":\"Doctor not found or invalid availability\"}");
        }
    }

    private void handleBeds(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        String json = "[" + dataService.getAllBeds().stream().map(Bed::toJson).collect(Collectors.joining(",")) + "]";
        sendJsonResponse(exchange, 200, json);
    }

    private void handleBedToggle(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String bedId = body.get("bedId");
        String status = body.get("status");
        String patientId = body.get("patientId");
        String patientName = body.get("patientName");

        if ("OCCUPIED".equalsIgnoreCase(status) && (patientName == null || patientName.isBlank()) && (patientId == null || patientId.isBlank())) {
            sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Please select or enter a patient name before marking a bed OCCUPIED.\"}");
            return;
        }

        boolean ok = dataService.assignBed(bedId, status, patientId, patientName);
        sendJsonResponse(exchange, ok ? 200 : 400, "{\"success\":" + ok + "}");
    }

    private void handleAppointments(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getAllAppointments().stream().map(Appointment::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            String patientName = body.getOrDefault("patientName", "Anonymous");
            String doctorName = body.getOrDefault("doctorName", "Duty Doctor");
            String dept = body.getOrDefault("department", "General");
            String date = body.getOrDefault("date", "Today");
            String time = body.getOrDefault("time", "10:00 AM");

            String conflictPatient = dataService.findDoctorSlotConflict(doctorName, date, time);
            if (conflictPatient != null) {
                sendJsonResponse(exchange, 409, String.format(
                    "{\"error\":\"%s is already booked on %s at %s (Patient: %s). Please pick another time slot or available doctor.\"}",
                    JsonUtil.escape(doctorName), JsonUtil.escape(date), JsonUtil.escape(time), JsonUtil.escape(conflictPatient)
                ));
                return;
            }

            Appointment apt = dataService.addAppointment(patientName, doctorName, dept, date, time);
            sendJsonResponse(exchange, 201, apt.toJson());
        }
    }

    private void handleAppointmentStatus(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        String status = body.get("status");
        boolean ok = dataService.updateAppointmentStatus(id, status);
        sendJsonResponse(exchange, ok ? 200 : 404, "{\"success\":" + ok + "}");
    }

    private void handleTriage(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getTriageQueue().stream().map(TriageRecord::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            TriageRecord record = dataService.addTriage(
                body.getOrDefault("patientName", "Emergency Patient"),
                parseIntSafe(body.get("age"), 40),
                parseIntSafe(body.get("heartRate"), 85),
                parseIntSafe(body.get("spo2"), 98),
                body.getOrDefault("bloodPressure", "120/80"),
                parseDoubleSafe(body.get("temperature"), 37.0),
                parseIntSafe(body.get("painScale"), 3),
                body.getOrDefault("symptoms", "Not specified"),
                parseIntSafe(body.get("overrideEsi"), 0),
                body.get("treatmentQueue"),
                body.get("assignedDoctor")
            );
            sendJsonResponse(exchange, 201, record.toJson());
        }
    }

    private void handleTriageUpdate(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        int esi = parseIntSafe(body.get("esiLevel"), 0);
        String queue = body.get("treatmentQueue");
        String doctor = body.get("assignedDoctor");
        TriageRecord updated = dataService.updateTriageQueue(id, esi, queue, doctor);
        if (updated != null) {
            sendJsonResponse(exchange, 200, updated.toJson());
        } else {
            sendJsonResponse(exchange, 404, "{\"error\":\"Triage record not found\"}");
        }
    }

    private void handleTriageDelete(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        boolean ok = dataService.deleteTriage(body.get("id"));
        sendJsonResponse(exchange, ok ? 200 : 404, "{\"success\":" + ok + "}");
    }

    private void handleBills(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getAllBills().stream().map(Bill::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            String patientName = body.getOrDefault("patientName", "Patient");
            String doctorName = body.getOrDefault("doctorName", "Attending Doctor");
            String ward = body.getOrDefault("ward", "GENERAL");
            int days = parseIntSafe(body.get("daysStayed"), 1);
            double bedRate = parseDoubleSafe(body.get("bedRate"), 1200.0);
            double docFee = parseDoubleSafe(body.get("doctorFee"), 1000.0);
            double medCharges = parseDoubleSafe(body.get("medicineCharges"), 500.0);
            double labCharges = parseDoubleSafe(body.get("labCharges"), 0.0);
            String status = body.getOrDefault("paymentStatus", "PAID");
            String discountScheme = body.getOrDefault("discountScheme", "NONE");

            Bill bill = dataService.createBill(patientName, doctorName, ward, days, bedRate, docFee, medCharges, labCharges, status, discountScheme);
            sendJsonResponse(exchange, 201, bill.toJson());
        }
    }

    private void handleBillPay(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        String paymentMethod = body.getOrDefault("paymentMethod", "UPI QR");
        String transactionRef = body.getOrDefault("transactionRef", "");
        boolean ok = dataService.markBillPaid(id, paymentMethod, transactionRef);
        sendJsonResponse(exchange, ok ? 200 : 404, String.format(
            "{\"success\":%b,\"paymentMethod\":\"%s\",\"transactionRef\":\"%s\"}",
            ok, JsonUtil.escape(paymentMethod), JsonUtil.escape(transactionRef)
        ));
    }

    private void handleLabReports(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getAllLabReports().stream().map(LabReport::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            String patientName = body.getOrDefault("patientName", "Patient");
            String doctorName = body.getOrDefault("doctorName", "Attending Doctor");
            String testType = body.getOrDefault("testType", "General Pathology");
            String testParameter = body.getOrDefault("testParameter", "Biomarker");
            double val = parseDoubleSafe(body.get("measuredValue"), 0.0);
            String unit = body.getOrDefault("unit", "units");
            String refRange = body.getOrDefault("referenceRange", "Normal");
            double minNormal = parseDoubleSafe(body.get("minNormal"), 0.0);
            double maxNormal = parseDoubleSafe(body.get("maxNormal"), 100.0);
            double panicThreshold = parseDoubleSafe(body.get("panicThreshold"), 0.0);
            String notes = body.getOrDefault("clinicalNotes", "Clinical specimen analyzed.");

            LabReport report = dataService.createLabReport(patientName, doctorName, testType, testParameter, val, unit, refRange, minNormal, maxNormal, panicThreshold, notes);
            sendJsonResponse(exchange, 201, report.toJson());
        }
    }

    private void handleDischarges(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getAllDischargeSummaries().stream().map(DischargeSummary::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            String patientName = body.getOrDefault("patientName", "Patient");
            int age = parseIntSafe(body.get("age"), 45);
            String gender = body.getOrDefault("gender", "Male");
            String doctorName = body.getOrDefault("doctorName", "Treating Physician");
            String department = body.getOrDefault("department", "General Medicine");
            String admissionDate = body.getOrDefault("admissionDate", "2026-11-20");
            String dischargeDate = body.getOrDefault("dischargeDate", "");
            String admissionDiagnosis = body.getOrDefault("admissionDiagnosis", "Clinical Admission");
            String dischargeDiagnosis = body.getOrDefault("dischargeDiagnosis", "Recovered");
            String clinicalCourse = body.getOrDefault("clinicalCourse", "Treated conservatively with clinical improvement.");
            String dischargeVitals = body.getOrDefault("dischargeVitals", "BP: 120/80 mmHg | HR: 72 bpm | SpO2: 99% | Temp: 98.6°F");
            String dischargeCondition = body.getOrDefault("dischargeCondition", "Stable / Ambulatory");
            String medications = body.getOrDefault("medications", "Routine maintenance medications as advised.");
            String dietInstructions = body.getOrDefault("dietInstructions", "Regular balanced diet, adequate hydration.");
            String followUpDate = body.getOrDefault("followUpDate", "In 10 days");
            String followUpDoctor = body.getOrDefault("followUpDoctor", doctorName);
            String warningFlags = body.getOrDefault("warningFlags", "Report to ER immediately if acute symptoms recur.");

            DischargeSummary ds = dataService.createDischargeSummary(
                patientName, age, gender, doctorName, department,
                admissionDate, dischargeDate, admissionDiagnosis, dischargeDiagnosis,
                clinicalCourse, dischargeVitals, dischargeCondition,
                medications, dietInstructions, followUpDate, followUpDoctor, warningFlags
            );
            sendJsonResponse(exchange, 201, ds.toJson());
        }
    }

    private void handleCsvExport(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        String query = exchange.getRequestURI().getQuery();
        String type = "billing";
        if (query != null) {
            for (String param : query.split("&")) {
                String[] pair = param.split("=", 2);
                if (pair.length == 2 && "type".equalsIgnoreCase(pair[0])) {
                    type = pair[1].toLowerCase();
                }
            }
        }

        String csvData;
        String filename;
        switch (type) {
            case "patients":
                csvData = dataService.generatePatientsCsv();
                filename = "MedCore_Patients_Registry_Report.csv";
                break;
            case "labs":
                csvData = dataService.generateLabsCsv();
                filename = "MedCore_Pathology_Labs_Report.csv";
                break;
            case "discharges":
                csvData = dataService.generateDischargesCsv();
                filename = "MedCore_Discharge_Summaries_Report.csv";
                break;
            case "triage":
                csvData = dataService.generateTriageCsv();
                filename = "MedCore_Emergency_Triage_Report.csv";
                break;
            case "beds":
                csvData = dataService.generateBedsCsv();
                filename = "MedCore_Ward_Beds_Report.csv";
                break;
            case "pharmacy":
                csvData = dataService.generatePharmacyCsv();
                filename = "MedCore_Pharmacy_Inventory_Report.csv";
                break;
            case "bloodbank":
                csvData = dataService.generateBloodBankCsv();
                filename = "MedCore_Blood_Reserves_Report.csv";
                break;
            case "blooddonors":
                csvData = dataService.generateBloodDonorsCsv();
                filename = "MedCore_Blood_Donors_Log.csv";
                break;
            case "billing":
            default:
                csvData = dataService.generateBillingCsv();
                filename = "MedCore_Financial_Billing_Report.csv";
                break;
        }

        byte[] bytes = ("\uFEFF" + csvData).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/csv; charset=UTF-8");
        exchange.getResponseHeaders().set("Content-Disposition", "attachment; filename=\"" + filename + "\"");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.sendResponseHeaders(200, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private void handleDrugSafety(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String drug1 = body.get("primaryDrug");
        String drug2 = body.get("secondaryDrug");
        String allergy = body.get("allergy");
        DrugSafetyEngine.SafetyResult res = DrugSafetyEngine.checkPrescription(drug1, drug2, allergy);
        sendJsonResponse(exchange, 200, res.toJson());
    }

    private void handleLiveVitals(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        String requestedBedId = null;
        String query = exchange.getRequestURI().getRawQuery();
        if (query != null) {
            for (String param : query.split("&")) {
                String[] pair = param.split("=", 2);
                if (pair.length == 2 && "bedId".equalsIgnoreCase(pair[0])) {
                    requestedBedId = URLDecoder.decode(pair[1], StandardCharsets.UTF_8);
                    break;
                }
            }
        }

        Collection<Bed> allBeds = dataService.getAllBeds();
        Bed targetBed = null;
        if (requestedBedId != null && !requestedBedId.isBlank()) {
            for (Bed b : allBeds) {
                if (b.getId().equalsIgnoreCase(requestedBedId.trim())) {
                    targetBed = b;
                    break;
                }
            }
        }
        if (targetBed == null) {
            // Default to first occupied ICU bed, else first occupied bed, else first bed
            for (Bed b : allBeds) {
                if ("OCCUPIED".equalsIgnoreCase(b.getStatus()) && "ICU".equalsIgnoreCase(b.getWard())) {
                    targetBed = b;
                    break;
                }
            }
            if (targetBed == null) {
                for (Bed b : allBeds) {
                    if ("OCCUPIED".equalsIgnoreCase(b.getStatus())) {
                        targetBed = b;
                        break;
                    }
                }
            }
            if (targetBed == null && !allBeds.isEmpty()) {
                targetBed = allBeds.iterator().next();
            }
        }

        String bedId = targetBed != null ? targetBed.getId() : "ICU-101";
        String ward = targetBed != null ? targetBed.getWard() : "ICU";
        String bedStatus = targetBed != null ? targetBed.getStatus() : "AVAILABLE";
        String patientId = targetBed != null && targetBed.getPatientId() != null ? targetBed.getPatientId() : "";
        String patientName = targetBed != null && targetBed.getPatientName() != null ? targetBed.getPatientName() : "";
        boolean occupied = "OCCUPIED".equalsIgnoreCase(bedStatus) && !patientName.isBlank();

        Patient matchedPatient = null;
        if (occupied) {
            if (!patientId.isBlank()) {
                matchedPatient = dataService.getPatientById(patientId);
            }
            if (matchedPatient == null) {
                for (Patient p : dataService.getAllPatients()) {
                    if (p.getName().equalsIgnoreCase(patientName)) {
                        matchedPatient = p;
                        patientId = p.getId();
                        break;
                    }
                }
            }
        }

        String condition = matchedPatient != null ? matchedPatient.getCondition() : "";
        String doctor = matchedPatient != null ? matchedPatient.getAssignedDoctor() : "";

        if (!occupied) {
            String json = String.format(
                Locale.US,
                "{\"bedId\":\"%s\",\"ward\":\"%s\",\"bedStatus\":\"%s\",\"occupied\":false,\"patientId\":\"\",\"patientName\":\"\",\"condition\":\"\",\"doctor\":\"\",\"heartRate\":0,\"spo2\":0,\"bloodPressure\":\"--/--\",\"map\":0,\"temperature\":0.0,\"ecg\":[]}",
                escapeJsonText(bedId), escapeJsonText(ward), escapeJsonText(bedStatus)
            );
            sendJsonResponse(exchange, 200, json);
            return;
        }

        // Baseline clinical vitals anchored from triage record or ward/patient acuity
        int anchorHr = 76;
        int anchorSpo2 = 98;
        int anchorSys = 120;
        int anchorDia = 78;
        double anchorTemp = 36.9;

        int seedHash = Math.abs((bedId + ":" + patientName).hashCode());
        anchorHr = 70 + (seedHash % 14);
        anchorSpo2 = 96 + (seedHash % 4);
        anchorSys = 114 + (seedHash % 18);
        anchorDia = 72 + (seedHash % 12);
        anchorTemp = 36.6 + ((seedHash % 7) * 0.1);

        if ("ICU".equalsIgnoreCase(ward)) {
            anchorHr += 8;
            anchorSpo2 = Math.max(91, anchorSpo2 - 2);
            anchorSys += 6;
        } else if ("EMERGENCY".equalsIgnoreCase(ward)) {
            anchorHr += 12;
            anchorSpo2 = Math.max(92, anchorSpo2 - 1);
        } else if ("HDU".equalsIgnoreCase(ward)) {
            anchorHr += 4;
        }

        TriageRecord matchedTriage = null;
        for (TriageRecord tr : dataService.getTriageQueue()) {
            if (tr.getPatientName() != null && tr.getPatientName().equalsIgnoreCase(patientName)) {
                matchedTriage = tr;
                break;
            }
        }
        if (matchedTriage != null) {
            anchorHr = matchedTriage.getHeartRate();
            anchorSpo2 = matchedTriage.getSpo2();
            anchorTemp = matchedTriage.getTemperature();
            String bpStr = matchedTriage.getBloodPressure();
            if (bpStr != null && bpStr.contains("/")) {
                String[] bpParts = bpStr.split("/");
                anchorSys = parseIntSafe(bpParts[0], anchorSys);
                anchorDia = parseIntSafe(bpParts[1], anchorDia);
            }
        }

        Random r = new Random();
        int hr = Math.max(48, Math.min(165, anchorHr + r.nextInt(5) - 2));
        int spo2 = Math.max(82, Math.min(100, anchorSpo2 + r.nextInt(3) - 1));
        int sys = Math.max(85, Math.min(200, anchorSys + r.nextInt(7) - 3));
        int dia = Math.max(50, Math.min(120, anchorDia + r.nextInt(5) - 2));
        double temp = Math.max(35.5, Math.min(40.5, anchorTemp + ((r.nextDouble() - 0.5) * 0.2)));
        int map = dia + (sys - dia) / 3;

        List<Integer> ecgWave = new ArrayList<>();
        for (int i = 0; i < 15; i++) {
            ecgWave.add(50 + r.nextInt(30) - 15);
        }

        String json = String.format(
            Locale.US,
            "{\"bedId\":\"%s\",\"ward\":\"%s\",\"bedStatus\":\"%s\",\"occupied\":true,\"patientId\":\"%s\",\"patientName\":\"%s\",\"condition\":\"%s\",\"doctor\":\"%s\",\"heartRate\":%d,\"spo2\":%d,\"bloodPressure\":\"%d/%d\",\"map\":%d,\"temperature\":%.1f,\"ecg\":%s}",
            escapeJsonText(bedId), escapeJsonText(ward), escapeJsonText(bedStatus),
            escapeJsonText(patientId), escapeJsonText(patientName),
            escapeJsonText(condition), escapeJsonText(doctor),
            hr, spo2, sys, dia, map, temp, ecgWave.toString()
        );
        sendJsonResponse(exchange, 200, json);
    }

    private String escapeJsonText(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "")
                .replace("\t", " ");
    }

    private void handlePharmacy(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            String json = "[" + dataService.getAllMedicines().stream().map(Medicine::toJson).collect(Collectors.joining(",")) + "]";
            sendJsonResponse(exchange, 200, json);
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            String name = body.getOrDefault("name", "Medicine");
            String cat = body.getOrDefault("category", "General");
            String dosage = body.getOrDefault("dosage", "10mg");
            String form = body.getOrDefault("form", "Tablet");
            int stock = Math.max(0, parseIntSafe(body.get("stockQuantity"), 100));
            int reorder = Math.max(0, parseIntSafe(body.get("reorderLevel"), 30));
            double price = Math.max(0.0, parseDoubleSafe(body.get("unitPrice"), 10.0));
            String batch = body.getOrDefault("batchNumber", "BAT-NEW");
            String exp = body.getOrDefault("expiryDate", "2028-12-31");
            String mfg = body.getOrDefault("manufacturer", "MedCore Pharma");

            Medicine med = dataService.createMedicine(name, cat, dosage, form, stock, reorder, price, batch, exp, mfg);
            sendJsonResponse(exchange, 201, med.toJson());
        }
    }

    private void handlePharmacyLogs(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        String json = "[" + dataService.getAllDispenseLogs().stream().map(PharmacyDispenseLog::toJson).collect(Collectors.joining(",")) + "]";
        sendJsonResponse(exchange, 200, json);
    }

    private void handlePharmacyDispense(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        int qty = parseIntSafe(body.get("quantity"), 1);
        String patientName = body.getOrDefault("patientName", "Inpatient Ward");
        Medicine med = dataService.getMedicineById(id);
        if (med == null) {
            sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Medication SKU not found\"}");
            return;
        }
        if (qty <= 0 || qty > med.getStockQuantity()) {
            sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Insufficient stock: only " + med.getStockQuantity() + " units available.\"}");
            return;
        }
        boolean ok = dataService.dispenseMedicine(id, qty, patientName);
        sendJsonResponse(exchange, ok ? 200 : 500, "{\"success\":" + ok + "}");
    }

    private void handlePharmacyRestock(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        int qty = parseIntSafe(body.get("quantity"), 50);
        if (qty <= 0) {
            sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Restock quantity must be positive.\"}");
            return;
        }
        Medicine med = dataService.addMedicineStock(id, qty);
        sendJsonResponse(exchange, med != null ? 200 : 404, "{\"success\":" + (med != null) + "}");
    }

    private void handleBloodBank(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET")) return;
        String invJson = "[" + dataService.getBloodInventory().stream().map(BloodInventory::toJson).collect(Collectors.joining(",")) + "]";
        String reqJson = "[" + dataService.getAllBloodRequests().stream().map(BloodRequest::toJson).collect(Collectors.joining(",")) + "]";
        String donJson = "[" + dataService.getAllBloodDonations().stream().map(BloodDonation::toJson).collect(Collectors.joining(",")) + "]";
        sendJsonResponse(exchange, 200, "{\"inventory\":" + invJson + ",\"requests\":" + reqJson + ",\"donations\":" + donJson + "}");
    }

    private void handleBloodBankRequest(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String pat = body.getOrDefault("patientName", "Patient");
        String bg = body.getOrDefault("bloodGroup", "O+");
        int units = Math.max(1, parseIntSafe(body.get("unitsRequested"), 1));
        String urgency = body.getOrDefault("urgency", "ROUTINE");
        String dept = body.getOrDefault("department", "Emergency");
        String doc = body.getOrDefault("doctorName", "Attending Physician");

        BloodRequest req = dataService.createBloodRequest(pat, bg, units, urgency, dept, doc);
        sendJsonResponse(exchange, 201, req.toJson());
    }

    private void handleBloodBankFulfill(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String id = body.get("id");
        BloodRequest req = dataService.getBloodRequestById(id);
        if (req == null) {
            sendJsonResponse(exchange, 404, "{\"success\":false,\"error\":\"Blood requisition not found.\"}");
            return;
        }
        if ("COMPLETED".equalsIgnoreCase(req.getStatus())) {
            sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Requisition already dispatched.\"}");
            return;
        }
        BloodInventory bi = dataService.getBloodInventoryByGroup(req.getBloodGroup());
        int avail = bi != null ? bi.getUnitsAvailable() : 0;
        if (avail < req.getUnitsRequested()) {
            sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Insufficient stock for " + JsonUtil.escape(req.getBloodGroup()) + ": " + avail + " unit(s) available, " + req.getUnitsRequested() + " needed.\"}");
            return;
        }
        boolean ok = dataService.fulfillBloodRequest(id);
        sendJsonResponse(exchange, ok ? 200 : 500, "{\"success\":" + ok + "}");
    }

    private void handleBloodBankDonate(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;
        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String donorName = body.getOrDefault("donorName", "");
        String phone = body.getOrDefault("phone", "N/A");
        String bg = body.getOrDefault("bloodGroup", "O+");
        int units = parseIntSafe(body.get("units"), 1);
        String screening = body.getOrDefault("screeningStatus", "CLEARED");

        if (donorName.isBlank()) {
            donorName = "Voluntary Donor";
        }

        BloodDonation don = dataService.recordBloodDonation(donorName, phone, bg, units, screening);
        if (don != null) {
            sendJsonResponse(exchange, 200, "{\"success\":true,\"donation\":" + don.toJson() + "}");
        } else {
            sendJsonResponse(exchange, 400, "{\"success\":false,\"error\":\"Invalid blood group or unit quantity.\"}");
        }
    }

    private void handleHospitalSettings(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "GET", "POST")) return;
        if ("GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJsonResponse(exchange, 200, dataService.getHospitalInfoJson());
        } else {
            Map<String, String> body = parseFormData(readRequestBody(exchange));
            dataService.updateHospitalInfo(
                body.get("action"),
                body.get("name"),
                body.get("branch"),
                body.get("branchCode"),
                body.get("city"),
                body.get("address"),
                body.get("contact"),
                body.get("hotline"),
                body.get("gstin"),
                body.get("currency"),
                body.get("tier")
            );
            sendJsonResponse(exchange, 200, dataService.getHospitalInfoJson());
        }
    }

    private void handleAuthLogin(HttpExchange exchange) throws IOException {
        if (!enforceMethod(exchange, "POST")) return;

        Map<String, String> body = parseFormData(readRequestBody(exchange));
        String staffId = body.getOrDefault("staffId", "").trim().toLowerCase(Locale.ROOT);
        String password = body.getOrDefault("password", "");
        String requestedRole = body.getOrDefault("role", "").trim().toUpperCase(Locale.ROOT);
        String branch = body.getOrDefault("branch", "HOSP-001").trim();

        if (staffId.isEmpty() || password.isEmpty()) {
            sendJsonResponse(exchange, 400, "{\"authenticated\":false,\"error\":\"Staff ID and clinical passcode are required.\"}");
            return;
        }

        record StaffAccount(String role, String email, String badgeId, String staffName) {}
        List<StaffAccount> directory = List.of(
            new StaffAccount("ADMIN", "admin@medcore.org", "MC-ADM-001", "Vikramaditya Mehta"),
            new StaffAccount("CMO", "rajesh.sharma@medcore.org", "MC-CMO-001", "Dr. Rajesh Sharma"),
            new StaffAccount("NURSE", "nurse.triage@medcore.org", "MC-NUR-004", "Sr. Kavita Menon"),
            new StaffAccount("PHARMACIST", "pharmacy@medcore.org", "MC-RX-002", "Anirudh Kulkarni"),
            new StaffAccount("BILLING", "billing@medcore.org", "MC-FIN-003", "Meera Krishnan")
        );

        StaffAccount matched = null;
        for (StaffAccount acc : directory) {
            if (staffId.equals(acc.email) || staffId.equalsIgnoreCase(acc.badgeId)) {
                matched = acc;
                break;
            }
        }

        if (matched == null || !"MedCore@2026".equals(password)) {
            sendJsonResponse(exchange, 401, "{\"authenticated\":false,\"error\":\"Invalid clinical credentials. Check your Staff ID or passcode.\"}");
            return;
        }

        String effectiveRole = requestedRole.isEmpty() ? matched.role : requestedRole;
        String json = String.format(
            "{\"authenticated\":true,\"role\":\"%s\",\"staffName\":\"%s\",\"badgeId\":\"%s\",\"email\":\"%s\",\"branch\":\"%s\"}",
            JsonUtil.escape(effectiveRole),
            JsonUtil.escape(matched.staffName),
            JsonUtil.escape(matched.badgeId),
            JsonUtil.escape(matched.email),
            JsonUtil.escape(branch)
        );
        sendJsonResponse(exchange, 200, json);
    }

    private void sendJsonResponse(HttpExchange exchange, int statusCode, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        sendResponse(exchange, statusCode, bytes);
    }

    private void sendResponse(HttpExchange exchange, int statusCode, byte[] bytes) throws IOException {
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private String readRequestBody(HttpExchange exchange) throws IOException {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(exchange.getRequestBody(), StandardCharsets.UTF_8))) {
            return reader.lines().collect(Collectors.joining("\n"));
        }
    }

    private int parseIntSafe(String val, int defaultVal) {
        if (val == null || val.isBlank()) return defaultVal;
        try {
            return Integer.parseInt(val.trim());
        } catch (NumberFormatException e) {
            return defaultVal;
        }
    }

    private double parseDoubleSafe(String val, double defaultVal) {
        if (val == null || val.isBlank()) return defaultVal;
        try {
            return Double.parseDouble(val.trim());
        } catch (NumberFormatException e) {
            return defaultVal;
        }
    }

    /**
     * Parses flat JSON objects (supporting escaped quotes, backslashes, newlines, tabs, numbers, booleans, null)
     * or application/x-www-form-urlencoded request bodies.
     */
    private Map<String, String> parseFormData(String body) {
        Map<String, String> map = new HashMap<>();
        if (body == null || body.trim().isEmpty()) return map;

        String raw = body.trim();
        if (raw.startsWith("{") && raw.endsWith("}")) {
            parseFlatJsonObject(raw, map);
            return map;
        }

        String[] pairs = raw.split("&");
        for (String pair : pairs) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2) {
                try {
                    String k = URLDecoder.decode(kv[0], StandardCharsets.UTF_8.name());
                    String v = URLDecoder.decode(kv[1], StandardCharsets.UTF_8.name());
                    map.put(k, v);
                } catch (Exception ignored) {}
            }
        }
        return map;
    }

    private void parseFlatJsonObject(String json, Map<String, String> out) {
        int i = 1;
        int len = json.length() - 1;
        while (i < len) {
            while (i < len && (Character.isWhitespace(json.charAt(i)) || json.charAt(i) == ',')) i++;
            if (i >= len || json.charAt(i) != '"') break;

            int[] nextIdx = new int[1];
            String key = readJsonString(json, i, nextIdx);
            i = nextIdx[0];

            while (i < len && Character.isWhitespace(json.charAt(i))) i++;
            if (i >= len || json.charAt(i) != ':') break;
            i++;
            while (i < len && Character.isWhitespace(json.charAt(i))) i++;
            if (i >= len) break;

            if (json.charAt(i) == '"') {
                String val = readJsonString(json, i, nextIdx);
                i = nextIdx[0];
                out.put(key, val);
            } else {
                int start = i;
                while (i < len && json.charAt(i) != ',') i++;
                String token = json.substring(start, i).trim();
                out.put(key, "null".equals(token) ? null : token);
            }
        }
    }

    private String readJsonString(String s, int quoteStart, int[] outNextIndex) {
        StringBuilder sb = new StringBuilder();
        int i = quoteStart + 1;
        int n = s.length();
        while (i < n) {
            char c = s.charAt(i++);
            if (c == '"') {
                outNextIndex[0] = i;
                return sb.toString();
            }
            if (c == '\\' && i < n) {
                char esc = s.charAt(i++);
                switch (esc) {
                    case '"' -> sb.append('"');
                    case '\\' -> sb.append('\\');
                    case '/' -> sb.append('/');
                    case 'n' -> sb.append('\n');
                    case 'r' -> sb.append('\r');
                    case 't' -> sb.append('\t');
                    case 'b' -> sb.append('\b');
                    case 'f' -> sb.append('\f');
                    case 'u' -> {
                        if (i + 4 <= n) {
                            try {
                                sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                                i += 4;
                            } catch (NumberFormatException ignored) {
                                sb.append('u');
                            }
                        }
                    }
                    default -> sb.append(esc);
                }
            } else {
                sb.append(c);
            }
        }
        outNextIndex[0] = n;
        return sb.toString();
    }
}
