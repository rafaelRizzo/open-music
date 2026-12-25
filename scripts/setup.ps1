# Opcional: biblioteca num S3 em vez da pasta local.
# Gera os segredos (uma vez), grava o config do app e sobe o Alarik no Kiri.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$envFile = Join-Path $root 'deploy/.env'

function New-Secret([int]$bytes) {
    $b = New-Object byte[] $bytes
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
    -join ($b | ForEach-Object { $_.ToString('x2') })
}

if (-not (Test-Path $envFile)) {
    @(
        "ADMIN_PASSWORD=$(New-Secret 16)"
        "JWT=$(New-Secret 48)"
        "S3_ACCESS_KEY=om$(New-Secret 9)"
        "S3_SECRET_KEY=$(New-Secret 32)"
    ) | Set-Content $envFile -Encoding ascii
}

$vars = @{}
Get-Content $envFile | ForEach-Object { $k, $v = $_ -split '=', 2; $vars[$k] = $v }

$dir = Join-Path $env:APPDATA 'open-music'
New-Item -ItemType Directory -Force $dir | Out-Null
$json = @{ endpoint = 'localhost:8090'; accessKey = $vars.S3_ACCESS_KEY; secretKey = $vars.S3_SECRET_KEY; bucket = 'music' } | ConvertTo-Json
# sem BOM: o JSON do Go não aceita
[IO.File]::WriteAllText((Join-Path $dir 'config.json'), $json)

kiri engine start
kiri compose -f (Join-Path $root 'deploy/docker-compose.yml') up -d
