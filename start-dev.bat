@echo off
title SOMS Development Servers
echo ========================================================
echo           Khoi dong du an SOMS (Backend + Frontend)
echo ========================================================
echo.

echo [1/2] Dang khoi dong Backend (.NET 8 Web API)...
start "SOMS Backend (API)" cmd /k "cd /d %~dp0backend && dotnet build SOMS.Api\SOMS.Api.csproj /m:1 /nr:false && dotnet run --project SOMS.Api\SOMS.Api.csproj --no-build --launch-profile http"

timeout /t 3 /nobreak >nul

echo [2/2] Dang khoi dong Frontend (Vite React)...
start "SOMS Frontend (Vite)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================================
echo  Backend API : http://localhost:5062/swagger
echo  Frontend UI : http://localhost:5173
echo ========================================================
echo.
pause
