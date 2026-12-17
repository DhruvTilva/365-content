# Simulate the listener and process. No real server is contacted or stopped.
$ErrorActionPreference = 'Stop'
function Get-NetTCPConnection {
    if ($case -ne 'absent') { [pscustomobject]@{LocalAddress='127.0.0.1'; OwningProcess=42} }
}
function Get-Process {
    $fake = [pscustomobject]@{Id=42; ProcessName='node'; HasExited=$false}
    Add-Member -InputObject $fake -MemberType ScriptMethod -Name WaitForExit -Value { $true }
    return $fake
}
function Get-CimInstance {
    $command = if ($case -eq 'other') { 'node another.mjs' } else { '"C:\Program Files\nodejs\node.exe" server.mjs --open' }
    [pscustomobject]@{CommandLine=$command}
}
function Invoke-RestMethod {
    $current = if ($case -eq 'current') { 27 } else { $null }
    [pscustomobject]@{
        settings=@{provider='Codex'; dictionary=@{}}
        projects=@()
        studioVersion=$current
        busy=($case -eq 'busy' -and !$calls.waited)
        studioWorking=($case -eq 'preview' -and !$calls.waited)
    }
}
function Invoke-WebRequest {
    $html = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '..\dist\index.html'))
    if ($case -eq 'mismatch') { $html = 'Different server' }
    [pscustomobject]@{Content=$html}
}
function Start-Sleep {
    if ($calls.waited) { throw 'Unexpected repeated wait' }
    $calls.waited = $true
}
function Stop-Process {
    param($InputObject)
    if ($InputObject.Id -ne 42 -or ($case -in 'busy','preview' -and !$calls.waited)) {
        throw 'Unsafe stop'
    }
    $calls.stopped = $true
}
foreach ($case in 'absent','other','mismatch','busy','preview','idle','current') {
    $calls = @{stopped=$false}
    $calls.waited = $false
    $failed = $false
    try {
        & "$PSScriptRoot\..\tools\prepare-studio.ps1"
    } catch {
        if ($_.Exception.Message -notlike '*Nothing was closed.*') { throw }
        $failed = $true
    }
    if ($failed -ne ($case -in 'other','mismatch') -or
        $calls.stopped -ne ($case -in 'busy','preview','idle') -or
        $calls.waited -ne ($case -in 'busy','preview') -or
        (!$failed -and ($LASTEXITCODE -eq 2) -ne ($case -eq 'current'))) {
        throw "Launcher failed case $case"
    }
    Write-Host "Passed $case"
}
exit 0
