package com.hospital.model;

public class BloodDonation {
    private String id;
    private String donorName;
    private String phone;
    private String bloodGroup;
    private int units;
    private String screeningStatus; // CLEARED, PENDING_LAB
    private String donationDate;

    public BloodDonation(String id, String donorName, String phone, String bloodGroup,
                         int units, String screeningStatus, String donationDate) {
        this.id = id;
        this.donorName = donorName;
        this.phone = phone != null && !phone.isBlank() ? phone : "N/A";
        this.bloodGroup = bloodGroup;
        this.units = Math.max(1, units);
        this.screeningStatus = screeningStatus != null && !screeningStatus.isBlank() ? screeningStatus : "CLEARED";
        this.donationDate = donationDate;
    }

    public String getId() { return id; }
    public String getDonorName() { return donorName; }
    public String getPhone() { return phone; }
    public String getBloodGroup() { return bloodGroup; }
    public int getUnits() { return units; }
    public String getScreeningStatus() { return screeningStatus; }
    public String getDonationDate() { return donationDate; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"donorName\":\"%s\",\"phone\":\"%s\",\"bloodGroup\":\"%s\",\"units\":%d,\"screeningStatus\":\"%s\",\"donationDate\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(donorName), JsonUtil.escape(phone),
            JsonUtil.escape(bloodGroup), units, JsonUtil.escape(screeningStatus), JsonUtil.escape(donationDate)
        );
    }
}
