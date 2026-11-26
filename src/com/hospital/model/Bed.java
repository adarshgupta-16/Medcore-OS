package com.hospital.model;

public class Bed {
    private String id;
    private String ward; // ICU, EMERGENCY, GENERAL, HDU
    private String status; // AVAILABLE, OCCUPIED, SANITIZING, MAINTENANCE
    private String patientId;
    private String patientName;

    public Bed(String id, String ward, String status, String patientId, String patientName) {
        this.id = id;
        this.ward = ward;
        this.status = status;
        this.patientId = patientId;
        this.patientName = patientName;
    }

    public String getId() { return id; }
    public String getWard() { return ward; }
    public String getStatus() { return status; }
    public String getPatientId() { return patientId; }
    public String getPatientName() { return patientName; }

    public void setStatus(String status) { this.status = status; }

    public void setPatient(String patientId, String patientName) {
        this.patientId = patientId;
        this.patientName = patientName;
        if (patientName != null && !patientName.isBlank()) {
            this.status = "OCCUPIED";
        }
    }

    public void clearPatient() {
        this.patientId = null;
        this.patientName = null;
    }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"ward\":\"%s\",\"status\":\"%s\",\"patientId\":\"%s\",\"patientName\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(ward), JsonUtil.escape(status),
            JsonUtil.escape(patientId == null ? "" : patientId),
            JsonUtil.escape(patientName == null ? "" : patientName)
        );
    }
}
