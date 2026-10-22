# CarbonTrack Showcase Stop Script (Windows / PowerShell 5.1)
# Usage: .\stop-showcase.ps1
# Stops the processes started by start-showcase.ps1 (reads the PID file).
# Does NOT stop a pre-existing MongoDB service.

$ErrorActionPreference = "Stop"

$RepoRoot = $PSScriptRoot
if (-not $RepoRoot) { $RepoRoot = Split-Path -Parent (Get-Location).Path }

$PidFile     = Join-Path $RepoRoot ".showcase\showcase-pids.txt"
$LogDir      = Join-Path $RepoRoot ".showcase\logs"

Write-Host "=== Stopping CarbonTrack Showcase ===" -ForegroundColor Yellow

$stopped = 0
if (Test-Path $PidFile) {
    $pids = Get-Content $PidFile | Where-Object { $_ -match '^\d+$' }
    foreach ($procId in ($pids | Sort-Object -Unique)) {
        try {
            $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
            if ($proc) {
                Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
                Write-Host "  Stopped PID $procId" -ForegroundColor Green
                $stopped++
            }
        } catch { }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

# Also stop cloudflared explicitly (it can outlive the pid list).
Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
    Write-Host "  Stopped cloudflared PID $($_.Id)" -ForegroundColor Green
    $stopped++
}

# Clean logs dir? Leave logs for inspection; only remove if empty of processes.
Write-Host ""
Write-Host "Stopped $stopped CarbonTrack showcase process(es)." -ForegroundColor Green
Write-Host "MongoDB service was left running (it is a shared persistent service)." -ForegroundColor Gray
Write-Host ""
