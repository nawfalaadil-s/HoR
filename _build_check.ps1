$ErrorActionPreference = "Continue"

Write-Output "=== FRONTEND TSC ==="
Set-Location "d:\W\HoR\House of Ravana\frontend"
Write-Output "PWD: $(Get-Location)"
& npx tsc --noEmit 2>&1
Write-Output "TSC EXIT: $LASTEXITCODE"

Write-Output ""
Write-Output "=== FRONTEND VITE BUILD ==="
Set-Location "d:\W\HoR\House of Ravana\frontend"
Write-Output "PWD: $(Get-Location)"
& npx vite build 2>&1
Write-Output "VITE EXIT: $LASTEXITCODE"

Write-Output ""
Write-Output "=== BACKEND DJANGO CHECK ==="
Set-Location "d:\W\HoR\House of Ravana\backend"
Write-Output "PWD: $(Get-Location)"
& python3 manage.py check 2>&1
Write-Output "DJANGO EXIT: $LASTEXITCODE"

Write-Output ""
Write-Output "=== DONE ==="
