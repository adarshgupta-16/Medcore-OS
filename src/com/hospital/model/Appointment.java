package com.hospital.model;

public class Appointment {
    private String id;
    private String patientName;
    private String doctorName;
    private String department;
    private String date;
    private String time;
    private String status; // SCHEDULED, COMPLETED, CANCELLED

    public Appointment(String id, String patientName, String doctorName, String department, String date, String time, String status) {
        this.id = id;
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.department = department;
        this.date = date;
        this.time = time;
        this.status = status != null ? status : "SCHEDULED";
    }

    public String getId() { return id; }
    public String getPatientName() { return patientName; }
    public String getDoctorName() { return doctorName; }
    public String getDepartment() { return department; }
    public String getDate() { return date; }
    public String getTime() { return time; }
    public String getStatus() { return status; }

    public void setStatus(String status) { this.status = status; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"patientName\":\"%s\",\"doctorName\":\"%s\",\"department\":\"%s\",\"date\":\"%s\",\"time\":\"%s\",\"status\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(patientName), JsonUtil.escape(doctorName),
            JsonUtil.escape(department), JsonUtil.escape(date), JsonUtil.escape(time), JsonUtil.escape(status)
        );
    }
}
