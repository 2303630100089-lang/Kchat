# Super App Master Startup Script (PowerShell)

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

$services = @(
    "api-gateway",
    "services\auth-service",
    "services\user-service",
    "services\chat-service",
    "services\settings-service",
    "services\super-communication-service",
    "services\dashboard-service",
    "frontend"
)

Write-Host "🚀 Starting Super App Core Ecosystem..." -ForegroundColor Cyan

$services | ForEach-Object {
    $service = $_
    Write-Host "📦 Installing dependencies for $service..." -ForegroundColor Yellow
    $servicePath = Join-Path $projectRoot $service
    if (-not (Test-Path $servicePath)) {
        Write-Host "⚠️ Skipping missing path: $servicePath" -ForegroundColor DarkYellow
        return
    }

    Push-Location $servicePath
    npm install --silent
    Pop-Location
}

Write-Host "⚡ Booting Services..." -ForegroundColor Green

$services | ForEach-Object {
    $service = $_
    $servicePath = Join-Path $projectRoot $service
    if ($service -ne "frontend" -and (Test-Path $servicePath)) {
        Write-Host "🔥 Starting $service..."
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$servicePath'; npm run dev"
    }
}

Write-Host "🖥️ Starting Frontend..." -ForegroundColor Blue
$frontendPath = Join-Path $projectRoot "frontend"
if (Test-Path $frontendPath) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendPath'; npm run dev"
}

Write-Host "✅ All Core Services are booting in separate windows!" -ForegroundColor Green
Write-Host "Gateway: http://localhost:5000"
Write-Host "Frontend: http://localhost:3000"
