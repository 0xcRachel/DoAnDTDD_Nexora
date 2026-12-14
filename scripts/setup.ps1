param([switch]$Demo)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

function Invoke-SetupCommand {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed with exit code $LASTEXITCODE" }
}

Push-Location (Join-Path $root 'apps/api')
try {
    if (-not (Test-Path -LiteralPath '.env')) {
        $envText = Get-Content -LiteralPath '.env.example' -Raw
        $settings = [ordered]@{
            APP_NAME = 'NEXORA'
            APP_URL = 'http://localhost:5173'
            APP_LOCALE = 'vi'
            BROADCAST_CONNECTION = 'reverb'
        }
        foreach ($name in $settings.Keys) { $envText = $envText -replace "(?m)^$name=[^\r\n]*", "$name=$($settings[$name])" }
        $envText | Set-Content -LiteralPath '.env' -Encoding ASCII
        @"

SANCTUM_STATEFUL_DOMAINS=localhost:5173,127.0.0.1:5173
REVERB_APP_ID=nexora
REVERB_APP_KEY=$([guid]::NewGuid().ToString('N'))
REVERB_APP_SECRET=$([guid]::NewGuid().ToString('N'))
REVERB_HOST=127.0.0.1
REVERB_PORT=8080
REVERB_SCHEME=http
REVERB_SERVER_HOST=127.0.0.1
REVERB_SERVER_PORT=8080
"@ | Add-Content -LiteralPath '.env' -Encoding ASCII
    }
    Invoke-SetupCommand 'composer.bat' @('install', '--no-interaction', '--prefer-dist')
    if (Select-String -LiteralPath '.env' -Pattern '^APP_KEY=\s*$' -Quiet) {
        Invoke-SetupCommand 'php.exe' @('artisan', 'key:generate')
    }
    Invoke-SetupCommand 'php.exe' @('artisan', 'migrate', '--force')
    if (-not (Get-Item -LiteralPath 'public/storage' -Force -ErrorAction SilentlyContinue)) {
        Invoke-SetupCommand 'php.exe' @('artisan', 'storage:link')
    }
    if ($Demo) { Invoke-SetupCommand 'php.exe' @('artisan', 'db:seed', '--force') }
} finally { Pop-Location }

Push-Location (Join-Path $root 'apps/web')
try { Invoke-SetupCommand 'npm.cmd' @('ci') }
finally { Pop-Location }
Write-Host 'Setup complete. Run start.bat.'

