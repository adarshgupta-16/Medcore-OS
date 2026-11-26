Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host "  MedCore OS - Hospital Management System Web Server" -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Cyan

if (!(Test-Path "bin")) {
    New-Item -ItemType Directory -Path "bin" | Out-Null
}

Write-Host "Compiling Java sources..." -ForegroundColor Yellow
$sources = Get-ChildItem -Recurse src -Filter "*.java" | ForEach-Object { $_.FullName }
javac -cp "lib/*" -d bin $sources

if ($LASTEXITCODE -eq 0) {
    Write-Host "Compilation successful!" -ForegroundColor Green
    Write-Host "Opening web browser at http://localhost:8080 ..." -ForegroundColor Cyan
    Start-Process "http://localhost:8080"
    java --enable-native-access=ALL-UNNAMED -cp "bin;lib/*" com.hospital.Main
} else {
    Write-Host "Compilation failed with errors." -ForegroundColor Red
}
