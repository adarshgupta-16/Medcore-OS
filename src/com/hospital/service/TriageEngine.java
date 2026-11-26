package com.hospital.service;

import com.hospital.model.TriageRecord;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class TriageEngine {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public static TriageRecord evaluate(String id, String patientName, int age, int heartRate, int spo2,
                                        String bloodPressure, double temperature, int painScale, String symptoms) {
        return evaluate(id, patientName, age, heartRate, spo2, bloodPressure, temperature, painScale, symptoms, 0, null, null);
    }

    public static TriageRecord evaluate(String id, String patientName, int age, int heartRate, int spo2,
                                        String bloodPressure, double temperature, int painScale, String symptoms,
                                        int overrideEsi, String manualQueue, String assignedDoctor) {
        String symLower = symptoms != null ? symptoms.toLowerCase() : "";
        int esiLevel;

        if (overrideEsi >= 1 && overrideEsi <= 5) {
            esiLevel = overrideEsi;
        } else if (spo2 < 85 || heartRate > 150 || heartRate < 40 || symLower.contains("unconscious") || symLower.contains("cardiac arrest")) {
            esiLevel = 1;
        } else if (spo2 < 92 || heartRate > 120 || heartRate < 50 || temperature >= 39.5 || painScale >= 8 ||
                   symLower.contains("chest pain") || symLower.contains("stroke") || symLower.contains("breathing") || symLower.contains("hemiparesis")) {
            esiLevel = 2;
        } else if (spo2 < 95 || heartRate > 100 || painScale >= 5 || temperature >= 38.3) {
            esiLevel = 3;
        } else if (painScale >= 2 || temperature >= 37.8) {
            esiLevel = 4;
        } else {
            esiLevel = 5;
        }

        String label = labelForEsi(esiLevel);
        String criteriaSummary = buildCriteriaReason(esiLevel, heartRate, spo2, temperature, painScale, symptoms);
        if (overrideEsi >= 1 && overrideEsi <= 5) {
            criteriaSummary = "Manual Priority (ESI " + overrideEsi + ") • " + criteriaSummary;
        }
        String queue = (manualQueue != null && !manualQueue.isBlank()) ? manualQueue.trim() : defaultQueueForEsi(esiLevel);
        String timestamp = LocalDateTime.now().format(FORMATTER);

        return new TriageRecord(id, patientName, age, heartRate, spo2, bloodPressure, temperature, painScale,
                symptoms, esiLevel, label, criteriaSummary, queue, assignedDoctor, timestamp);
    }

    public static String labelForEsi(int esiLevel) {
        switch (esiLevel) {
            case 1: return "CRITICAL (Immediate)";
            case 2: return "EMERGENT (High Risk)";
            case 3: return "URGENT";
            case 4: return "SEMI-URGENT";
            default: return "NON-URGENT";
        }
    }

    public static String defaultQueueForEsi(int esiLevel) {
        switch (esiLevel) {
            case 1: return "Resuscitation Bay (Immediate)";
            case 2: return "Acute ER Zone (<10 min)";
            case 3: return "Urgent Care Bay (<30 min)";
            case 4: return "Fast-Track OPD (<60 min)";
            default: return "Routine Clinic Queue";
        }
    }

    public static String buildCriteriaReason(int esiLevel, int hr, int spo2, double temp, int pain, String symptoms) {
        List<String> reasons = new ArrayList<>();
        String symLower = symptoms != null ? symptoms.toLowerCase() : "";

        if (spo2 < 85) reasons.add("SpO2 " + spo2 + "% (<85% Critical)");
        else if (spo2 < 92) reasons.add("SpO2 " + spo2 + "% (<92% Low)");
        else if (spo2 < 95) reasons.add("SpO2 " + spo2 + "% (<95% Mild)");

        if (hr > 150 || hr < 40) reasons.add("HR " + hr + " BPM (Critical)");
        else if (hr > 120 || hr < 50) reasons.add("HR " + hr + " BPM (>120/<50)");
        else if (hr > 100) reasons.add("HR " + hr + " BPM (>100 Tachycardia)");

        if (temp >= 39.5) reasons.add(String.format(Locale.US, "Temp %.1f°C (High Fever)", temp));
        else if (temp >= 38.3) reasons.add(String.format(Locale.US, "Temp %.1f°C (Fever)", temp));
        else if (temp >= 37.8) reasons.add(String.format(Locale.US, "Temp %.1f°C (Mild)", temp));

        if (pain >= 8) reasons.add("Pain " + pain + "/10 (Severe)");
        else if (pain >= 5) reasons.add("Pain " + pain + "/10 (Moderate)");
        else if (pain >= 2) reasons.add("Pain " + pain + "/10 (Mild)");

        if (symLower.contains("unconscious") || symLower.contains("cardiac arrest")) reasons.add("Symptom: Airway/Arrest Risk");
        else if (symLower.contains("chest pain") || symLower.contains("chest pressure")) reasons.add("Symptom: Acute Chest Pain");
        else if (symLower.contains("stroke") || symLower.contains("hemiparesis")) reasons.add("Symptom: Stroke Neuro Alert");
        else if (symLower.contains("breathing") || symLower.contains("dyspnea")) reasons.add("Symptom: Respiratory Distress");

        if (reasons.isEmpty()) {
            reasons.add(esiLevel <= 3 ? "Clinical presentation priority" : "Stable vitals (Low acuity)");
        }
        return String.join(" • ", reasons);
    }
}
