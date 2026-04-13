# Super App Core Startup Script (fast minimal local dev)
# Starts: API Gateway + Auth Service + User Service + Frontend
# MongoDB Memory Server must already be running (node provide-db.mjs)

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  SuperApp Core — Starting Services..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

function Start-Service($name, $path, $cmd) {
    $fullPath = Join-Path $projectRoot $path
    if (-not (Test-Path $fullPath)) {
        Write-Host "⚠️  Skipping $name — path not found: $fullPath" -ForegroundColor Yellow
        return
    }
    Write-Host "🚀 Starting $name..." -ForegroundColor Green
    Start-Process powershell -ArgumentList "-NoExit", "-Command", `
        "Set-Location '$fullPath'; Write-Host '--- $name ---' -ForegroundColor Cyan; $cmd"
    Start-Sleep -Milliseconds 500
}

# Start each service in a new window
Start-Service "API Gateway     (port 5050)" "api-gateway"          "npm start"
Start-Service "Auth Service    (port 5001)" "services\auth-service" "npm start"
Start-Service "User Service    (port 5002)" "services\user-service" "npm start"
Start-Service "Frontend        (port 3000)" "frontend"              "npm run dev"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  All services launched in new windows!" -ForegroundColor Green
Write-Host "----------------------------------------" -ForegroundColor Green
Write-Host "  Frontend  : http://localhost:3000"      -ForegroundColor White
Write-Host "  Gateway   : http://localhost:5050"      -ForegroundColor White
Write-Host "  Auth      : http://localhost:5001"      -ForegroundColor White
Write-Host "  Users     : http://localhost:5002"      -ForegroundColor White
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Fast local option: npm run dev:web (frontend only)." -ForegroundColor Yellow
