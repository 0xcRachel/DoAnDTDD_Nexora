$RuntimeRoot = Split-Path -Parent $PSScriptRoot
$RuntimeLogs = Join-Path $RuntimeRoot 'logs'
$RuntimeState = Join-Path $RuntimeLogs 'runtime.json'
$RuntimePorts = @(8000, 8080, 5173)

function Wait-NexoraPortsFree {
    param([int]$Seconds = 10)
    $deadline = [DateTime]::UtcNow.AddSeconds($Seconds)
    do {
        $listeners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
            Where-Object { $_.LocalPort -in $RuntimePorts })
        if ($listeners.Count -eq 0) { return }
        if ([DateTime]::UtcNow -lt $deadline) { Start-Sleep -Milliseconds 250 }
    } while ([DateTime]::UtcNow -lt $deadline)
    $summary = ($listeners | ForEach-Object { "$($_.LocalPort) (PID $($_.OwningProcess))" }) -join ', '
    throw "Ports occupied: $summary"
}

function Get-ProcessRecord {
    param([System.Diagnostics.Process]$Process)
    @{ Id = $Process.Id; Started = $Process.StartTime.ToUniversalTime().Ticks.ToString() }
}

function Stop-NexoraTree {
    # taskkill writes "process not found" to stderr on an already-dead pid, and
    # with $ErrorActionPreference = 'Stop' PowerShell turns that noise into a
    # terminating error. Run it through cmd so the message goes to nul and only
    # the exit code survives.
    param([int]$Id)
    if (-not $Id -or $Id -eq $PID) { return }
    & cmd.exe /c "taskkill /PID $Id /T /F >nul 2>&1" | Out-Null
}

function Find-RecordedProcess {
    param($Record)
    if (-not $Record) { return }
    $process = Get-Process -Id $Record.Id -ErrorAction SilentlyContinue
    if ($process -and $process.StartTime.ToUniversalTime().Ticks.ToString() -eq $Record.Started) { $process }
}

function Read-NexoraState {
    if (-not (Test-Path -LiteralPath $RuntimeState)) { return $null }
    try {
        Get-Content -LiteralPath $RuntimeState -Raw | ConvertFrom-Json -ErrorAction Stop
    } catch {
        # A half-written or truncated runtime.json must never wedge the launcher:
        # forget it and let the caller rebuild state from the live ports.
        Remove-Item -LiteralPath $RuntimeState -Force -ErrorAction SilentlyContinue
        return $null
    }
}

function Remove-NexoraStaleTemp {
    # A killed writer can leave `runtime.json.<pid>.tmp` behind. Only remove the
    # ones whose writer is gone, so a concurrent launcher is never disturbed.
    Get-ChildItem -LiteralPath $RuntimeLogs -Filter 'runtime.json.*.tmp' -ErrorAction SilentlyContinue |
        ForEach-Object {
            $owner = 0
            if ($_.Name -match '^runtime\.json\.(\d+)\.tmp$') { $owner = [int]$Matches[1] }
            if ($owner -gt 0 -and (Get-Process -Id $owner -ErrorAction SilentlyContinue)) { return }
            Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue
        }
}

function Stop-NexoraPortOwner {
    # Last-resort stop for when runtime.json is missing or corrupt: reclaim the
    # three ports from whatever still holds them.
    $owners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
        Where-Object { $_.LocalPort -in $RuntimePorts } |
        Select-Object -ExpandProperty OwningProcess -Unique)
    foreach ($owner in $owners) {
        Stop-NexoraTree $owner
    }
    return $owners.Count
}

function Clear-NexoraRuntime {
    param($State)
    if (-not $State) { return }
    foreach ($service in $State.Services) {
        if (Find-RecordedProcess $service) {
            Stop-NexoraTree $service.Id
        }
    }
    $current = Read-NexoraState
    if ($current -and $current.Run -eq $State.Run) {
        Remove-Item -LiteralPath $RuntimeState -Force -ErrorAction SilentlyContinue
    }
}
