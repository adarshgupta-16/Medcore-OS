package com.hospital.model;

public class Doctor {
    private String id;
    private String name;
    private String specialty;
    private String department;
    private String availability;
    private int experienceYears;
    private String phone;
    private String email;
    private String roomNumber;

    public Doctor(String id, String name, String specialty, String department, String availability,
                  int experienceYears, String phone, String email, String roomNumber) {
        this.id = id;
        this.name = name;
        this.specialty = specialty;
        this.department = department;
        this.availability = availability;
        this.experienceYears = experienceYears;
        this.phone = phone != null ? phone : "+91 11 4988 0100";
        this.email = email != null ? email : "doctor@medcore.org";
        this.roomNumber = roomNumber != null ? roomNumber : "OPD Room 101";
    }

    // Overload for backwards compatibility
    public Doctor(String id, String name, String specialty, String department, String availability, int experienceYears) {
        this(id, name, specialty, department, availability, experienceYears, "+91 11 4988 0100", "doctor@medcore.org", "OPD Room 101");
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getSpecialty() { return specialty; }
    public String getDepartment() { return department; }
    public String getAvailability() { return availability; }
    public int getExperienceYears() { return experienceYears; }
    public String getPhone() { return phone; }
    public String getEmail() { return email; }
    public String getRoomNumber() { return roomNumber; }

    public void setAvailability(String availability) { this.availability = availability; }

    public String toJson() {
        return String.format(
            "{\"id\":\"%s\",\"name\":\"%s\",\"specialty\":\"%s\",\"department\":\"%s\",\"availability\":\"%s\",\"experienceYears\":%d,\"phone\":\"%s\",\"email\":\"%s\",\"roomNumber\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(name), JsonUtil.escape(specialty), JsonUtil.escape(department),
            JsonUtil.escape(availability), experienceYears, JsonUtil.escape(phone),
            JsonUtil.escape(email), JsonUtil.escape(roomNumber)
        );
    }
}
