$ErrorActionPreference = 'Stop'
$env:FINANCE_DEMO_MODE = '1'
$env:FINANCE_BILLING_AUTOMATION = '1'
if (-not $env:FINANCE_BILLING_POLL_SECONDS) { $env:FINANCE_BILLING_POLL_SECONDS = '5' }
if (-not $env:FINANCE_BILLING_TIME_ZONE) { $env:FINANCE_BILLING_TIME_ZONE = 'Asia/Kolkata' }
$env:FINANCE_DEMO_PREPARER_KEY = [guid]::NewGuid().ToString('N').Substring(0, 12)
$env:FINANCE_DEMO_REVIEWER_KEY = [guid]::NewGuid().ToString('N').Substring(0, 12)
$env:FINANCE_DEMO_OTHER_KEY = [guid]::NewGuid().ToString('N').Substring(0, 12)

Write-Host "Local demo credentials for fictional data"
Write-Host "preparer        $env:FINANCE_DEMO_PREPARER_KEY"
Write-Host "reviewer        $env:FINANCE_DEMO_REVIEWER_KEY"
Write-Host "other-preparer  $env:FINANCE_DEMO_OTHER_KEY"

Push-Location (Split-Path $PSScriptRoot -Parent)
try {
    if (-not $env:FINANCE_DATABASE_URL) {
        $localPasswordFile = '.finance-postgres/password.txt'
        if (-not (Test-Path -LiteralPath $localPasswordFile)) {
            throw 'Set FINANCE_DATABASE_URL to your PostgreSQL connection string before starting.'
        }
        $localPassword = (Get-Content -LiteralPath $localPasswordFile -Raw).Trim()
        $env:FINANCE_DATABASE_URL = "postgresql://finance_local:${localPassword}@127.0.0.1:55432/postgres"
    }
    .\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini upgrade head
    if ($LASTEXITCODE -ne 0) { throw 'Database migration failed.' }
    .\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --no-access-log
} finally {
    Pop-Location
}
