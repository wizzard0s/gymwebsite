@echo off
REM Batch script to check and help install MySQL on Windows

echo =====================================
echo MySQL Installation Helper
echo =====================================
echo.

REM Check common MySQL installation paths
set "found=0"
for %%P in (
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
    "C:\Program Files\MySQL\MySQL Server 5.7\bin\mysql.exe"
    "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe"
) do (
    if exist %%P (
        echo ✅ MySQL found at: %%~P
        %%P --version
        set "found=1"
        goto :success
    )
)

if %found%==0 (
    echo ❌ MySQL CLI not found in standard locations
    echo.
    echo Please download and install MySQL from:
    echo https://dev.mysql.com/downloads/installer/
    echo.
    echo After installation, restart CMD and run:
    echo npm run setup:db
    goto :end
)

:success
echo.
echo ✅ You can now use: mysql -h 102.222.124.10 -u themaatx_dev -p
echo.
echo Next: Open PowerShell and run: npm run setup:db

:end
pause
