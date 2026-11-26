package com.hospital;

import com.hospital.server.HospitalWebServer;

public class Main {
    public static void main(String[] args) {
        int port = 8080;
        String envPort = System.getenv("PORT");
        if (envPort != null && !envPort.isBlank()) {
            try {
                port = Integer.parseInt(envPort.trim());
            } catch (NumberFormatException ignored) {}
        }
        String webPath = "web";
        
        System.out.println("Starting Advanced Hospital Management System (MedCore OS)...");
        try {
            HospitalWebServer server = new HospitalWebServer(port, webPath);
            server.start();
            System.out.println("Hospital Server is running at http://localhost:" + port);
            System.out.println("Press Ctrl+C in your terminal to stop the server anytime.");
            Thread.currentThread().join();
        } catch (Exception e) {
            System.err.println("Failed to start server: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
