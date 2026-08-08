# CarbonTrack Backend - Quick Start Script
# Run this script to verify and start the backend

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  CarbonTrack Backend - Quick Start" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Check Node.js
Write-Host "[1/5] Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>$null
    Write-Host "  ✓ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ✗ Node.js not found!" -ForegroundColor Red
    Write-Host "  Please install Node.js 20+ from: https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check npm
Write-Host "`n[2/5] Checking npm..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version 2>$null
    Write-Host "  ✓ npm found: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "  ✗ npm not found!" -ForegroundColor Red
    exit 1
}

# Check dependencies
Write-Host "`n[3/5] Checking dependencies..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "  ✓ Dependencies already installed" -ForegroundColor Green
} else {
    Write-Host "  Installing dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "  ✓ Dependencies installed" -ForegroundColor Green
}

# Check .env file
Write-Host "`n[4/5] Checking environment configuration..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "  ✓ .env file found" -ForegroundColor Green
} else {
    Write-Host "  ! .env not found, copying from .env.example" -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "  ✓ .env created" -ForegroundColor Green
}

# Check MongoDB
Write-Host "`n[5/5] Checking MongoDB connection..." -ForegroundColor Yellow
Write-Host "  Note: Backend will fail if MongoDB is not running" -ForegroundColor Gray
Write-Host "  Options:" -ForegroundColor Gray
Write-Host "    - Start Docker: docker-compose up mongodb -d" -ForegroundColor Gray
Write-Host "    - Start local MongoDB: net start MongoDB" -ForegroundColor Gray
Write-Host "    - Use MongoDB Atlas (update .env)" -ForegroundColor Gray

# Start the server
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Starting CarbonTrack API..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the server`n" -ForegroundColor Gray

npm run dev
