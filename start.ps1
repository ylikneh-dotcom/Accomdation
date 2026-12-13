# Wachemo University System Launch Script (PowerShell)
$env:Path = "$env:LOCALAPPDATA\Programs\nodejs;$env:Path"

Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "   WACHEMO UNIVERSITY (ዋቸሞ ዩኒቨርሲቲ)" -ForegroundColor White
Write-Host "   AI Accommodation & Property Management System" -ForegroundColor Yellow
Write-Host "=========================================================================" -ForegroundColor Cyan

# Check if servers already running
$mlRunning = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
$bRunning = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue
$fRunning = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue

if (-not $mlRunning -and (Test-Path "$PSScriptRoot\ai_engine\.venv\Scripts\python.exe")) {
    Write-Host "[1/3] Starting Python Machine Learning Engine on Port 8000..." -ForegroundColor Magenta
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\ai_engine'; & '.\.venv\Scripts\python.exe' main.py"
}
else {
    Write-Host "[1/3] Python ML Engine ready/already running on port 8000." -ForegroundColor Gray
}

if (-not $bRunning) {
    Write-Host "[2/3] Starting Backend API Server on Port 5000..." -ForegroundColor Green
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:Path = '$env:LOCALAPPDATA\Programs\nodejs;' + `$env:Path; Set-Location '$PSScriptRoot\backend'; node dist/server.js"
}
else {
    Write-Host "[2/3] Backend API is already running on port 5000." -ForegroundColor Gray
}

if (-not $fRunning) {
    Write-Host "[3/3] Starting Frontend Web Interface on Port 3000..." -ForegroundColor Green
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:Path = '$env:LOCALAPPDATA\Programs\nodejs;' + `$env:Path; Set-Location '$PSScriptRoot\frontend'; npm run dev"
}
else {
    Write-Host "[3/3] Frontend is already running on port 3000." -ForegroundColor Gray
}

Start-Sleep -Seconds 2      
Start-Process "http://localhost:3000"
Write-Host "System launched at http://localhost:3000 (Backend: 5000, Python ML: 8000)" -ForegroundColor Cyan
