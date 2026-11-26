package com.hospital.model;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public class LabReport {
    private String id;
    private String patientName;
    private String doctorName;
    private String testType;
    private String testParameter;
    private double measuredValue;
    private String unit;
    private String referenceRange;
    private boolean isCritical;
    private String status; // NORMAL, ELEVATED, LOW, PANIC_VALUE
    private String clinicalNotes;
    private String date;

    public LabReport(String id, String patientName, String doctorName, String testType,
                     String testParameter, double measuredValue, String unit, String referenceRange,
                     boolean isCritical, String status, String clinicalNotes) {
        this.id = id;
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.testType = testType;
        this.testParameter = testParameter;
        this.measuredValue = measuredValue;
        this.unit = unit;
        this.referenceRange = referenceRange;
        this.isCritical = isCritical;
        this.status = status;
        this.clinicalNotes = clinicalNotes;
        this.date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
    }

    public LabReport(String id, String patientName, String doctorName, String testType,
                     String testParameter, double measuredValue, String unit, String referenceRange,
                     boolean isCritical, String status, String clinicalNotes, String date) {
        this.id = id;
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.testType = testType;
        this.testParameter = testParameter;
        this.measuredValue = measuredValue;
        this.unit = unit;
        this.referenceRange = referenceRange;
        this.isCritical = isCritical;
        this.status = status;
        this.clinicalNotes = clinicalNotes;
        this.date = date;
    }

    public String getId() { return id; }
    public String getPatientName() { return patientName; }
    public String getDoctorName() { return doctorName; }
    public String getTestType() { return testType; }
    public String getTestParameter() { return testParameter; }
    public double getMeasuredValue() { return measuredValue; }
    public String getUnit() { return unit; }
    public String getReferenceRange() { return referenceRange; }
    public boolean isCritical() { return isCritical; }
    public String getStatus() { return status; }
    public String getClinicalNotes() { return clinicalNotes; }
    public String getDate() { return date; }

    public String toJson() {
        return String.format(
            java.util.Locale.US,
            "{\"id\":\"%s\",\"patientName\":\"%s\",\"doctorName\":\"%s\",\"testType\":\"%s\",\"testParameter\":\"%s\",\"measuredValue\":%.2f,\"unit\":\"%s\",\"referenceRange\":\"%s\",\"isCritical\":%b,\"status\":\"%s\",\"clinicalNotes\":\"%s\",\"date\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(patientName), JsonUtil.escape(doctorName),
            JsonUtil.escape(testType), JsonUtil.escape(testParameter), measuredValue,
            JsonUtil.escape(unit), JsonUtil.escape(referenceRange), isCritical,
            JsonUtil.escape(status), JsonUtil.escape(clinicalNotes), JsonUtil.escape(date)
        );
    }
}
