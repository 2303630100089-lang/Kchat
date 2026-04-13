# Clears Next.js build cache and restarts the dev server cleanly
# Run this script ONCE to fix the white screen / 404 routing issue

$frontendPath = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "🧹 Clearing Next.js build cache (.next folder)..." -ForegroundColor Yellow

$nextDir = Join-Path $frontendPath ".next"
if (Test-Path $nextDir) {
    Remove-Item -Recurse -Force $nextDir
    Write-Host "✅ .next cache deleted" -ForegroundColor Green
} else {
    Write-Host "ℹ️  .next folder not found — already clean" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "🚀 Starting fresh dev server..." -ForegroundColor Cyan
Set-Location $frontendPath
npm run dev
