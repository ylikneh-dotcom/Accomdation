# Interactive PostgreSQL Setup Helper for Wachemo University System
$ErrorActionPreference = "Stop"

Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "   WACHEMO UNIVERSITY - POSTGRESQL 17 DATABASE SETUP" -ForegroundColor White
Write-Host "=========================================================================" -ForegroundColor Cyan

$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
$pgUser = Read-Host "PostgreSQL username [default: postgres]"
if ([string]::IsNullOrWhiteSpace($pgUser)) { $pgUser = "postgres" }

$securePwd = Read-Host "Enter PostgreSQL password for '$pgUser'" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePwd)
$pgPwd = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)

$env:PGPASSWORD = $pgPwd
Write-Host "`n[1/4] Verifying PostgreSQL 17 connection on localhost:5432..." -ForegroundColor Yellow
& $psql -U $pgUser -h localhost -p 5432 -c "SELECT version();"
if ($LASTEXITCODE -ne 0) {
    Write-Error "Could not connect to PostgreSQL 17 with the provided credentials."
    exit 1
}

Write-Host "[2/4] Ensuring database 'wachemo_db' exists..." -ForegroundColor Yellow
$exists = & $psql -U $pgUser -h localhost -p 5432 -tAc "SELECT 1 FROM pg_database WHERE datname='wachemo_db';"
if ($exists -ne "1") {
    & $psql -U $pgUser -h localhost -p 5432 -c "CREATE DATABASE wachemo_db;"
}

$encodedPwd = [uri]::EscapeDataString($pgPwd)
$dbUrl = "postgresql://${pgUser}:${encodedPwd}@localhost:5432/wachemo_db?schema=public"
$envContent = @"
DATABASE_URL="$dbUrl"
PORT=5000
ML_SERVICE_URL="http://127.0.0.1:8000"
JWT_SECRET="wachemo_university_jwt_secret_2026"
"@
Set-Content -Path "$PSScriptRoot\backend\.env" -Value $envContent -Encoding UTF8
Write-Host "[3/4] Saved backend\.env securely." -ForegroundColor Green

Write-Host "[4/4] Pushing Prisma schema to PostgreSQL (wachemo_db)..." -ForegroundColor Yellow
$env:Path = "$env:LOCALAPPDATA\Programs\nodejs;$env:Path"
Set-Location "$PSScriptRoot\backend"
npx prisma db push

Write-Host "`nDone! Restarting or run start.ps1 will now seed PostgreSQL & train Python ML on live DB data." -ForegroundColor Cyan
Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
