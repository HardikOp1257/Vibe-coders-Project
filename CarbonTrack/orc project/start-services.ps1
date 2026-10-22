$ErrorActionPreference = "Continue"
$RepoRoot = "C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project"
$BackendDir = Join-Path $RepoRoot "backend\server"
$AIServiceDir = Join-Path $RepoRoot "backend\ai-service"
$TempDir = "C:\Users\Vinod Anant Sawant\AppData\Local\Temp\opencode"

# Ensure temp dir exists
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

Write-Host "=== Starting AI OCR Service (port 8000) ===" -ForegroundColor Cyan
$aiLog = Join-Path $TempDir "ai-service.log"
if (-not (Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath "py" -ArgumentList "-m uvicorn main:app --port 8000 --host 127.0.0.1" -WorkingDirectory $AIServiceDir -RedirectStandardOutput $aiLog -RedirectStandardError "$aiLog.err" -PassThru -NoNewWindow | Out-Null
    Start-Sleep 4
} else {
    Write-Host "  AI service already running on 8000" -ForegroundColor Green
}

# Verify AI service health
try {
    $aiHealth = Invoke-WebRequest -Uri "http://127.0.0.1:8000/health" -UseBasicParsing -TimeoutSec 5
    Write-Host "  AI service health: $($aiHealth.StatusCode)" -ForegroundColor Green
} catch {
    Write-Host "  AI service health check FAILED: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== Starting Backend Server (port 5000) ===" -ForegroundColor Cyan
$beLog = Join-Path $TempDir "backend.log"
if (-not (Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath "node" -ArgumentList "dist/server.js" -WorkingDirectory $BackendDir -RedirectStandardOutput $beLog -RedirectStandardError "$beLog.err" -PassThru -NoNewWindow | Out-Null
    Start-Sleep 4
} else {
    Write-Host "  Backend already running on 5000" -ForegroundColor Green
}

# Verify backend health
try {
    $beHealth = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/health" -UseBasicParsing -TimeoutSec 5
    Write-Host "  Backend health: $($beHealth.StatusCode)" -ForegroundColor Green
    Write-Host "  Backend body: $($beHealth.Content)" -ForegroundColor Gray
} catch {
    Write-Host "  Backend health check FAILED: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "--- Backend log ---"
    Get-Content $beLog -ErrorAction SilentlyContinue
    Write-Host "--- Backend error log ---"
    Get-Content "$beLog.err" -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "=== Starting Cloudflare Quick Tunnel ===" -ForegroundColor Cyan
$cfLog = Join-Path $TempDir "cloudflared.log"
$cfExe = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
if (-not (Test-Path $cfExe)) {
    $cfExe = "cloudflared"
}
$cfProc = Start-Process -FilePath $cfExe -ArgumentList "tunnel --url http://127.0.0.1:5000 --no-autoupdate" -RedirectStandardOutput $cfLog -RedirectStandardError "$cfLog.err" -PassThru -NoNewWindow
Write-Host "  cloudflared PID: $($cfProc.Id)"

# Wait for tunnel URL
$tunnelUrl = $null
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep 1
    $cfOut = Get-Content $cfLog -Raw -ErrorAction SilentlyContinue
    if ($cfOut -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
        $tunnelUrl = $Matches[0]
        break
    }
    $cfErr = Get-Content "$cfLog.err" -Raw -ErrorAction SilentlyContinue
    if ($cfErr -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
        $tunnelUrl = $Matches[0]
        break
    }
}

if ($tunnelUrl) {
    Write-Host "  Tunnel URL: $tunnelUrl" -ForegroundColor Green
} else {
    Write-Host "  Could not detect tunnel URL yet." -ForegroundColor Yellow
    Write-Host "--- cloudflared log ---"
    Get-Content $cfLog -ErrorAction SilentlyContinue
    Write-Host "--- cloudflared err ---"
    Get-Content "$cfLog.err" -ErrorAction SilentlyContinue
}

# Save PIDs to file for stop script
$pids = @()
$p5000 = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
$p8000 = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
if ($p5000) { $pids += $p5000 }
if ($p8000) { $pids += $p8000 }
if ($cfProc -and -not $cfProc.HasExited) { $pids += $cfProc.Id }
$pidFile = Join-Path $TempDir "carbontrack_showcase_pids.txt"
$pids | Where-Object { $_ -and $_ -ne 0 } | Select-Object -Unique | ForEach-Object { "$_" } | Set-Content $pidFile

Write-Host ""
Write-Host "=== SUMMARY ===" -ForegroundColor Cyan
Write-Host "  Local URL:   http://127.0.0.1:5000" -ForegroundColor White
if ($tunnelUrl) { Write-Host "  Public URL:  $tunnelUrl" -ForegroundColor Green }
Write-Host ""
Write-Host "  To stop: run stop-showcase.ps1 or kill PIDs in $pidFile" -ForegroundColor Yellow
