# Kills any processes on backend service ports and restarts them with new code
# Does NOT kill MongoDB (27017) or frontend (3000/3001)

$projectRoot = "C:\Users\krish\Downloads\Super-App-Core-main (1)\Super-App-Core-main"

function Kill-Port($port) {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        $pid = $conn.OwningProcess
        Write-Host "🔴 Killing process on port $port (PID: $pid)..." -ForegroundColor Red
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 500
    } else {
        Write-Host "ℹ️  Port $port is free" -ForegroundColor Gray
    }
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Stopping old backend processes..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Kill-Port 5050  # API Gateway
Kill-Port 5001  # Auth Service
Kill-Port 5002  # User Service
Kill-Port 5003  # Chat Service

Start-Sleep -Seconds 1

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Starting services with new CORS fix..." -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

function Start-Service($name, $path) {
    $fullPath = Join-Path $projectRoot $path
    Write-Host "🚀 Starting $name..." -ForegroundColor Green
    Start-Process powershell -ArgumentList "-NoExit", "-Command", `
        "Set-Location '$fullPath'; Write-Host '=== $name ===' -ForegroundColor Cyan; npm start"
    Start-Sleep -Milliseconds 800
}

Start-Service "API Gateway (5050)"      "api-gateway"
Start-Service "Auth Service (5001)"     "services\auth-service"
Start-Service "User Service (5002)"     "services\user-service"
Start-Service "Chat Service (5003)"     "services\chat-service"

Write-Host ""
Write-Host "✅ All services restarting in new windows!" -ForegroundColor Green
Write-Host "   Wait ~10 seconds then try: http://localhost:3000" -ForegroundColor Yellow
