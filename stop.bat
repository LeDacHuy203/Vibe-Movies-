@echo off
setlocal EnableExtensions
chcp 65001 >nul
title VibeMovies — Dừng ứng dụng

cd /d "%~dp0"

set "NO_PAUSE=0"
for %%A in (%*) do (
    if /I "%%~A"=="--no-pause" set "NO_PAUSE=1"
)

echo ============================================================
echo   VibeMovies — Dừng container Docker Compose
echo ============================================================
echo.

where docker >nul 2>&1
if %errorlevel% neq 0 (
    echo [X] Không tìm thấy lệnh docker trên máy.
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

docker compose down
if %errorlevel% neq 0 (
    echo.
    echo [X] Không thể dừng container ^(có thể Docker Desktop chưa bật^).
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

echo.
echo [OK] Đã dừng ứng dụng VibeMovies thành công!
echo.
if "%NO_PAUSE%"=="0" pause
exit /b 0
