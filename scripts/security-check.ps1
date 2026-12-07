# Storelo - automated security / API smoke checks
# Run from the project root while `npm run dev` is running:
#   powershell -ExecutionPolicy Bypass -File scripts/security-check.ps1
#
# Optional (for S-04): paste a customer_token value from DevTools > Application > Cookies
#   powershell -ExecutionPolicy Bypass -File scripts/security-check.ps1 -CustomerToken "<value>"
#
# Nothing is created, edited or deleted by this script. It only logs in/out and reads.

param(
  [string]$BaseUrl = "http://localhost:3000",
  [string]$CustomerToken = "",
  [string]$AdminEmail = "admin@storelo.com",
[string]$AdminPassword = ""
)

$script:Results = @()
if (-not $AdminPassword) {
  $AdminPassword = Read-Host "Admin password"
}

function CurlStatus {
  param(
    [string]$Method,
    [string]$Url,
    [string]$Cookie = "",
    [string]$Body = ""
  )

  $curlArgs = @("-s", "-o", "NUL", "-w", "%{http_code}", "-X", $Method, "--max-time", "20")
  if ($Cookie) { $curlArgs += @("-H", "Cookie: $Cookie") }
  if ($Body) {
    $curlArgs += @("-H", "Content-Type: application/json", "-d", $Body)
  }
  $curlArgs += $Url

  $raw = & curl.exe @curlArgs
  if (-not $raw) { return 0 }
  return [int]$raw
}

function Invoke-Login {
  param([string]$Email, [string]$Password)

  try {
    $response = Invoke-WebRequest -Uri "$BaseUrl/api/auth/login" -Method Post `
      -ContentType "application/json" `
      -Body (@{ email = $Email; password = $Password } | ConvertTo-Json) `
      -UseBasicParsing -TimeoutSec 20

    return @{
      Status  = [int]$response.StatusCode
      Cookies = ($response.Headers["Set-Cookie"] -join "; ")
    }
  } catch {
    $code = 0
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    return @{ Status = $code; Cookies = "" }
  }
}

function Add-Result {
  param(
    [string]$Id,
    [string]$Name,
    [string]$Expected,
    [string]$Actual,
    [bool]$Pass,
    [string]$Note = ""
  )

  $script:Results += [pscustomobject]@{
    Id       = $Id
    Name     = $Name
    Expected = $Expected
    Actual   = $Actual
    Pass     = $Pass
    Note     = $Note
  }

  $color = if ($Pass) { "Green" } else { "Red" }
  $tag = if ($Pass) { "PASS" } else { "FAIL" }
  Write-Host ("[{0}] {1,-5} {2}" -f $tag, $Id, $Name) -ForegroundColor $color
  Write-Host ("        expected: {0}" -f $Expected)
  Write-Host ("        actual  : {0}" -f $Actual)
  if ($Note) { Write-Host ("        note    : {0}" -f $Note) -ForegroundColor DarkYellow }
}

Write-Host ""
Write-Host "Storelo security check" -ForegroundColor Cyan
Write-Host ("Base URL: {0}" -f $BaseUrl)
Write-Host "----------------------------------------"

# 0) Server reachable?
$health = CurlStatus -Method "GET" -Url "$BaseUrl/api/products"
if ($health -ne 200) {
  Write-Host ("Server not reachable at {0} (status {1})." -f $BaseUrl, $health) -ForegroundColor Red
  Write-Host "Start it first:  npm run dev" -ForegroundColor Yellow
  exit 2
}

# S-01: admin page without login -> redirect to /login
$s1 = & curl.exe -s -o NUL -w "%{http_code}|%{redirect_url}" --max-time 20 "$BaseUrl/admin"
$s1Status, $s1Redirect = ($s1 -split "\|", 2)
$s1Pass = ([int]$s1Status -eq 307 -or [int]$s1Status -eq 302) -and $s1Redirect -match "/login"
Add-Result "S-01" "Admin page without login" "307/302 redirect to /login" ("{0} -> {1}" -f $s1Status, $s1Redirect) $s1Pass

# S-02 / A-01: admin API without cookie -> 401
$s2 = CurlStatus -Method "GET" -Url "$BaseUrl/api/admin/orders"
Add-Result "S-02" "Admin API without cookie (also A-01)" "401" "$s2" ($s2 -eq 401)

# A-03: wrong password -> 401
$wrongLogin = Invoke-Login -Email $AdminEmail -Password "definitely-wrong-password"
$a3 = $wrongLogin.Status
Add-Result "A-03" "Login with wrong password" "401" "$a3" ($a3 -eq 401)

# A-02: valid login -> 200 + Set-Cookie
$goodLogin = Invoke-Login -Email $AdminEmail -Password $AdminPassword
$loginStatus = $goodLogin.Status
$setCookieLine = $goodLogin.Cookies
$adminToken = ""
if ($setCookieLine -match "admin_token=([^;]+)") { $adminToken = $Matches[1] }

$a2Pass = ($loginStatus -eq 200) -and $adminToken.Length -gt 50
Add-Result "A-02" "Login with valid credentials" "200 + admin_token cookie" ("{0}, token length {1}" -f $loginStatus, $adminToken.Length) $a2Pass
if (-not $a2Pass) {
  Write-Host "Login failed - check admin account (node scripts/create-admin.mjs) and password." -ForegroundColor Yellow
}

# Sanity: the captured token really works
if ($adminToken) {
  $withCookie = CurlStatus -Method "GET" -Url "$BaseUrl/api/admin/orders" -Cookie "admin_token=$adminToken"
  Write-Host ("        (sanity) GET /api/admin/orders with token -> {0}" -f $withCookie) -ForegroundColor DarkGray
}

# S-06: cookie flags
$httpOnly = $false
$sameSite = ""
$path = ""
if ($setCookieLine) {
  $httpOnly = $setCookieLine -match "(?i)httponly"
  if ($setCookieLine -match "(?i)samesite=([^;]+)") { $sameSite = $Matches[1].Trim() }
  if ($setCookieLine -match "(?i)path=([^;]+)") { $path = $Matches[1].Trim() }
}
$s6Pass = $httpOnly -and ($sameSite -eq "Lax") -and ($path -eq "/")
Add-Result "S-06" "Auth cookie flags" "HttpOnly; SameSite=Lax; Path=/" ("HttpOnly={0}; SameSite={1}; Path={2}" -f $httpOnly, $sameSite, $path) $s6Pass "HttpOnly is the real test; JS check is manual (see doc)."

# S-04: customer token on admin API -> 401
if ($CustomerToken) {
  $s4a = CurlStatus -Method "GET" -Url "$BaseUrl/api/admin/orders" -Cookie "admin_token=$CustomerToken"
  $s4b = CurlStatus -Method "GET" -Url "$BaseUrl/api/admin/orders" -Cookie "customer_token=$CustomerToken"
  $s4Pass = ($s4a -eq 401) -and ($s4b -eq 401)
  Add-Result "S-04" "Customer cookie on admin API" "401 with both cookie names" ("admin_token=<customer>: {0}; customer_token=<customer>: {1}" -f $s4a, $s4b) $s4Pass
} else {
  Write-Host "[SKIP] S-04  Customer cookie on admin API - pass -CustomerToken to test this." -ForegroundColor DarkGray
  Write-Host "        Get it: sign in as customer > DevTools > Application > Cookies > customer_token" -ForegroundColor DarkGray
}

# S-03: replay an old admin token after logout -> should be rejected
if ($adminToken) {
  $logoutStatus = CurlStatus -Method "POST" -Url "$BaseUrl/api/auth/logout" -Cookie "admin_token=$adminToken"
  $replay = CurlStatus -Method "GET" -Url "$BaseUrl/api/admin/orders" -Cookie "admin_token=$adminToken"
  $s3Pass = ($replay -eq 401)
  $note = "Logout only clears the browser cookie; the JWT stays valid until expiry unless the server checks a token version."
  Add-Result "S-03" "Session after logout (API replay)" "401 after logout" ("logout {0}, replay {1}" -f $logoutStatus, $replay) $s3Pass $note
}

# Summary
Write-Host ""
Write-Host "----------------------------------------"
$passed = @($script:Results | Where-Object Pass).Count
$failed = @($script:Results | Where-Object { -not $_.Pass }).Count
Write-Host ("Summary: {0} passed, {1} failed, {2} skipped" -f $passed, $failed, $(if ($CustomerToken) { 0 } else { 1 })) -ForegroundColor Cyan
Write-Host ""
Write-Host "Copy each line into docs/TEST-PLAN.md Section 8 / 11:" -ForegroundColor Gray
foreach ($r in $script:Results) {
  $mark = if ($r.Pass) { "Pass" } else { "Fail" }
  Write-Host ("  {0}  {1}  ({2})" -f $r.Id, $mark, $r.Actual)
}
Write-Host ""

if ($failed -gt 0) { exit 1 } else { exit 0 }
