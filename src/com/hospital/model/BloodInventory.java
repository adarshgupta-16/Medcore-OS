package com.hospital.model;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public class BloodInventory {
    private String bloodGroup;
    private int unitsAvailable;
    private int criticalLevel;
    private String storageLocation;
    private String lastUpdated;

    public BloodInventory(String bloodGroup, int unitsAvailable, int criticalLevel, String storageLocation, String lastUpdated) {
        this.bloodGroup = bloodGroup;
        this.unitsAvailable = unitsAvailable;
        this.criticalLevel = criticalLevel;
        this.storageLocation = storageLocation;
        this.lastUpdated = lastUpdated;
    }

    public String getBloodGroup() { return bloodGroup; }
    public int getUnitsAvailable() { return unitsAvailable; }
    public int getCriticalLevel() { return criticalLevel; }
    public String getStorageLocation() { return storageLocation; }
    public String getLastUpdated() { return lastUpdated; }

    public String getStatus() {
        if (unitsAvailable <= 2) return "CRITICAL_SHORTAGE";
        if (unitsAvailable <= criticalLevel) return "LOW";
        return "ADEQUATE";
    }

    public synchronized boolean deductUnits(int count) {
        if (count > 0 && this.unitsAvailable >= count) {
            this.unitsAvailable -= count;
            this.lastUpdated = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
            return true;
        }
        return false;
    }

    public synchronized void addUnits(int count) {
        if (count > 0) {
            this.unitsAvailable += count;
            this.lastUpdated = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        }
    }

    public String toJson() {
        return String.format(
            "{\"bloodGroup\":\"%s\",\"unitsAvailable\":%d,\"criticalLevel\":%d,\"storageLocation\":\"%s\"," +
            "\"lastUpdated\":\"%s\",\"status\":\"%s\"}",
            JsonUtil.escape(bloodGroup), unitsAvailable, criticalLevel,
            JsonUtil.escape(storageLocation), JsonUtil.escape(lastUpdated), JsonUtil.escape(getStatus())
        );
    }
}
