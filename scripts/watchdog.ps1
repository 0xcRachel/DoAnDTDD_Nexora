param([string]$Run, [switch]$Stop)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'runtime.ps1')
$state = Read-NexoraState

if ($Stop) {
    if ($state) {
        $parent = Find-RecordedProcess $state.Parent
        if ($parent) {
            Stop-Process -Id $parent.Id -Force -ErrorAction SilentlyContinue
            $parent.WaitForExit(5000) | Out-Null
        }
        $latest = Read-NexoraState
        if ($latest -and $latest.Run -eq $state.Run) { Clear-NexoraRuntime $latest }
    }
    Remove-NexoraStaleTemp
    # Reclaim the ports directly when nothing was recorded, or when something
    # recorded-but-orphaned still holds them.
    try { Wait-NexoraPortsFree -Seconds 3 }
    catch {
        Stop-NexoraPortOwner | Out-Null
        try { Wait-NexoraPortsFree }
        catch {
            Add-Content -LiteralPath (Join-Path $RuntimeLogs 'watchdog.log') -Value $_.Exception.Message
            [Console]::Error.WriteLine($_.Exception.Message)
            exit 1
        }
    }
    Write-Host 'Stopped. Ports 8000, 8080, 5173 are free.'
    exit 0
}

while ($state -and $state.Run -eq $Run) {
    if (-not (Find-RecordedProcess $state.Parent)) {
        Clear-NexoraRuntime $state
        try { Wait-NexoraPortsFree }
        catch { Add-Content -LiteralPath (Join-Path $RuntimeLogs 'watchdog.log') -Value $_.Exception.Message }
        break
    }
    Start-Sleep -Milliseconds 350
    $state = Read-NexoraState
}
