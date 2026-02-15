@echo off
setlocal enabledelayedexpansion

set PORT=8080
set SERVER_URL=http://localhost:%PORT%

if "%1"=="stop" goto stop
if "%1"=="status" goto status
if "%1"=="open" goto open

goto start

:start
echo ========================================
echo   Texas Hold'em Poker Server
echo ========================================
echo.

netstat -ano | findstr ":%PORT% " | findstr LISTENING >nul 2>&1
if %errorlevel%==0 (
    echo [WARN] Port %PORT% is already in use.
    echo [INFO] Run 'server.bat stop' to stop existing server.
    echo.
    goto :eof
)

cd /d "%~dp0"

echo [INFO] Starting server on port %PORT%...
start /b cmd /c "npx http-server -p %PORT% -c-1 --cors -o 2>nul"

timeout /t 2 /nobreak >nul

netstat -ano | findstr ":%PORT% " | findstr LISTENING >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Server running at %SERVER_URL%
    echo.
    echo Commands:
    echo   server.bat        - Start server
    echo   server.bat stop   - Stop server
    echo   server.bat status - Check status
    echo   server.bat open   - Open in browser
    echo.
    start %SERVER_URL%
) else (
    echo [ERROR] Failed to start server.
    echo [INFO] Make sure Node.js and npm are installed.
)

goto :eof

:stop
echo [INFO] Stopping server on port %PORT%...

set KILLED=0
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%PORT% " ^| findstr LISTENING 2^>nul') do (
    taskkill /f /pid %%a >nul 2>&1
    set KILLED=1
)

if !KILLED!==1 (
    echo [OK] Server stopped.
) else (
    echo [INFO] No server running on port %PORT%.
)

goto :eof

:status
echo [INFO] Checking server status on port %PORT%...

netstat -ano | findstr ":%PORT% " | findstr LISTENING >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Server is running at %SERVER_URL%
) else (
    echo [INFO] No server running on port %PORT%.
)

goto :eof

:open
echo [INFO] Opening %SERVER_URL%...
start %SERVER_URL%
goto :eof
