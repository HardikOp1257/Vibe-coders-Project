# Detached service launcher for CarbonTrack showcase.
# Uses `cmd /c start` to fully orphan each service so it survives the calling
# console being terminated. Returns immediately.
$ErrorActionPreference = "Stop"

$RepoRoot = "C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project"
$BackendDir = Join-Path $RepoRoot "backend\server"
$AIServiceDir = Join-Path $RepoRoot "backend\ai-service"
$VenvPython = Join-Path $AIServiceDir ".venv\Scripts\python.exe"
$LogDir = Join-Path $RepoRoot ".showcase\logs"
New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

# 1. OCR service (orphaned)
$aiErr = Join-Path $LogDir "ai-service.err.log"
$aiErrD = $aiErr.Replace("'", "''")
if (Test-Path $VenvPython) {
    $pyExe = $VenvPython.Replace("'", "''")
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c","start","`"OCR`"","/min",$pyExe,"-m","uvicorn","main:app","--host","127.0.0.1","--port","8000",">",$aiErr,"2>&1" -WorkingDirectory $AIServiceDir -WindowStyle Hidden
} else {
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c","start","`"OCR`"","/min","py","-m","uvicorn","main:app","--host","127.0.0.1","--port","8000",">",$aiErr,"2>&1" -WorkingDirectory $AIServiceDir -WindowStyle Hidden
}
Write-Output "OCR service launching on 127.0.0.1:8000"

# 2. Backend (orphaned) - env vars passed inline via cmd
$beErr = Join-Path $LogDir "backend.err.log"
$beErrD = $beErr.Replace("'", "''")
$beNode = "node"
Start-Process -FilePath "cmd.exe" -ArgumentList "/c","start","`"BACKEND`"","/min","cmd","/c","set","SERVE_FRONTEND=true&&","set","OCR_SERVICE_URL=http://127.0.0.1:8000&&","set","OCR_MOCK_MODE=false&&","set","FRONTEND_DIST_PATH=$BackendDir\dist\public&&",$beNode,"dist/server.js",">",$beErr,"2>&1" -WorkingDirectory $BackendDir -WindowStyle Hidden
Write-Output "Backend launching on 127.0.0.1:5000"

# 3. cloudflared tunnel (orphaned)
$cfLog = Join-Path $LogDir "cloudflared.log"
Start-Process -FilePath "cmd.exe" -ArgumentList "/c","start","`"TUNNEL`"","/min","cmd","/c","cloudflared","tunnel","--url","http://127.0.0.1:5000",">",$cfLog,"2>&1" -WindowStyle Hidden
Write-Output "Tunnel launching"

Write-Output "All services launched detached."
