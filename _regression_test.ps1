$base = "http://localhost:8080"
$routes = @(
    "/",
    "/landing",
    "/login",
    "/forgot-password",
    "/admin/login",
    "/about",
    "/help",
    "/terms",
    "/privacy-policy",
    "/report"
)

Write-Host "=== REGRESSION TEST - STATUS CODE CHECK ===" -ForegroundColor Cyan
Write-Host ""

foreach ($route in $routes) {
    try {
        $r = Invoke-WebRequest -Uri ($base + $route) -UseBasicParsing -TimeoutSec 10
        $status = $r.StatusCode
        if ($status -eq 200) {
            Write-Host ("[PASS] " + $route + " -> " + $status) -ForegroundColor Green
        } else {
            Write-Host ("[WARN] " + $route + " -> " + $status) -ForegroundColor Yellow
        }
    } catch {
        Write-Host ("[FAIL] " + $route + " -> " + $_.Exception.Message) -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "=== DONE ===" -ForegroundColor Cyan