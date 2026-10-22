# CarbonTrack Public Showcase Launcher (Windows / PowerShell 5.1)
# ==============================================================
# Starts all local services for the public showcase:
#   - MongoDB (persistent, local service)
#   - FastAPI OCR service (127.0.0.1:8000)
#   - Express API + static frontend (127.0.0.1:5000, SERVE_FRONTEND=true)
#   - Cloudflare Quick Tunnel -> http://127.0.0.1:5000
#
# Usage: .\start-showcase.ps1   (run from repository root)
# Stops with: .\stop-showcase.ps1
# Logs are written to .\.showcase\logs (no secrets are printed).

$ErrorActionPreference = "Stop"

$RepoRoot = $PSScriptRoot
if (-not $RepoRoot) {
    $RepoRoot = Split-Path -Parent (Get-Location).Path
}

$BackendDir    = Join-Path $RepoRoot "backend\server"
$FrontendDir   = Join-Path $RepoRoot "frontend"
$AIServiceDir  = Join-Path $RepoRoot "backend\ai-service"
$VenvDir       = Join-Path $AIServiceDir ".venv"
$DistPublicDir = Join-Path $BackendDir "dist\public"
$EnvFile       = Join-Path $BackendDir ".env"
$ShowcaseDir   = Join-Path $RepoRoot ".showcase"
$LogDir        = Join-Path $ShowcaseDir "logs"
$PidFile       = Join-Path $ShowcaseDir "showcase-pids.txt"
$CfLog         = Join-Path $LogDir "cloudflared.log"

# Ensure log dir exists
New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

function Write-Step([string]$msg) { Write-Host ""; Write-Host "[*] $msg" -ForegroundColor Cyan }
function Write-Ok([string]$msg)   { Write-Host "    OK: $msg" -ForegroundColor Green }
function Write-Warn([string]$msg) { Write-Host "    WARN: $msg" -ForegroundColor Yellow }
function Write-Fail([string]$msg) { Write-Host "    FAIL: $msg" -ForegroundColor Red }

$servicePids = New-Object System.Collections.ArrayList

function Save-Pids {
    $servicePids | Where-Object { $_ } | Sort-Object -Unique | ForEach-Object { $_ } | Set-Content -Path $PidFile -Encoding UTF8
}

# Runs a native command without letting stderr trip $ErrorActionPreference="Stop".
# Returns $LASTEXITCODE in the global scope via a script-scope variable.
$script:NativeExit = 0
function Invoke-Native {
    param(
        [Parameter(Mandatory = $true)][string]$FilePath,
        [Parameter(ValueFromRemainingArguments = $true)][string[]]$ArgList
    )
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "SilentlyContinue"
    & $FilePath @ArgList 2>&1 | Out-Null
    $script:NativeExit = $LASTEXITCODE
    $ErrorActionPreference = $prev
    return $script:NativeExit
}

Write-Host ""
Write-Host "=== CarbonTrack Public Showcase Launcher ===" -ForegroundColor Cyan
Write-Host "Repository root: $RepoRoot"
Write-Host ""

# ── 1. Node.js / npm ──────────────────────────────────────────────────────────
Write-Step "1/8 Checking Node.js and npm"
$nodeVer = (node --version 2>$null)
if (-not $nodeVer) { Write-Fail "Node.js not found. Install Node.js v20+ from https://nodejs.org and retry."; exit 1 }
Write-Ok "Node.js $nodeVer"
$npmVer = (npm --version 2>$null)
if (-not $npmVer) { Write-Fail "npm not found."; exit 1 }
Write-Ok "npm $npmVer"

# ── 2. Frontend / Backend dependencies ────────────────────────────────────────
Write-Step "2/8 Checking frontend & backend dependencies"
$feNodeModules = Join-Path $FrontendDir "node_modules"
$beNodeModules = Join-Path $BackendDir "node_modules"
if (-not (Test-Path $feNodeModules)) {
    Write-Warn "Frontend node_modules missing - running npm install (lockfile preserved)"
    Push-Location $FrontendDir
    try { npm install 2>&1 | Out-Null; if ($LASTEXITCODE -ne 0) { throw "npm install failed" } }
    finally { Pop-Location }
}
if (-not (Test-Path $beNodeModules)) {
    Write-Warn "Backend node_modules missing - running npm install (lockfile preserved)"
    Push-Location $BackendDir
    try { npm install 2>&1 | Out-Null; if ($LASTEXITCODE -ne 0) { throw "npm install failed" } }
    finally { Pop-Location }
}
Write-Ok "Dependencies present"

# ── 3. Python + venv + OCR requirements ──────────────────────────────────────
Write-Step "3/8 Checking Python and OCR requirements"
$pyCmd = $null
foreach ($candidate in @("py", "python")) {
    $ver = (& $candidate --version 2>$null)
    if ($LASTEXITCODE -eq 0 -and $ver) { $pyCmd = $candidate; break }
}
if (-not $pyCmd) { Write-Fail "Python not found. Install Python 3.10+ from https://python.org and retry."; exit 1 }
Write-Ok "Python launcher: $pyCmd"

$venvPython = Join-Path $VenvDir "Scripts\python.exe"
$venvOk = $false
if (-not (Test-Path $venvPython)) {
    Write-Warn "Creating Python virtual environment at backend/ai-service/.venv"
    Invoke-Native -FilePath $pyCmd -ArgList "-m","venv",$VenvDir
    if ($script:NativeExit -ne 0 -or -not (Test-Path $venvPython)) {
        Write-Warn "Could not create .venv - will use the system Python instead."
    }
}
if (Test-Path $venvPython) {
    # Verify key OCR requirements are importable.
    Invoke-Native -FilePath $venvPython -ArgList "-c","import fastapi, uvicorn, PIL, pytesseract"
    if ($script:NativeExit -ne 0) {
        Write-Warn "Installing OCR requirements into .venv (from requirements.txt)"
        Invoke-Native -FilePath $venvPython -ArgList "-m","pip","install","--disable-pip-version-check","-r",(Join-Path $AIServiceDir "requirements.txt")
        if ($script:NativeExit -ne 0) {
            # Some pins (e.g. Pillow==10.4.0 / pytesseract==0.3.10) have no wheels or
            # use removed stdlib APIs on newer Python. Retry with latest compatible
            # versions so the venv is usable.
            Write-Warn "Pinned requirements did not install/import on this Python - retrying with latest compatible Pillow and pytesseract."
            Invoke-Native -FilePath $venvPython -ArgList "-m","pip","install","--disable-pip-version-check","--upgrade","Pillow","pytesseract"
        }
        Invoke-Native -FilePath $venvPython -ArgList "-c","import fastapi, uvicorn, PIL, pytesseract"
        if ($script:NativeExit -eq 0) { $venvOk = $true; Write-Ok "OCR requirements available in .venv" }
        else { Write-Warn "OCR requirements unavailable in .venv - falling back to system Python." }
    } else {
        $venvOk = $true
        Write-Ok "OCR requirements already present in .venv"
    }
} else {
    Write-Warn "Using system Python for OCR service (no .venv available)."
}

# ── 4. Tesseract ─────────────────────────────────────────────────────────────
Write-Step "4/8 Checking Tesseract OCR"
$tesseractCmd = $null
$tesseractCandidates = @(
    $env:TESSERACT_CMD,
    "C:\Program Files\Tesseract-OCR\tesseract.exe",
    "C:\Program Files (x86)\Tesseract-OCR\tesseract.exe"
) | Where-Object { $_ -and $_ -ne "" }
foreach ($cand in $tesseractCandidates) {
    if (Test-Path $cand) { $tesseractCmd = $cand; break }
}
if (-not $tesseractCmd) {
    $whichTess = (Get-Command tesseract -ErrorAction SilentlyContinue)
    if ($whichTess) { $tesseractCmd = $whichTess.Source }
}
if (-not $tesseractCmd) {
    Write-Fail "Tesseract OCR is not installed. Install it from https://github.com/UB-Mannheim/tesseract/wiki (add to PATH) and retry."
    Write-Fail "Alternatively set TESSERACT_CMD to the full path of tesseract.exe."
    exit 1
}
# Set TESSERACT_CMD so both the launcher and the OCR service pick it up.
$env:TESSERACT_CMD = $tesseractCmd
Write-Ok "Tesseract found at: $tesseractCmd"
$tessVersion = (& $tesseractCmd --version 2>&1 | Select-Object -First 1)
Write-Ok "Tesseract version: $tessVersion"

# ── 5. MongoDB ───────────────────────────────────────────────────────────────
Write-Step "5/8 Checking persistent MongoDB"
$mongoRunning = $false
$mongoSvc = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue
if ($mongoSvc) {
    if ($mongoSvc.Status -eq "Running") { $mongoRunning = $true; Write-Ok "MongoDB service is running" }
    else {
        Write-Warn "MongoDB service found but stopped - attempting to start it"
        try {
            Start-Service -Name "MongoDB" -ErrorAction Stop
            Start-Sleep 2
            $mongoSvc = Get-Service -Name "MongoDB"
            if ($mongoSvc.Status -eq "Running") { $mongoRunning = $true; Write-Ok "MongoDB started" }
        } catch {
            Write-Warn "Starting MongoDB service requires elevation: $($_.Exception.Message)"
            try {
                Start-Process -FilePath "powershell" -ArgumentList "-NoProfile","-Command","Start-Service -Name 'MongoDB'" -Verb RunAs -Wait
                Start-Sleep 3
                $mongoSvc = Get-Service -Name "MongoDB"
                if ($mongoSvc.Status -eq "Running") { $mongoRunning = $true; Write-Ok "MongoDB started (elevated)" }
            } catch { Write-Warn "Elevated start failed: $($_.Exception.Message)" }
        }
    }
} else {
    Write-Warn "No MongoDB service installed. Checking MONGO_URI in backend/server/.env for an external instance."
    $envContent = ""
    if (Test-Path $EnvFile) { $envContent = Get-Content $EnvFile -Raw }
    if ($envContent -match "(?i)^MONGO_URI\s*=\s*(.+)$") {
        $mongoUri = $Matches[1].Trim()
        if ($mongoUri -notmatch "^mongodb(\+srv)?://") { Write-Warn "MONGO_URI present but not obviously valid." }
        # We will let the backend attempt the connection; if it fails, the health check will report it.
        Write-Ok "MONGO_URI configured in backend/server/.env (details kept private)"
    } else {
        Write-Fail "MongoDB is not installed and no MONGO_URI is configured."
        Write-Fail "Install MongoDB Community from https://www.mongodb.com/try/download/community or set MONGO_URI in backend/server/.env"
        exit 1
    }
}
if (-not $mongoRunning) { Write-Warn "MongoDB reachability will be confirmed via the backend health endpoint." }

# ── 6. Build frontend & backend ──────────────────────────────────────────────
Write-Step "6/8 Building frontend & backend"
Push-Location $FrontendDir
try {
    Write-Host "    Building frontend (vite)..." -ForegroundColor Gray
    npm run build 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }
    Write-Ok "Frontend built -> frontend/dist"
} finally { Pop-Location }

Push-Location $BackendDir
try {
    Write-Host "    Building backend (tsc)..." -ForegroundColor Gray
    npm run build 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Backend build failed" }
    Write-Ok "Backend built -> backend/server/dist"
} finally { Pop-Location }

# Copy built frontend into the location Express serves from (dist/public)
$distSrc = Join-Path $FrontendDir "dist"
if (Test-Path $distSrc) {
    New-Item -ItemType Directory -Path $DistPublicDir -Force | Out-Null
    Copy-Item -Path "$distSrc\*" -Destination $DistPublicDir -Recurse -Force
    Write-Ok "Copied frontend build to backend/server/dist/public"
}

# ── 7. Start services ────────────────────────────────────────────────────────
Write-Step "7/8 Starting services"

# Environment for the backend (kept in the process env so nothing secret is logged)
$env:SERVE_FRONTEND = "true"
$env:OCR_SERVICE_URL = "http://127.0.0.1:8000"
$env:OCR_MOCK_MODE = "false"
$env:FRONTEND_DIST_PATH = $DistPublicDir

# 7a. Start FastAPI OCR on 127.0.0.1:8000
Write-Host "    Starting OCR service (127.0.0.1:8000)..." -ForegroundColor Gray
$aiLog = Join-Path $LogDir "ai-service.log"
$aiErr = Join-Path $LogDir "ai-service.err.log"
if ($venvOk -and (Test-Path $venvPython)) {
    Write-Host "    (using .venv Python)" -ForegroundColor Gray
    $aiProc = Start-Process -FilePath $venvPython -ArgumentList "-m","uvicorn","main:app","--host","127.0.0.1","--port","8000" -WorkingDirectory $AIServiceDir -PassThru -RedirectStandardOutput $aiLog -RedirectStandardError $aiErr
} else {
    Write-Host "    (using system Python: $pyCmd)" -ForegroundColor Gray
    $aiProc = Start-Process -FilePath $pyCmd -ArgumentList "-m","uvicorn","main:app","--host","127.0.0.1","--port","8000" -WorkingDirectory $AIServiceDir -PassThru -RedirectStandardOutput $aiLog -RedirectStandardError $aiErr
}
[void]$servicePids.Add($aiProc.Id)

# 7b. Start Express on 127.0.0.1:5000 with SERVE_FRONTEND=true
Write-Host "    Starting Express (127.0.0.1:5000)..." -ForegroundColor Gray
$beLog = Join-Path $LogDir "backend.log"
$beErr = Join-Path $LogDir "backend.err.log"
$beProc = Start-Process -FilePath "node" -ArgumentList "dist/server.js" -WorkingDirectory $BackendDir -PassThru -RedirectStandardOutput $beLog -RedirectStandardError $beErr
[void]$servicePids.Add($beProc.Id)

Save-Pids

# ── 8. Wait for health + start tunnel ────────────────────────────────────────
Write-Step "8/8 Waiting for services and starting public tunnel"

# Wait for OCR health
$ocrHealthy = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $aiHealth = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        $aiBody = $aiHealth.Content | ConvertFrom-Json
        if ($aiBody.ocr.ready -and $aiBody.ocr.tesseractAvailable) {
            Write-Ok "OCR healthy (engine: $($aiBody.ocr.engine))"
            $ocrHealthy = $true
            break
        }
        if ($aiBody.ocr.engine -eq "unavailable") {
            Write-Warn "OCR service is up but Tesseract is NOT available - genuine OCR may fail."
        }
        break
    } catch {
        Start-Sleep 1
    }
}
if (-not $ocrHealthy) { Write-Warn "OCR health check did not confirm readiness within timeout." }

# Wait for backend health (and confirm persistent DB)
$beHealthy = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $beHealth = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        $beBody = $beHealth.Content | ConvertFrom-Json
        $dbMode = $beBody.database.mode
        $dbConnected = $beBody.database.connected
        Write-Ok "Backend healthy (database mode: $dbMode, connected: $dbConnected)"
        if ($dbConnected -and $dbMode -eq "memory") {
            Write-Warn "Backend is using the in-memory fallback - data will be LOST on restart. A persistent MongoDB should be used for the public showcase."
        }
        $beHealthy = $true
        break
    } catch {
        Start-Sleep 1
    }
}
if (-not $beHealthy) {
    Write-Fail "Backend did not become healthy. Check $beLog / $beErr"
    Write-Host "Last backend log lines:" -ForegroundColor Yellow
    if (Test-Path $beLog) { Get-Content $beLog -Tail 20 }
    if (Test-Path $beErr) { Get-Content $beErr -Tail 20 }
    exit 1
}

# Start Cloudflare Quick Tunnel
$cfInstalled = $false
$cfPath = (Get-Command cloudflared -ErrorAction SilentlyContinue)
if ($cfPath) { $cfInstalled = $true }
else {
    Write-Warn "cloudflared not found - attempting install via winget (Cloudflare.cloudflared)..."
    try {
        winget install --id Cloudflare.cloudflared --exact --accept-source-agreements --accept-package-agreements --silent 2>&1 | Out-Null
        Start-Sleep 5
        $cfPath = (Get-Command cloudflared -ErrorAction SilentlyContinue)
        if ($cfPath) { $cfInstalled = $true }
    } catch { Write-Warn "winget install failed: $($_.Exception.Message)" }
}
if (-not $cfInstalled) {
    Write-Warn "cloudflared is unavailable - the public tunnel could not be started."
    Write-Warn "Install it manually: winget install Cloudflare.cloudflared"
    Write-Fail "Tunnel not started. The site remains available locally at http://127.0.0.1:5000"
} else {
    Write-Host "    Starting Cloudflare Quick Tunnel -> http://127.0.0.1:5000 ..." -ForegroundColor Gray
    $cfProc = Start-Process -FilePath "cloudflared" -ArgumentList "tunnel","--url","http://127.0.0.1:5000" -PassThru -RedirectStandardOutput $CfLog -RedirectStandardError "$CfLog.err"
    [void]$servicePids.Add($cfProc.Id)
    Save-Pids

    # Wait for the tunnel URL to appear in the log
    $tunnelUrl = $null
    for ($i = 0; $i -lt 45; $i++) {
        Start-Sleep 1
        if (Test-Path $CfLog) {
            $log = Get-Content $CfLog -Raw
            if ($log -match "https://[a-z0-9-]+\.trycloudflare\.com") {
                $tunnelUrl = $Matches[0]
                break
            }
        }
    }
    if ($tunnelUrl) {
        Write-Host ""
        Write-Host "  Public URL: $tunnelUrl" -ForegroundColor Green
        Write-Host "  (Share this link with external experts. It stops when the showcase is stopped.)" -ForegroundColor Green
    } else {
        Write-Warn "Could not capture the tunnel URL yet. Inspect $CfLog"
        Write-Warn "cloudflared may need to be run once to accept its certificate on this machine."
    }
}

# ── Summary ───────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== CarbonTrack Showcase Running ===" -ForegroundColor Cyan
Write-Host "  Local API + Site:  http://127.0.0.1:5000" -ForegroundColor White
Write-Host "  OCR Service:       http://127.0.0.1:8000" -ForegroundColor White
Write-Host "  Public URL:        $tunnelUrl" -ForegroundColor Green
Write-Host ""
Write-Host "  Logs: $LogDir" -ForegroundColor Gray
Write-Host "  PID file: $PidFile" -ForegroundColor Gray
Write-Host ""
Write-Host "  To stop all services: .\stop-showcase.ps1" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Keep this window open; the processes run independently." -ForegroundColor Gray
Write-Host ""
