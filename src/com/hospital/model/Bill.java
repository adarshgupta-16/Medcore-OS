package com.hospital.model;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

public class Bill {
    private String id;
    private String patientName;
    private String doctorName;
    private String ward;
    private int daysStayed;
    private double bedCharges;
    private double doctorFee;
    private double medicineCharges;
    private double labCharges;
    private double subtotal;
    private String discountScheme;
    private double discountAmount;
    private double tax; // 5% GST
    private double totalAmount;
    private String paymentStatus; // PAID, PENDING
    private String paymentMethod; // UPI_QR, CARD, NETBANKING, CASH, TPA
    private String transactionRef;
    private String date;

    public Bill(String id, String patientName, String doctorName, String ward, int daysStayed,
                double bedRatePerDay, double doctorFee, double medicineCharges, double labCharges, String paymentStatus) {
        this(id, patientName, doctorName, ward, daysStayed, bedRatePerDay, doctorFee, medicineCharges, labCharges, paymentStatus, "NONE");
    }

    public Bill(String id, String patientName, String doctorName, String ward, int daysStayed,
                double bedRatePerDay, double doctorFee, double medicineCharges, double labCharges,
                String paymentStatus, String discountScheme) {
        this.id = id;
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.ward = normalizeWard(ward);
        this.daysStayed = Math.max(1, daysStayed);
        this.bedCharges = this.daysStayed * Math.max(0, bedRatePerDay);
        this.doctorFee = Math.max(0, doctorFee);
        this.medicineCharges = Math.max(0, medicineCharges);
        this.labCharges = Math.max(0, labCharges);
        this.subtotal = this.bedCharges + this.doctorFee + this.medicineCharges + this.labCharges;
        this.discountScheme = (discountScheme != null && !discountScheme.isBlank()) ? discountScheme : "NONE";

        double discountRate = 0.0;
        switch (this.discountScheme.toUpperCase()) {
            case "SENIOR_10": discountRate = 0.10; break;
            case "STAFF_25":  discountRate = 0.25; break;
            case "TPA_80":    discountRate = 0.80; break;
            case "GOVT_100":  discountRate = 1.00; break;
            default:          discountRate = 0.00; break;
        }
        this.discountAmount = this.subtotal * discountRate;
        double taxable = Math.max(0.0, this.subtotal - this.discountAmount);
        this.tax = taxable * 0.05; // 5% GST on net taxable amount
        this.totalAmount = taxable + this.tax;
        this.paymentStatus = (paymentStatus != null && !paymentStatus.isBlank()) ? paymentStatus : "PENDING";
        this.paymentMethod = "PAID".equalsIgnoreCase(this.paymentStatus) ? "Counter / Direct" : "";
        this.transactionRef = "";
        this.date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
    }

    public Bill(String id, String patientName, String doctorName, String ward, int daysStayed,
                double bedCharges, double doctorFee, double medicineCharges, double labCharges,
                double subtotal, String discountScheme, double discountAmount, double tax,
                double totalAmount, String paymentStatus, String date) {
        this(id, patientName, doctorName, ward, daysStayed, bedCharges, doctorFee, medicineCharges, labCharges,
             subtotal, discountScheme, discountAmount, tax, totalAmount, paymentStatus, "", "", date);
    }

    public Bill(String id, String patientName, String doctorName, String ward, int daysStayed,
                double bedCharges, double doctorFee, double medicineCharges, double labCharges,
                double subtotal, String discountScheme, double discountAmount, double tax,
                double totalAmount, String paymentStatus, String paymentMethod, String transactionRef, String date) {
        this.id = id;
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.ward = ward;
        this.daysStayed = daysStayed;
        this.bedCharges = bedCharges;
        this.doctorFee = doctorFee;
        this.medicineCharges = medicineCharges;
        this.labCharges = labCharges;
        this.subtotal = subtotal;
        this.ward = normalizeWard(ward);
        this.discountScheme = (discountScheme != null && !discountScheme.isBlank()) ? discountScheme : "NONE";
        this.discountAmount = discountAmount;
        this.tax = tax;
        this.totalAmount = totalAmount;
        this.paymentStatus = (paymentStatus != null && !paymentStatus.isBlank()) ? paymentStatus : "PENDING";
        this.paymentMethod = paymentMethod != null && !paymentMethod.isBlank()
            ? paymentMethod
            : ("PAID".equalsIgnoreCase(this.paymentStatus) ? "Counter / Direct" : "");
        this.transactionRef = transactionRef != null ? transactionRef : "";
        this.date = date;
    }

    public static String normalizeWard(String ward) {
        if (ward == null || ward.isBlank()) return "GENERAL";
        String u = ward.trim().toUpperCase();
        if (u.contains("ICU")) return "ICU";
        if (u.contains("EMERG") || "ER".equals(u)) return "EMERGENCY";
        if (u.contains("HDU")) return "HDU";
        if (u.contains("GEN")) return "GENERAL";
        return u;
    }

    public String getId() { return id; }
    public String getPatientName() { return patientName; }
    public String getDoctorName() { return doctorName; }
    public String getWard() { return ward; }
    public int getDaysStayed() { return daysStayed; }
    public double getBedCharges() { return bedCharges; }
    public double getDoctorFee() { return doctorFee; }
    public double getMedicineCharges() { return medicineCharges; }
    public double getLabCharges() { return labCharges; }
    public double getSubtotal() { return subtotal; }
    public String getDiscountScheme() { return discountScheme; }
    public double getDiscountAmount() { return discountAmount; }
    public double getTax() { return tax; }
    public double getTotalAmount() { return totalAmount; }
    public String getPaymentStatus() { return paymentStatus; }
    public String getPaymentMethod() { return paymentMethod; }
    public String getTransactionRef() { return transactionRef; }
    public String getDate() { return date; }

    public void setPaymentStatus(String status) { this.paymentStatus = status; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod != null ? paymentMethod : ""; }
    public void setTransactionRef(String transactionRef) { this.transactionRef = transactionRef != null ? transactionRef : ""; }

    public String toJson() {
        return String.format(
            Locale.US,
            "{\"id\":\"%s\",\"patientName\":\"%s\",\"doctorName\":\"%s\",\"ward\":\"%s\",\"daysStayed\":%d,\"bedCharges\":%.2f,\"doctorFee\":%.2f,\"medicineCharges\":%.2f,\"labCharges\":%.2f,\"subtotal\":%.2f,\"discountScheme\":\"%s\",\"discountAmount\":%.2f,\"tax\":%.2f,\"totalAmount\":%.2f,\"paymentStatus\":\"%s\",\"paymentMethod\":\"%s\",\"transactionRef\":\"%s\",\"date\":\"%s\"}",
            JsonUtil.escape(id), JsonUtil.escape(patientName), JsonUtil.escape(doctorName), JsonUtil.escape(ward),
            daysStayed, bedCharges, doctorFee, medicineCharges, labCharges, subtotal,
            JsonUtil.escape(discountScheme), discountAmount, tax, totalAmount,
            JsonUtil.escape(paymentStatus), JsonUtil.escape(paymentMethod), JsonUtil.escape(transactionRef), JsonUtil.escape(date)
        );
    }
}
