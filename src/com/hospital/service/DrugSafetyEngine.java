package com.hospital.service;

import com.hospital.model.JsonUtil;
import java.util.*;

public class DrugSafetyEngine {

    private static final Map<String, List<String>> DRUG_CONFLICTS = new HashMap<>();
    private static final Map<String, List<String>> ALLERGY_CONFLICTS = new HashMap<>();

    static {
        // Severe Drug-Drug Interactions
        DRUG_CONFLICTS.put("warfarin", Arrays.asList("ibuprofen", "aspirin", "naproxen", "enoxaparin", "amoxicillin", "ceftriaxone"));
        DRUG_CONFLICTS.put("enoxaparin", Arrays.asList("warfarin", "aspirin", "ibuprofen", "naproxen"));
        DRUG_CONFLICTS.put("sildenafil", Arrays.asList("nitroglycerin", "isosorbide"));
        DRUG_CONFLICTS.put("metformin", Arrays.asList("iodinated contrast", "cimetidine"));
        DRUG_CONFLICTS.put("simvastatin", Arrays.asList("clarithromycin", "erythromycin", "amiodarone"));
        DRUG_CONFLICTS.put("atorvastatin", Arrays.asList("clarithromycin", "erythromycin", "amiodarone"));
        DRUG_CONFLICTS.put("tramadol", Arrays.asList("fluoxetine", "sertraline", "paroxetine"));

        // Allergy rules
        ALLERGY_CONFLICTS.put("penicillin", Arrays.asList("amoxicillin", "ampicillin", "augmentin"));
        ALLERGY_CONFLICTS.put("sulfa", Arrays.asList("sulfamethoxazole", "bactrim", "sulfasalazine", "furosemide"));
        ALLERGY_CONFLICTS.put("aspirin", Arrays.asList("ibuprofen", "naproxen", "ketorolac", "aspirin"));
    }

    public static class SafetyResult {
        public boolean isSafe;
        public List<String> warnings = new ArrayList<>();
        public String riskLevel; // SAFE, MODERATE, HIGH_RISK, CONTRAINDICATED

        public String toJson() {
            StringBuilder sb = new StringBuilder();
            sb.append("{");
            sb.append("\"isSafe\":").append(isSafe).append(",");
            sb.append("\"riskLevel\":\"").append(JsonUtil.escape(riskLevel)).append("\",");
            sb.append("\"warnings\":[");
            for (int i = 0; i < warnings.size(); i++) {
                sb.append("\"").append(JsonUtil.escape(warnings.get(i))).append("\"");
                if (i < warnings.size() - 1) sb.append(",");
            }
            sb.append("]}");
            return sb.toString();
        }
    }

    public static SafetyResult checkPrescription(String primaryDrug, String secondaryDrug, String knownAllergy) {
        SafetyResult result = new SafetyResult();
        primaryDrug = primaryDrug != null ? primaryDrug.trim().toLowerCase() : "";
        secondaryDrug = secondaryDrug != null ? secondaryDrug.trim().toLowerCase() : "";
        knownAllergy = knownAllergy != null ? knownAllergy.trim().toLowerCase() : "";

        // Check Allergy
        if (!knownAllergy.isEmpty() && !"none".equals(knownAllergy)) {
            for (Map.Entry<String, List<String>> entry : ALLERGY_CONFLICTS.entrySet()) {
                String allergenClass = entry.getKey();
                if (knownAllergy.contains(allergenClass)) {
                    if (!primaryDrug.isEmpty() && (entry.getValue().contains(primaryDrug) || primaryDrug.contains(allergenClass))) {
                        result.warnings.add("ALLERGY ALERT: Patient is allergic to " + allergenClass.toUpperCase() + ", which conflicts with prescribed drug " + primaryDrug.toUpperCase() + "!");
                    }
                    if (!secondaryDrug.isEmpty() && (entry.getValue().contains(secondaryDrug) || secondaryDrug.contains(allergenClass))) {
                        result.warnings.add("ALLERGY ALERT: Patient is allergic to " + allergenClass.toUpperCase() + ", which conflicts with secondary drug " + secondaryDrug.toUpperCase() + "!");
                    }
                }
            }
        }

        // Check Duplicate Therapy & Drug-Drug interaction
        if (!primaryDrug.isEmpty() && !secondaryDrug.isEmpty()) {
            if (primaryDrug.equals(secondaryDrug)) {
                result.warnings.add("DUPLICATE THERAPY ALERT: Concurrent administration of identical medication (" + primaryDrug.toUpperCase() + ") poses cumulative overdose/toxicity risk.");
            } else if (DRUG_CONFLICTS.containsKey(primaryDrug) && DRUG_CONFLICTS.get(primaryDrug).contains(secondaryDrug)) {
                result.warnings.add("SEVERE DRUG INTERACTION: " + primaryDrug.toUpperCase() + " + " + secondaryDrug.toUpperCase() + " can cause dangerous adverse reactions.");
            } else if (DRUG_CONFLICTS.containsKey(secondaryDrug) && DRUG_CONFLICTS.get(secondaryDrug).contains(primaryDrug)) {
                result.warnings.add("SEVERE DRUG INTERACTION: " + secondaryDrug.toUpperCase() + " + " + primaryDrug.toUpperCase() + " can cause dangerous adverse reactions.");
            }
        }

        if (result.warnings.isEmpty()) {
            result.isSafe = true;
            result.riskLevel = "SAFE";
            result.warnings.add("No critical contraindications detected. Prescription verified safe.");
        } else {
            result.isSafe = false;
            boolean critical = result.warnings.stream().anyMatch(w -> w.contains("ALLERGY") || w.contains("SEVERE"));
            result.riskLevel = critical ? "CONTRAINDICATED" : "MODERATE";
        }

        return result;
    }
}
