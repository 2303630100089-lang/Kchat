$ErrorActionPreference = 'Continue'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $scriptDir

$targets = @(
    $root,
    (Join-Path $root 'api-gateway'),
    (Join-Path $root 'frontend'),
    (Join-Path $root 'frontend-core')
)

$servicesPath = Join-Path $root 'services'
if (Test-Path $servicesPath) {
    $targets += Get-ChildItem -Path $servicesPath -Directory | ForEach-Object { $_.FullName }
}

$targets = $targets | Where-Object { Test-Path (Join-Path $_ 'package.json') } | Select-Object -Unique

$results = @()

foreach ($dir in $targets) {
    Write-Host "\n=== Processing: $dir ===" -ForegroundColor Cyan
    Push-Location $dir

    $installCode = -1
    $fixCode = 0
    $auditCode = 0
    $high = -1
    $critical = -1

    try {
        npm audit fix --package-lock-only --no-fund --no-progress | Out-Null
        $fixCode = $LASTEXITCODE

        $auditRaw = npm audit --json --audit-level=high 2>$null
        $auditCode = $LASTEXITCODE

        if ($auditRaw) {
            $auditObj = $auditRaw | ConvertFrom-Json
            if ($auditObj.metadata -and $auditObj.metadata.vulnerabilities) {
                $high = [int]$auditObj.metadata.vulnerabilities.high
                $critical = [int]$auditObj.metadata.vulnerabilities.critical
            }
        }
    }
    catch {
        Write-Host "Error in $dir : $($_.Exception.Message)" -ForegroundColor Red
    }
    finally {
        Pop-Location
    }

    $results += [pscustomobject]@{
        directory = $dir
        installExitCode = $installCode
        auditFixExitCode = $fixCode
        auditExitCode = $auditCode
        high = $high
        critical = $critical
    }
}

$csvPath = Join-Path $root 'security-audit-report.csv'
$jsonPath = Join-Path $root 'security-audit-report.json'

$results | Export-Csv -NoTypeInformation -Path $csvPath
$results | ConvertTo-Json -Depth 4 | Set-Content -Path $jsonPath

Write-Host "\nSaved reports:" -ForegroundColor Green
Write-Host " - $csvPath"
Write-Host " - $jsonPath"

$remaining = $results | Where-Object { $_.high -gt 0 -or $_.critical -gt 0 }
Write-Host "\nPackages with remaining high/critical vulnerabilities: $($remaining.Count)" -ForegroundColor Yellow
$remaining | Format-Table directory, high, critical -AutoSize
