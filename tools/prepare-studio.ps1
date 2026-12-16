# Return 0 to start Studio, 2 to reuse it, or 1 on error.
$ErrorActionPreference = 'Stop'
$address = 'http://127.0.0.1:3650'
$version = 15

function Get-StudioListener {
    Get-NetTCPConnection -State Listen -LocalPort 3650 -ErrorAction SilentlyContinue |
        Where-Object { $_.LocalAddress -in '127.0.0.1', '0.0.0.0', '::' } |
        Select-Object -ExpandProperty OwningProcess -Unique
}

function Get-StudioState {
    $state = Invoke-RestMethod "$address/api/state?cards=1" -TimeoutSec 15
    if ($state.projects -isnot [array] -or !$state.settings.provider -or !$state.settings.dictionary) {
        throw 'Port 3650 does not appear to belong to Terminal365 Studio. Nothing was closed.'
    }
    return $state
}

$owner = @(Get-StudioListener)
if (!$owner.Count) { exit 0 }
if ($owner.Count -ne 1) { throw 'Multiple apps are listening on port 3650. Nothing was closed.' }
$server = Get-Process -Id $owner[0]
$command = (Get-CimInstance Win32_Process -Filter "ProcessId=$($server.Id)").CommandLine
if ($server.ProcessName -ne 'node' -or $command -notmatch '^(?:"[^"]*node(?:\.exe)?"|\S*node(?:\.exe)?)\s+"?server\.mjs"?(?:\s+--open)?\s*$') {
    throw 'Another app is using port 3650. Nothing was closed.'
}

$state = Get-StudioState
if ($state.studioVersion -ge $version) { exit 2 }
# Older versions have no version endpoint. Match the locally built page as well.
$page = Invoke-WebRequest "$address/" -UseBasicParsing -TimeoutSec 10
$localPage = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '..\dist\index.html'))
if ($page.Content -cne $localPage -or $localPage -notmatch '<title>Terminal365') {
    throw 'The running server does not match this Studio installation. Nothing was closed.'
}

$waiting = $false
while ($true) {
    if ($server.HasExited) { exit 0 }
    $state = Get-StudioState
    if ($state.studioVersion -ge $version) { exit 2 }
    if (!$state.busy -and !$state.studioWorking) { break }
    if (!$waiting) { Write-Host 'Waiting for Studio to finish its current work before updating...' }
    $waiting = $true
    Start-Sleep -Seconds 3
}
if ($server.HasExited) { exit 0 }
Write-Host 'Restarting the older Studio server...'
Stop-Process -InputObject $server -ErrorAction Stop
if (!$server.WaitForExit(10000)) { throw 'Studio did not finish closing.' }
exit 0
