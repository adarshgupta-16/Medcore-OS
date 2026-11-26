package com.hospital.model;

public class BloodRequest {
    private String id;
    private String patientName;
    private String bloodGroup;
    private int unitsRequested;
    private String urgency; // CRITICAL, URGENT, ROUTINE
    private String department;
    private String doctorName;
    private String status; // APPROVED, COMPLETED, PENDING
    private String requestDate;

    public BloodRequest(String id, String patientName, String bloodGroup, int unitsRequested,
                        String urgency, String department, String doctorName, String status, String requestDate) {
        this.id = id;
        this.patientName = patientName;
        this.bloodGroup = bloodGroup;
        this.unitsRequested = unitsRequested;
        this.urgency = urgency;
        this.department = department;
        this.doctorName = doctorName;
        this.status = status;
        this.requestDate = requestDate;
    }

    public String getId() { return id; }
    public String getPatientName() { return patientName; }
    public String getBloodGroup() { return bloodGroup; }
    public int getUnitsRequested() { return unitsRequested; }
    public String getUrgency() { return urgency; }
    public String getDepartment() { return department; }
    public String getDoctorName() { return doctorName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRequestDate() { return requestDate; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"patientName\":\"%s\",\"bloodGroup\":\"%s\",\"unitsRequested\":%d," +
            "\"urgency\":\"%s\",\"department\":\"%s\",\"doctorName\":\"%s\",\"status\":\"%s\",\"requestDate\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(patientName), JsonUtil.escape(bloodGroup), unitsRequested,
            JsonUtil.escape(urgency), JsonUtil.escape(department), JsonUtil.escape(doctorName),
            JsonUtil.escape(status), JsonUtil.escape(requestDate)
        );
    }
}
