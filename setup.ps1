# Setup for Windows (macOS / Linux: bash setup.sh).
#   powershell -ExecutionPolicy Bypass -File path\to\<skill>\setup.ps1 [-Gpu]
# Run it from the folder you work in: .venv goes there, never into the skill.
param([switch]$Gpu)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$py = $null
foreach ($c in @('python', 'py', 'python3')) {
    if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { continue }
    & $c -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>$null
    if ($LASTEXITCODE -eq 0) { $py = $c; break }
}
if (-not $py) { throw 'Python 3.10+ is required: winget install Python.Python.3.12' }
$a = @("$here\scripts\setup_env.py")
if ($Gpu) { $a += '--gpu' }
& $py @a
