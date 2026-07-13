$base = "http://localhost:8080"

# ALL routes including public and protected (protected will redirect to login)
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
    "/report",
    "/auth",
    "/signup",
    "/admin",
    "/dashboard",
    "/home",
    "/sanctuary",
    "/explore",
    "/notifications",
    "/messages",
    "/cassie",
    "/cassie-guide",
    "/journey",
    "/relationships",
    "/creations",
    "/kingdom",
    "/guilds",
    "/impact",
    "/time-well-spent",
    "/community-council",
    "/contribution-economy",
    "/music",
    "/create",
    "/profile",
    "/friends",
    "/friend-requests",
    "/groups",
    "/events",
    "/invite",
    "/my-creations",
    "/drafts",
    "/saved",
    "/liked",
    "/bookmarks",
    "/albums",
    "/games",
    "/achievements",
    "/leaderboards",
    "/activity",
    "/recent",
    "/settings",
    "/settings/profile",
    "/language",
    "/privacy",
    "/security",
    "/accessibility",
    "/theme",
    "/search",
    "/kingdom/sanctuary-gate",
    "/kingdom/great-hall",
    "/kingdom/guild-district",
    "/kingdom/creation-forge",
    "/kingdom/journey-garden",
    "/kingdom/cassies-library",
    "/kingdom/quest-grounds",
    "/kingdom/celebration-square",
    "/this-does-not-exist"
)

Write-Host "=== FULL REGRESSION - HTTP STATUS CHECK ===" -ForegroundColor Cyan
Write-Host "Total routes: $($routes.Length)" -ForegroundColor Cyan
$pass = 0
$fail = 0
$redirect = @()
foreach ($route in $routes) {
    try {
        $r = Invoke-WebRequest -Uri ($base + $route) -UseBasicParsing -TimeoutSec 10 -MaximumRedirection 0 -ErrorAction SilentlyContinue
        $status = $r.StatusCode
        if ($status -eq 200) {
            Write-Host ("[PASS] " + $route + " -> " + $status) -ForegroundColor Green
            $pass++
        } elseif ($status -eq 302 -or $status -eq 301 -or $status -eq 307 -or $status -eq 308) {
            $loc = $r.Headers["Location"]
            Write-Host ("[REDIR] " + $route + " -> " + $status + " -> " + $loc) -ForegroundColor Yellow
            $redirect += $route
            $pass++
        } elseif ($status -eq 404) {
            Write-Host ("[404 - CHECK] " + $route) -ForegroundColor Magenta
            $fail++
        } else {
            Write-Host ("[WARN] " + $route + " -> " + $status) -ForegroundColor Yellow
            $pass++
        }
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        if ($statusCode -eq 302 -or $statusCode -eq 301 -or $statusCode -eq 307 -or $statusCode -eq 308) {
            Write-Host ("[REDIR] " + $route + " -> " + $statusCode + " (caught)") -ForegroundColor Yellow
            $redirect += $route
            $pass++
        } elseif ($statusCode -eq 404) {
            Write-Host ("[404 - CHECK] " + $route) -ForegroundColor Magenta
            $fail++
        } else {
            Write-Host ("[ERR] " + $route + " -> " + $statusCode.ToString() + " | " + $_.Exception.Message) -ForegroundColor Red
            $fail++
        }
    }
}

Write-Host ""
$total = $pass + $fail
Write-Host ("RESULTS: $pass passed, $fail failed out of $total") -ForegroundColor Cyan
if ($fail -eq 0) { Write-Host "ALL ROUTES OK" -ForegroundColor Green } else { Write-Host "FAILURES DETECTED" -ForegroundColor Red }

Write-Host ""
Write-Host "=== CHECKING HTML CONTENT FOR ERRORS ===" -ForegroundColor Cyan
try {
    $r = Invoke-WebRequest -Uri $base -UseBasicParsing -TimeoutSec 10
    $body = $r.Content
    if ($body -match "error|Error|ERROR|Uncaught|uncaught|SyntaxError|TypeError|ReferenceError") {
        Write-Host "[WARN] Potential errors found in HTML output" -ForegroundColor Yellow
    } else {
        Write-Host "[PASS] No obvious error strings in HTML" -ForegroundColor Green
    }
} catch {
    Write-Host "[FAIL] Could not fetch page for content check" -ForegroundColor Red
}