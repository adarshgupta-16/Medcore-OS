package com.hospital.model;

import com.hospital.service.TriageEngine;

public class TriageRecord {
    private String id;
    private String patientName;
    private int age;
    private int heartRate;
    private int spo2; // Oxygen %
    private String bloodPressure;
    private double temperature;
    private int painScale; // 1-10
    private String symptoms;
    private int esiLevel; // 1 (Most Critical) to 5 (Least Critical)
    private String urgencyLabel; // CRITICAL, EMERGENT, URGENT, SEMI-URGENT, NON-URGENT
    private String criteriaSummary;
    private String treatmentQueue;
    private String assignedDoctor;
    private String timestamp;

    public TriageRecord(String id, String patientName, int age, int heartRate, int spo2, String bloodPressure,
                        double temperature, int painScale, String symptoms, int esiLevel, String urgencyLabel, String timestamp) {
        this(id, patientName, age, heartRate, spo2, bloodPressure, temperature, painScale, symptoms,
             esiLevel, urgencyLabel, null, null, null, timestamp);
    }

    public TriageRecord(String id, String patientName, int age, int heartRate, int spo2, String bloodPressure,
                        double temperature, int painScale, String symptoms, int esiLevel, String urgencyLabel,
                        String criteriaSummary, String treatmentQueue, String assignedDoctor, String timestamp) {
        this.id = id;
        this.patientName = patientName;
        this.age = age;
        this.heartRate = heartRate;
        this.spo2 = spo2;
        this.bloodPressure = bloodPressure;
        this.temperature = temperature;
        this.painScale = painScale;
        this.symptoms = symptoms;
        this.esiLevel = esiLevel;
        this.urgencyLabel = urgencyLabel;
        this.criteriaSummary = (criteriaSummary != null && !criteriaSummary.isBlank())
            ? criteriaSummary
            : TriageEngine.buildCriteriaReason(esiLevel, heartRate, spo2, temperature, painScale, symptoms);
        this.treatmentQueue = (treatmentQueue != null && !treatmentQueue.isBlank())
            ? treatmentQueue
            : TriageEngine.defaultQueueForEsi(esiLevel);
        this.assignedDoctor = assignedDoctor != null ? assignedDoctor : "";
        this.timestamp = timestamp;
    }

    public String getId() { return id; }
    public String getPatientName() { return patientName; }
    public int getAge() { return age; }
    public int getHeartRate() { return heartRate; }
    public int getSpo2() { return spo2; }
    public String getBloodPressure() { return bloodPressure; }
    public double getTemperature() { return temperature; }
    public int getPainScale() { return painScale; }
    public String getSymptoms() { return symptoms; }
    public int getEsiLevel() { return esiLevel; }
    public String getUrgencyLabel() { return urgencyLabel; }
    public String getCriteriaSummary() { return criteriaSummary; }
    public String getTreatmentQueue() { return treatmentQueue; }
    public String getAssignedDoctor() { return assignedDoctor; }
    public String getTimestamp() { return timestamp; }

    public void setEsiLevel(int esiLevel) { this.esiLevel = esiLevel; }
    public void setUrgencyLabel(String urgencyLabel) { this.urgencyLabel = urgencyLabel; }
    public void setCriteriaSummary(String criteriaSummary) { this.criteriaSummary = criteriaSummary; }
    public void setTreatmentQueue(String treatmentQueue) { this.treatmentQueue = treatmentQueue; }
    public void setAssignedDoctor(String assignedDoctor) { this.assignedDoctor = assignedDoctor != null ? assignedDoctor : ""; }

    public String toJson() {
        return String.format(
            java.util.Locale.US,
            "{\"id\":\"%s\",\"patientName\":\"%s\",\"age\":%d,\"heartRate\":%d,\"spo2\":%d,\"bloodPressure\":\"%s\",\"temperature\":%.1f,\"painScale\":%d,\"symptoms\":\"%s\",\"esiLevel\":%d,\"urgencyLabel\":\"%s\",\"criteriaSummary\":\"%s\",\"treatmentQueue\":\"%s\",\"assignedDoctor\":\"%s\",\"timestamp\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(patientName), age, heartRate, spo2, JsonUtil.escape(bloodPressure), temperature, painScale,
            JsonUtil.escape(symptoms), esiLevel, JsonUtil.escape(urgencyLabel), JsonUtil.escape(criteriaSummary),
            JsonUtil.escape(treatmentQueue), JsonUtil.escape(assignedDoctor), JsonUtil.escape(timestamp)
        );
    }
}
