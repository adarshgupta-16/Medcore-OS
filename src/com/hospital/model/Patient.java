package com.hospital.model;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public class Patient {
    private String id;
    private String name;
    private int age;
    private String gender;
    private String bloodGroup;
    private String phone;
    private String condition;
    private String status; // ADMITTED, ACTIVE, UNDER_TREATMENT, DISCHARGED, PENDING
    private String bedId;
    private String department;
    private String assignedDoctor;
    private String admissionDate;
    private String medicalHistory;

    public Patient(String id, String name, int age, String gender, String bloodGroup,
                   String phone, String condition, String status, String bedId,
                   String department, String assignedDoctor, String admissionDate, String medicalHistory) {
        this.id = id;
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.bloodGroup = bloodGroup;
        this.phone = phone;
        this.condition = condition;
        this.status = status;
        this.bedId = bedId;
        this.department = department != null && !department.isBlank() ? department : "General Medicine";
        this.assignedDoctor = assignedDoctor != null && !assignedDoctor.isBlank() ? assignedDoctor : "On-Duty Consultant";
        this.admissionDate = admissionDate != null && !admissionDate.isBlank() 
            ? admissionDate 
            : LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        this.medicalHistory = medicalHistory != null && !medicalHistory.isBlank() ? medicalHistory : "No significant prior history recorded.";
    }

    // Overload for backwards compatibility
    public Patient(String id, String name, int age, String gender, String bloodGroup,
                   String phone, String condition, String status, String bedId) {
        this(id, name, age, gender, bloodGroup, phone, condition, status, bedId, "General Medicine", "On-Duty Consultant", null, "No significant prior history recorded.");
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public int getAge() { return age; }
    public String getGender() { return gender; }
    public String getBloodGroup() { return bloodGroup; }
    public String getPhone() { return phone; }
    public String getCondition() { return condition; }
    public String getStatus() { return status; }
    public String getBedId() { return bedId; }
    public String getDepartment() { return department; }
    public String getAssignedDoctor() { return assignedDoctor; }
    public String getAdmissionDate() { return admissionDate; }
    public String getMedicalHistory() { return medicalHistory; }

    public void setName(String name) { this.name = name; }
    public void setAge(int age) { this.age = age; }
    public void setGender(String gender) { this.gender = gender; }
    public void setBloodGroup(String bloodGroup) { this.bloodGroup = bloodGroup; }
    public void setPhone(String phone) { this.phone = phone; }
    public void setCondition(String condition) { this.condition = condition; }
    public void setStatus(String status) { this.status = status; }
    public void setBedId(String bedId) { this.bedId = bedId; }
    public void setDepartment(String department) { this.department = department; }
    public void setAssignedDoctor(String assignedDoctor) { this.assignedDoctor = assignedDoctor; }
    public void setAdmissionDate(String admissionDate) { this.admissionDate = admissionDate; }
    public void setMedicalHistory(String medicalHistory) { this.medicalHistory = medicalHistory; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"name\":\"%s\",\"age\":%d,\"gender\":\"%s\",\"bloodGroup\":\"%s\",\"phone\":\"%s\",\"condition\":\"%s\",\"status\":\"%s\",\"bedId\":\"%s\",\"department\":\"%s\",\"assignedDoctor\":\"%s\",\"admissionDate\":\"%s\",\"medicalHistory\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(name), age, JsonUtil.escape(gender), JsonUtil.escape(bloodGroup),
            JsonUtil.escape(phone), JsonUtil.escape(condition), JsonUtil.escape(status),
            JsonUtil.escape(bedId == null ? "" : bedId), JsonUtil.escape(department),
            JsonUtil.escape(assignedDoctor), JsonUtil.escape(admissionDate), JsonUtil.escape(medicalHistory)
        );
    }
}
