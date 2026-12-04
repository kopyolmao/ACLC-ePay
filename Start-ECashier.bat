@echo off
setlocal EnableExtensions EnableDelayedExpansion
title ACLC ePay - Setup and Run
cd /d "%~dp0"

set "ROOT=%~dp0"
set "WEB=%ROOT%Web App"
set "FRONTEND=%WEB%\frontend"
set "BACKEND=%WEB%\backend"
set "FRONTEND_URL=http://localhost:5173"
set "BACKEND_URL=http://localhost:5000"

echo ============================================
echo   ACLC ePay - one-click setup and launch
echo ============================================
echo.

rem If both servers are already running, just open the app.
call :is_frontend_up
if not errorlevel 1 (
  call :is_backend_up
  if not errorlevel 1 (
    echo E-Cashier is already running.
    start "" "%FRONTEND_URL%"
    exit /b 0
  )
)

rem ---- Check prerequisites ----
set "MISSING="
where node >nul 2>&1
if errorlevel 1 (
  set "MISSING=!MISSING! Node.js"
) else (
  for /f "tokens=1 delims=." %%v in ('node -v 2^>nul') do set "NODE_MAJOR=%%v"
  set "NODE_MAJOR=!NODE_MAJOR:v=!"
  if not defined NODE_MAJOR (
    set "MISSING=!MISSING! Node.js"
  ) else (
    if !NODE_MAJOR! LSS 18 set "MISSING=!MISSING! Node.js 18+"
  )
)

where dotnet >nul 2>&1
if errorlevel 1 (
  set "MISSING=!MISSING! .NET 8 SDK"
) else (
  set "DOTNET_OK="
  for /f "tokens=1 delims=." %%v in ('dotnet --list-sdks 2^>nul') do if %%v GEQ 8 set "DOTNET_OK=1"
  if not defined DOTNET_OK set "MISSING=!MISSING! .NET 8 SDK"
)

call :check_sql
if not defined SQL_OK set "MISSING=!MISSING! SQL Server Express"

if defined MISSING (
  echo Missing prerequisites:!MISSING!
  echo.
  choice /C YN /T 15 /D N /M "Install them automatically with winget"
  if errorlevel 2 goto :manual_setup

  where winget >nul 2>&1
  if errorlevel 1 goto :manual_setup

  rem SQL Server Express needs administrator rights.
  net session >nul 2>&1
  if errorlevel 1 (
    echo Requesting administrator rights...
    powershell -NoProfile -Command "try { Start-Process -FilePath '%~f0' -Verb RunAs -ErrorAction Stop } catch { exit 1 }"
    if errorlevel 1 (
      echo Administrator rights were not granted.
      goto :manual_setup
    )
    exit /b 0
  )

  call :install_prereqs
  set "PATH=%ProgramFiles%\nodejs;%ProgramFiles%\dotnet;%PATH%"
  where node >nul 2>&1
  if errorlevel 1 goto :manual_setup
  where dotnet >nul 2>&1
  if errorlevel 1 goto :manual_setup
  call :check_sql
  if not defined SQL_OK (
    echo SQL Server Express was installed but is not running yet.
    net start "MSSQL$SQLEXPRESS" >nul 2>&1
    call :check_sql
  )
  if not defined SQL_OK (
    echo.
    echo SQL Server Express is installed but not responding.
    echo Restart the PC, then run this file again.
    pause
    exit /b 1
  )
)

rem ---- Install app dependencies on first run ----
if not exist "%FRONTEND%\node_modules" (
  echo Installing frontend packages. This is only needed the first time...
  pushd "%FRONTEND%"
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    popd
    echo.
    echo Frontend install failed. Check the internet connection and try again.
    pause
    exit /b 1
  )
  popd
)

if not exist "%BACKEND%\obj\project.assets.json" (
  echo Restoring backend packages...
  pushd "%BACKEND%"
  call dotnet restore
  if errorlevel 1 (
    popd
    echo.
    echo Backend restore failed. Check the internet connection and try again.
    pause
    exit /b 1
  )
  popd
)

rem ---- Start only what is not already running ----
call :is_backend_up
if errorlevel 1 (
  echo Starting backend...
  set "DOTNET_ROLL_FORWARD=Major"
  set "ASPNETCORE_ENVIRONMENT=Development"
  pushd "%BACKEND%"
  start "ACLC ePay - Backend" cmd /k dotnet run --urls http://localhost:5000
  popd
)

call :is_frontend_up
if errorlevel 1 (
  echo Starting frontend...
  pushd "%FRONTEND%"
  start "ACLC ePay - Frontend" cmd /k "npm run dev -- --strictPort"
  popd
)

echo.
echo Waiting for the app to be ready...
call :wait_backend
if errorlevel 1 (
  echo.
  echo Backend did not become ready. Check the backend window for the error.
  echo If the database is missing, make sure SQL Server Express is running.
  pause
  exit /b 1
)

call :wait_frontend
if errorlevel 1 (
  echo.
  echo Frontend did not become ready. Check the frontend window for the error.
  echo If port 5173 is already used by another app, close it and run this file again.
  pause
  exit /b 1
)

start "" "%FRONTEND_URL%"
echo.
echo E-Cashier is running at %FRONTEND_URL%
echo Admin login: admin@ecashier.com / admin123
echo Close the backend and frontend windows to stop the app.
echo.
pause
exit /b 0

:manual_setup
echo.
echo Install these, then run this file again:
echo   Node.js 18+          https://nodejs.org/
echo   .NET 8 SDK           https://dotnet.microsoft.com/download/dotnet/8.0
echo   SQL Server Express   https://www.microsoft.com/sql-server/sql-server-downloads
echo.
echo If you install SQL Server yourself, use the default SQLEXPRESS instance.
echo.
pause
exit /b 1

:install_prereqs
echo Installing Node.js...
winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
echo Installing .NET 8 SDK...
winget install --id Microsoft.DotNet.SDK.8 -e --silent --accept-package-agreements --accept-source-agreements
echo Installing SQL Server Express...
winget install --id Microsoft.SQLServer.2022.Express -e --silent --accept-package-agreements --accept-source-agreements
exit /b 0

:check_sql
set "SQL_OK="
sc query "MSSQL$SQLEXPRESS" >nul 2>&1
if not errorlevel 1 (
  sc query "MSSQL$SQLEXPRESS" | findstr /I "RUNNING" >nul
  if errorlevel 1 (
    net start "MSSQL$SQLEXPRESS" >nul 2>&1
  )
  sc query "MSSQL$SQLEXPRESS" | findstr /I "RUNNING" >nul
  if not errorlevel 1 set "SQL_OK=1"
)
if not defined SQL_OK (
  where sqlcmd >nul 2>&1
  if not errorlevel 1 (
    sqlcmd -S "localhost\SQLEXPRESS" -E -Q "SELECT 1" -b -l 3 >nul 2>&1
    if not errorlevel 1 set "SQL_OK=1"
  )
)
exit /b 0

:is_frontend_up
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%FRONTEND_URL%' -TimeoutSec 5; if ($r.Content -match 'E-Cashier') { exit 0 } } catch {}; exit 1" >nul 2>&1
exit /b %errorlevel%

:is_backend_up
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%BACKEND_URL%/swagger/v1/swagger.json' -TimeoutSec 5; if ($r.Content -match 'E-Cashier API') { exit 0 } } catch {}; exit 1" >nul 2>&1
exit /b %errorlevel%

:wait_backend
for /L %%i in (1,1,60) do (
  call :is_backend_up
  if not errorlevel 1 exit /b 0
  ping -n 2 127.0.0.1 >nul
)
exit /b 1

:wait_frontend
for /L %%i in (1,1,60) do (
  call :is_frontend_up
  if not errorlevel 1 exit /b 0
  ping -n 2 127.0.0.1 >nul
)
exit /b 1

