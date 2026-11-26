package com.hospital.model;

public class PharmacyDispenseLog {
    private String id;
    private String medicineId;
    private String medicineName;
    private String patientName;
    private int quantity;
    private String timestamp;

    public PharmacyDispenseLog(String id, String medicineId, String medicineName,
                               String patientName, int quantity, String timestamp) {
        this.id = id;
        this.medicineId = medicineId;
        this.medicineName = medicineName;
        this.patientName = patientName;
        this.quantity = quantity;
        this.timestamp = timestamp;
    }

    public String getId() { return id; }
    public String getMedicineId() { return medicineId; }
    public String getMedicineName() { return medicineName; }
    public String getPatientName() { return patientName; }
    public int getQuantity() { return quantity; }
    public String getTimestamp() { return timestamp; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"medicineId\":\"%s\",\"medicineName\":\"%s\",\"patientName\":\"%s\",\"quantity\":%d,\"timestamp\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(medicineId), JsonUtil.escape(medicineName),
            JsonUtil.escape(patientName), quantity, JsonUtil.escape(timestamp)
        );
    }
}
