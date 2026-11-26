package com.hospital.model;

public class Medicine {
    private String id;
    private String name;
    private String category;
    private String dosage;
    private String form; // Tablet, Injection, Syrup, IV Fluid
    private int stockQuantity;
    private int reorderLevel;
    private double unitPrice;
    private String batchNumber;
    private String expiryDate;
    private String manufacturer;

    public Medicine(String id, String name, String category, String dosage, String form,
                    int stockQuantity, int reorderLevel, double unitPrice,
                    String batchNumber, String expiryDate, String manufacturer) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.dosage = dosage;
        this.form = form;
        this.stockQuantity = Math.max(0, stockQuantity);
        this.reorderLevel = Math.max(0, reorderLevel);
        this.unitPrice = Math.max(0.0, unitPrice);
        this.batchNumber = batchNumber;
        this.expiryDate = expiryDate;
        this.manufacturer = manufacturer;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public String getDosage() { return dosage; }
    public String getForm() { return form; }
    public int getStockQuantity() { return stockQuantity; }
    public int getReorderLevel() { return reorderLevel; }
    public double getUnitPrice() { return unitPrice; }
    public String getBatchNumber() { return batchNumber; }
    public String getExpiryDate() { return expiryDate; }
    public String getManufacturer() { return manufacturer; }

    public String getStatus() {
        if (stockQuantity <= 0) return "OUT_OF_STOCK";
        if (stockQuantity <= reorderLevel / 2) return "CRITICAL";
        if (stockQuantity <= reorderLevel) return "LOW_STOCK";
        return "IN_STOCK";
    }

    public synchronized boolean deductStock(int count) {
        if (count > 0 && this.stockQuantity >= count) {
            this.stockQuantity -= count;
            return true;
        }
        return false;
    }

    public synchronized void addStock(int count) {
        if (count > 0) {
            this.stockQuantity += count;
        }
    }

    public String toJson() {
        return String.format(
            java.util.Locale.US,
            "{\"id\":\"%s\",\"name\":\"%s\",\"category\":\"%s\",\"dosage\":\"%s\",\"form\":\"%s\"," +
            "\"stockQuantity\":%d,\"reorderLevel\":%d,\"unitPrice\":%.2f,\"batchNumber\":\"%s\"," +
            "\"expiryDate\":\"%s\",\"manufacturer\":\"%s\",\"status\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(name), JsonUtil.escape(category),
            JsonUtil.escape(dosage), JsonUtil.escape(form),
            stockQuantity, reorderLevel, unitPrice, JsonUtil.escape(batchNumber),
            JsonUtil.escape(expiryDate), JsonUtil.escape(manufacturer), JsonUtil.escape(getStatus())
        );
    }
}
