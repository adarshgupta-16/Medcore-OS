@echo off
title MedCore OS Hospital Command Center
echo =======================================================
echo   MedCore OS - Hospital Management System Web Server
echo =======================================================
echo Compiling Java source files...
if not exist "bin" mkdir bin
javac -cp "lib\*" -d bin src\com\hospital\model\*.java src\com\hospital\service\*.java src\com\hospital\server\*.java src\com\hospital\Main.java
if %ERRORLEVEL% NEQ 0 (
    echo Compilation failed!
    pause
    exit /b %ERRORLEVEL%
)
echo Starting MedCore OS Web Server on http://localhost:8080 ...
start http://localhost:8080
java --enable-native-access=ALL-UNNAMED -cp "bin;lib\*" com.hospital.Main
pause
