# CarbonTrack Backend - Health Check Test
# Tests if the API is running and responding

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  CarbonTrack API - Health Check" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$apiUrl = "http://localhost:5000/api/health"

Write-Host "Testing: $apiUrl`n" -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri $apiUrl -Method GET -UseBasicParsing
    $body = $response.Content | ConvertFrom-Json
    
    Write-Host "Status Code: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "Response:`n" -ForegroundColor Green
    Write-Host ($body | ConvertTo-Json -Depth 10) -ForegroundColor White
    
    if ($response.StatusCode -eq 200 -and $body.success -eq $true) {
        Write-Host "`n✅ HEALTH CHECK PASSED ✅`n" -ForegroundColor Green
        exit 0
    } else {
        Write-Host "`n❌ HEALTH CHECK FAILED ❌`n" -ForegroundColor Red
        exit 1
    }
    
} catch {
    Write-Host "❌ CONNECTION FAILED ❌" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)`n" -ForegroundColor Red
    Write-Host "Make sure the backend is running:" -ForegroundColor Yellow
    Write-Host "  1. Run: npm run dev" -ForegroundColor Gray
    Write-Host "  2. Or: docker-compose up`n" -ForegroundColor Gray
    exit 1
}
