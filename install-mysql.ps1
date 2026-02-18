# PowerShell script to install MySQL on Windows
# Run as Administrator

param(
    [switch]$AutoInstall = $false
)

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "MySQL Installation Helper" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check if MySQL is already installed
$mysqlPath = @(
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
    "C:\Program Files\MySQL\MySQL Server 5.7\bin\mysql.exe",
    "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($mysqlPath) {
    Write-Host "✅ MySQL is installed at: $mysqlPath" -ForegroundColor Green
    & $mysqlPath --version
    Write-Host ""
    Write-Host "✅ You can now use: mysql -h 102.222.124.10 -u themaatx_dev -p" -ForegroundColor Green
    exit 0
}

Write-Host "❌ MySQL CLI not found in standard locations" -ForegroundColor Red
Write-Host ""
Write-Host "Installation options:" -ForegroundColor Yellow
Write-Host "1. Download MySQL Installer from:"
Write-Host "   https://dev.mysql.com/downloads/installer/" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Or install via Chocolatey (if installed):"
Write-Host "   choco install mysql -y" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. Or run this script as Administrator:" -ForegroundColor Yellow
Write-Host "   & 'powershell -ExecutionPolicy Bypass -File install-mysql.ps1 -AutoInstall'" -ForegroundColor Cyan
Write-Host ""

# Check if Chocolatey is installed
$chocoPath = Get-Command choco -ErrorAction SilentlyContinue

if ($chocoPath -and $AutoInstall) {
    Write-Host "🔄 Installing MySQL via Chocolatey..." -ForegroundColor Yellow
    choco install mysql -y
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ MySQL installed successfully!" -ForegroundColor Green
    } else {
        Write-Host "❌ Installation failed" -ForegroundColor Red
    }
} elseif ($AutoInstall -and -not $chocoPath) {
    Write-Host "⚠️  Chocolatey not found. Please install MySQL manually:" -ForegroundColor Yellow
    Write-Host "   https://dev.mysql.com/downloads/installer/" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "After installation, run: npm run setup:db" -ForegroundColor Yellow
