param(
    [switch]$SkipClaude,
    [switch]$NoRegister,
    [switch]$NoOpen,
    [switch]$NoStart
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    Write-Error 'Install Node.js 24 from https://nodejs.org/en/download and reopen Terminal.'
    exit 1
}
if (-not (Get-Command git.exe -ErrorAction SilentlyContinue)) {
    Write-Error 'Install Git for Windows from https://git-scm.com/downloads/win and reopen Terminal.'
    exit 1
}
$setupArgs = @()
if ($SkipClaude) { $setupArgs += '--skip-claude' }
if ($NoRegister) { $setupArgs += '--no-register' }
if ($NoOpen) { $setupArgs += '--no-open' }
if ($NoStart) { $setupArgs += '--no-start' }
Push-Location $PSScriptRoot
try {
    & node.exe (Join-Path $PSScriptRoot 'scripts/setup-team.mjs') @setupArgs
    $setupExitCode = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $setupExitCode
