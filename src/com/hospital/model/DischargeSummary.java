package com.hospital.model;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public class DischargeSummary {
    private String id;
    private String patientName;
    private int age;
    private String gender;
    private String treatingDoctor;
    private String department;
    private String admissionDate;
    private String dischargeDate;
    private String admissionDiagnosis;
    private String dischargeDiagnosis;
    private String clinicalCourse;
    private String dischargeVitals;
    private String dischargeCondition;
    private String medications;
    private String dietInstructions;
    private String followUpDate;
    private String followUpDoctor;
    private String warningFlags;

    public DischargeSummary(String id, String patientName, int age, String gender,
                            String treatingDoctor, String department, String admissionDate,
                            String dischargeDate, String admissionDiagnosis, String dischargeDiagnosis,
                            String clinicalCourse, String dischargeVitals, String dischargeCondition,
                            String medications, String dietInstructions, String followUpDate,
                            String followUpDoctor, String warningFlags) {
        this.id = id;
        this.patientName = patientName;
        this.age = age;
        this.gender = gender;
        this.treatingDoctor = treatingDoctor;
        this.department = department;
        this.admissionDate = admissionDate;
        this.dischargeDate = (dischargeDate != null && !dischargeDate.isBlank()) 
            ? dischargeDate 
            : LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        this.admissionDiagnosis = admissionDiagnosis;
        this.dischargeDiagnosis = dischargeDiagnosis;
        this.clinicalCourse = clinicalCourse;
        this.dischargeVitals = dischargeVitals;
        this.dischargeCondition = dischargeCondition;
        this.medications = medications;
        this.dietInstructions = dietInstructions;
        this.followUpDate = followUpDate;
        this.followUpDoctor = followUpDoctor;
        this.warningFlags = warningFlags;
    }

    public String getId() { return id; }
    public String getPatientName() { return patientName; }
    public int getAge() { return age; }
    public String getGender() { return gender; }
    public String getTreatingDoctor() { return treatingDoctor; }
    public String getDepartment() { return department; }
    public String getAdmissionDate() { return admissionDate; }
    public String getDischargeDate() { return dischargeDate; }
    public String getAdmissionDiagnosis() { return admissionDiagnosis; }
    public String getDischargeDiagnosis() { return dischargeDiagnosis; }
    public String getClinicalCourse() { return clinicalCourse; }
    public String getDischargeVitals() { return dischargeVitals; }
    public String getDischargeCondition() { return dischargeCondition; }
    public String getMedications() { return medications; }
    public String getDietInstructions() { return dietInstructions; }
    public String getFollowUpDate() { return followUpDate; }
    public String getFollowUpDoctor() { return followUpDoctor; }
    public String getWarningFlags() { return warningFlags; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"patientName\":\"%s\",\"age\":%d,\"gender\":\"%s\",\"treatingDoctor\":\"%s\",\"department\":\"%s\",\"admissionDate\":\"%s\",\"dischargeDate\":\"%s\",\"admissionDiagnosis\":\"%s\",\"dischargeDiagnosis\":\"%s\",\"clinicalCourse\":\"%s\",\"dischargeVitals\":\"%s\",\"dischargeCondition\":\"%s\",\"medications\":\"%s\",\"dietInstructions\":\"%s\",\"followUpDate\":\"%s\",\"followUpDoctor\":\"%s\",\"warningFlags\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(patientName), age, JsonUtil.escape(gender), JsonUtil.escape(treatingDoctor), JsonUtil.escape(department),
            JsonUtil.escape(admissionDate), JsonUtil.escape(dischargeDate), JsonUtil.escape(admissionDiagnosis), JsonUtil.escape(dischargeDiagnosis),
            JsonUtil.escape(clinicalCourse), JsonUtil.escape(dischargeVitals), JsonUtil.escape(dischargeCondition),
            JsonUtil.escape(medications), JsonUtil.escape(dietInstructions), JsonUtil.escape(followUpDate),
            JsonUtil.escape(followUpDoctor), JsonUtil.escape(warningFlags)
        );
    }
}
