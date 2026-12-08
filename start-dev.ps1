# Script khởi động đồng thời Backend và Frontend cho dự án SOMS
$rootPath = $PSScriptRoot

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "      Khởi động dự án SOMS (Backend + Frontend)        " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

Write-Host "`n[1/2] Đang khởi động Backend (.NET Web API - Port 5062)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$rootPath\backend'; dotnet build SOMS.Api\SOMS.Api.csproj /m:1 /nr:false; dotnet run --project SOMS.Api\SOMS.Api.csproj --no-build --launch-profile http"

Start-Sleep -Seconds 3

Write-Host "[2/2] Đang khởi động Frontend (Vite React - Port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$rootPath\frontend'; npm run dev"

Write-Host "`nĐã mở 2 cửa sổ terminal riêng cho Backend và Frontend!" -ForegroundColor Yellow
Write-Host "- Backend Swagger: http://localhost:5062/swagger" -ForegroundColor White
Write-Host "- Frontend Web App: http://localhost:5173" -ForegroundColor White
