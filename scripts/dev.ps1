$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'runtime.ps1')
$api = Join-Path $RuntimeRoot 'apps/api'
$web = Join-Path $RuntimeRoot 'apps/web'
$php = (Get-Command php.exe).Source
$node = (Get-Command node.exe).Source
$remix = Join-Path $web 'node_modules/@remix-run/dev/dist/cli.js'
if (-not (Test-Path -LiteralPath $remix) -or -not (Test-Path -LiteralPath (Join-Path $api 'vendor/autoload.php'))) {
    throw 'Run setup.bat first.'
}

New-Item -ItemType Directory -Path $RuntimeLogs -Force | Out-Null
Remove-NexoraStaleTemp
$lockPath = Join-Path $RuntimeLogs 'runtime.lock'

# Check for a live stack before touching the lock, so a second `start.bat` just
# reports the running URL instead of failing on a lock it can never acquire.
$existing = Read-NexoraState
$reclaimed = $false
if ($existing) {
    $live = Find-RecordedProcess $existing.Parent
    if ($live) {
        Write-Host "NEXORA dang chay: http://localhost:5173  (PID $($live.Id))"
        Write-Host 'Dung stop.bat de tat truoc khi khoi dong lai.'
        exit 0
    }
    Write-Host 'Lan chay truoc da dung dot ngot. Dang don dep...'
    Clear-NexoraRuntime $existing
    $reclaimed = $true
}

try {
    $lock = [System.IO.File]::Open($lockPath, 'OpenOrCreate', 'ReadWrite', 'None')
} catch [System.IO.IOException] {
    Write-Host 'NEXORA dang chay: http://localhost:5173'
    Write-Host 'Dung stop.bat de tat truoc khi khoi dong lai.'
    exit 0
}
$state = $null
$services = @()
$failed = $false

function Write-NexoraState {
    $temp = "$RuntimeState.$PID.tmp"
    $state | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $temp -Encoding UTF8
    if (Test-Path -LiteralPath $RuntimeState) { [System.IO.File]::Replace($temp, $RuntimeState, "$temp.bak"); Remove-Item -LiteralPath "$temp.bak" -Force }
    else { [System.IO.File]::Move($temp, $RuntimeState) }
}

function Start-NexoraService {
    param([string]$Name, [string]$Exe, [string]$Arguments, [string]$Directory)
    $out = Join-Path $RuntimeLogs "$Name.out.log"
    $err = Join-Path $RuntimeLogs "$Name.err.log"
    $process = Start-Process -FilePath $Exe -ArgumentList $Arguments -WorkingDirectory $Directory -PassThru `
        -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
    $state.Services += Get-ProcessRecord $process
    Write-NexoraState
    $readers = foreach ($log in @($out, $err)) {
        $stream = [System.IO.File]::Open($log, 'Open', 'Read', 'ReadWrite')
        [System.IO.StreamReader]::new($stream)
    }
    [pscustomobject]@{ Name = $Name; Process = $process; Readers = $readers }
}

try {
    try { Wait-NexoraPortsFree -Seconds 0 }
    catch {
        # A crashed run can leave an orphan holding a port while runtime.json is
        # gone. Only reclaim when this launcher knows the ports were ours.
        if (-not $reclaimed) { throw }
        Stop-NexoraPortOwner | Out-Null
        Wait-NexoraPortsFree -Seconds 5
    }
    $state = @{ Run = [guid]::NewGuid().ToString(); Parent = Get-ProcessRecord (Get-Process -Id $PID); Services = @() }
    Write-NexoraState
    $watchdogPath = Join-Path $PSScriptRoot 'watchdog.ps1'
    Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -WindowStyle Hidden `
        -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$watchdogPath`" -Run $($state.Run)"
    $services += Start-NexoraService 'api' $php 'artisan serve --host=127.0.0.1 --port=8000 --tries=1 --no-reload' $api
    $services += Start-NexoraService 'reverb' $php 'artisan reverb:start --host=127.0.0.1 --port=8080' $api
    $services += Start-NexoraService 'queue' $php 'artisan queue:work --sleep=1 --tries=3' $api
    $services += Start-NexoraService 'web' $node "`"$remix`" vite:dev --host localhost --port 5173 --strictPort" $web

    Write-Host 'NEXORA http://localhost:5173  |  Ctrl+C to stop'
    while ($true) {
        foreach ($service in $services) {
            foreach ($reader in $service.Readers) {
                for ($lineCount = 0; $lineCount -lt 100 -and -not $reader.EndOfStream; $lineCount++) {
                    Write-Host "[$($service.Name)] $($reader.ReadLine())"
                }
            }
            if ($service.Process.HasExited) { throw "$($service.Name) exited ($($service.Process.ExitCode))." }
        }
        Start-Sleep -Milliseconds 250
    }
} catch {
    $message = $_.Exception.Message
    if ($message -like 'Ports occupied*') {
        [Console]::Error.WriteLine('Cong 8000/8080/5173 dang bi tien trinh khac chiem.')
        [Console]::Error.WriteLine($message)
        [Console]::Error.WriteLine('Dong tien trinh do, hoac chay stop.bat, roi mo lai start.bat.')
    } else {
        [Console]::Error.WriteLine($message)
    }
    $failed = $true
} finally {
    try {
        foreach ($service in $services) { foreach ($reader in $service.Readers) { $reader.Dispose() } }
        if ($state) {
            Clear-NexoraRuntime $state
            Wait-NexoraPortsFree
            Write-Host 'Stopped. Ports 8000, 8080, 5173 are free.'
        }
    } finally { $lock.Dispose() }
}
if ($failed) { exit 1 }
