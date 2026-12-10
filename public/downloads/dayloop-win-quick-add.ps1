# DayLoop Windows Quick-Add (PowerShell)
# Usage: .\dayloop-win-quick-add.ps1 -Title "Morning Run" -Minutes 30
param(
  [string]$Title,
  [int]$Minutes = 30
)

$ErrorActionPreference = "Stop"
$SupabaseUrl = "https://jpepebrcggascmsmckao.supabase.co"
$AnonKey = "sb_publishable_J0Ee6fDf8PKS-fEh0Qtehg_0839CBcT"
$SessionFile = Join-Path $env:USERPROFILE ".dayloop-session.json"

if (-not (Test-Path $SessionFile)) {
  $Email = Read-Host "DayLoop Email"
  $SecPass = Read-Host "DayLoop Password" -AsSecureString
  $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecPass)
  $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

  $Body = @{ email = $Email; password = $Password } | ConvertTo-Json
  $AuthRes = Invoke-RestMethod -Uri "$SupabaseUrl/auth/v1/token?grant_type=password" -Method Post -Headers @{ apikey = $AnonKey; "Content-Type" = "application/json" } -Body $Body
  $AuthRes | ConvertTo-Json -Depth 5 | Set-Content $SessionFile
}

$Session = Get-Content $SessionFile | ConvertFrom-Json
if (-not $Title) { $Title = Read-Host "Habit Title" }
if (-not $Title) { exit 0 }

$Today = (Get-Date).ToString("yyyy-MM-dd")
$Payload = @{
  user_id = $Session.user.id
  title = $Title
  planned_minutes = $Minutes
  recurrence_type = "once"
  start_date = $Today
  end_date = $Today
} | ConvertTo-Json

Invoke-RestMethod -Uri "$SupabaseUrl/rest/v1/habits" -Method Post -Headers @{
  apikey = $AnonKey
  Authorization = "Bearer $($Session.access_token)"
  "Content-Type" = "application/json"
  Prefer = "return=minimal"
} -Body $Payload

Write-Host "Added '$Title' ($Minutes mins) to DayLoop for $Today!" -ForegroundColor Green
