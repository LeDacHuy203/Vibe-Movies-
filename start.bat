@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title VibeMovies — Khởi chạy ứng dụng bằng Docker

cd /d "%~dp0"

set "NO_PAUSE=0"
set "NO_OPEN=0"
for %%A in (%*) do (
    if /I "%%~A"=="--no-pause" set "NO_PAUSE=1"
    if /I "%%~A"=="--no-open" set "NO_OPEN=1"
)

echo ============================================================
echo   VibeMovies — One-Click Launcher (Docker Compose)
echo ============================================================
echo.

REM ------------------------------------------------------------
REM 1. Kiểm tra Docker Desktop và Docker CLI
REM ------------------------------------------------------------
echo [1/5] Đang kiểm tra Docker Desktop trên máy tính...

set "DOCKER_DESKTOP_EXE="
set "DOCKER_CMD="

for %%P in (
    "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
    "%LocalAppData%\Programs\DockerDesktop\Docker Desktop.exe"
    "%LocalAppData%\Docker\Docker Desktop.exe"
) do (
    if not defined DOCKER_DESKTOP_EXE (
        if exist "%%~P" set "DOCKER_DESKTOP_EXE=%%~P"
    )
)

for /f "delims=" %%D in ('where docker 2^>nul') do (
    if not defined DOCKER_CMD set "DOCKER_CMD=%%D"
)

REM Nếu cài ở thư mục tùy chỉnh, suy ra Docker Desktop.exe từ vị trí docker.exe
if not defined DOCKER_DESKTOP_EXE (
    if defined DOCKER_CMD (
        for %%I in ("%DOCKER_CMD%") do set "DOCKER_BIN_DIR=%%~dpI"
        for %%J in ("!DOCKER_BIN_DIR!..\..\Docker Desktop.exe") do (
            if exist "%%~fJ" set "DOCKER_DESKTOP_EXE=%%~fJ"
        )
    )
)

REM Nếu có Docker Desktop nhưng PATH chưa có docker.exe thì tự trỏ vào resources\bin
if not defined DOCKER_CMD (
    if defined DOCKER_DESKTOP_EXE (
        for %%I in ("%DOCKER_DESKTOP_EXE%") do (
            if exist "%%~dpIresources\bin\docker.exe" (
                set "DOCKER_CMD=%%~dpIresources\bin\docker.exe"
                set "PATH=%%~dpIresources\bin;!PATH!"
            )
        )
    )
)

if defined DOCKER_DESKTOP_EXE (
    echo [OK] Đã phát hiện Docker Desktop trên máy:
    echo      !DOCKER_DESKTOP_EXE!
) else if defined DOCKER_CMD (
    echo [INFO] Không tìm thấy Docker Desktop, nhưng đã phát hiện Docker CLI:
    echo        !DOCKER_CMD!
) else (
    echo [ERROR] Máy tính của bạn CHƯA cài đặt Docker Desktop.
    echo.
    echo Ứng dụng VibeMovies cần Docker Desktop để tự động build và chạy
    echo ^(bạn không cần cài Node.js hay IDE^).
    echo Trang tải chính thức: https://www.docker.com/products/docker-desktop/
    echo.

    where winget >nul 2>&1
    if !errorlevel! equ 0 (
        set "INSTALL_CHOICE="
        set /p "INSTALL_CHOICE=Bạn có muốn tự động tải và cài Docker Desktop ngay bây giờ bằng winget? [Y/N]: "
        if /I "!INSTALL_CHOICE!"=="Y" (
            echo.
            echo [...] Đang tải và cài đặt Docker Desktop qua winget...
            winget install -e --id Docker.DockerDesktop --accept-package-agreements --accept-source-agreements
            if !errorlevel! equ 0 (
                echo.
                echo [OK] Cài đặt Docker Desktop hoàn tất.
                echo      Vui lòng khởi động lại máy ^(nếu Windows yêu cầu^), sau đó bấm chạy lại start.bat.
                goto :fail_exit
            ) else (
                echo.
                echo [WARN] Không thể tự động cài qua winget. Đang mở trang tải Docker Desktop...
            )
        )
    ) else (
        echo [WARN] Máy không có winget. Đang mở trang tải Docker Desktop trên trình duyệt...
    )

    if "!NO_OPEN!"=="0" start "" "https://www.docker.com/products/docker-desktop/"
    echo.
    echo Vui lòng tải và cài đặt Docker Desktop, sau đó chạy lại file start.bat này.
    goto :fail_exit
)

echo.

REM ------------------------------------------------------------
REM 2. Kiểm tra Docker Engine đã chạy chưa; nếu chưa thì bật Docker Desktop
REM ------------------------------------------------------------
echo [2/5] Đang kiểm tra trạng thái Docker Engine...

"%DOCKER_CMD%" info >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Docker Engine đang hoạt động.
) else (
    if not defined DOCKER_DESKTOP_EXE (
        echo [ERROR] Docker Engine hiện chưa chạy và không tìm thấy Docker Desktop.exe để tự bật.
        echo         Vui lòng bật dịch vụ Docker thủ công rồi chạy lại start.bat.
        goto :fail_exit
    )

    echo [INFO] Docker Desktop đã cài nhưng chưa được bật.
    echo [...] Đang tự động khởi động Docker Desktop, vui lòng chờ...
    start "" "!DOCKER_DESKTOP_EXE!"

    set "READY=0"
    for /L %%N in (1,1,60) do (
        if "!READY!"=="0" (
            ping -n 4 127.0.0.1 >nul
            "%DOCKER_CMD%" info >nul 2>&1
            if !errorlevel! equ 0 (
                set "READY=1"
            ) else (
                echo     [%%N/60] Đang chờ Docker Engine sẵn sàng...
            )
        )
    )

    if "!READY!"=="0" (
        echo.
        echo [ERROR] Hết thời gian chờ Docker Desktop khởi động ^(180 giây^).
        echo         Hãy kiểm tra cửa sổ Docker Desktop ^(có thể cần bấm Accept điều khoản hoặc kiểm tra WSL 2^),
        echo         sau đó bấm chạy lại start.bat.
        goto :fail_exit
    )

    echo [OK] Docker Desktop đã khởi động thành công và sẵn sàng.
)

"%DOCKER_CMD%" compose version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Không tìm thấy "docker compose" v2. Vui lòng cập nhật Docker Desktop lên bản mới nhất.
    goto :fail_exit
)

echo.

REM ------------------------------------------------------------
REM 3. Kiểm tra cấu hình .env và cổng chạy APP_PORT
REM ------------------------------------------------------------
echo [3/5] Đang kiểm tra cấu hình môi trường ^(.env^)...

if not exist ".env" (
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
        echo [WARN] Chưa có file .env. Đã tự động tạo .env từ .env.example.
        echo [WARN] Vui lòng điền VITE_MOVIE_API_BASE_URL và VITE_MOVIE_IMG_CDN thật,
        echo        lưu file ^(Ctrl+S^) rồi đóng Notepad để tiếp tục khởi chạy.
        if "!NO_OPEN!"=="0" notepad ".env"
    ) else (
        echo [WARN] Không tìm thấy .env hoặc .env.example. Tiếp tục với cấu hình mặc định.
    )
) else (
    echo [OK] Đã tìm thấy file .env.
)

set "APP_PORT=8080"
if exist ".env" (
    for /f "usebackq tokens=1,* delims==" %%K in (".env") do (
        set "KEY=%%~K"
        set "VAL=%%~L"
        if /I "!KEY!"=="APP_PORT" (
            if not "!VAL!"=="" set "APP_PORT=!VAL!"
        )
    )
    findstr /I /C:"api.example.com" ".env" >nul 2>&1
    if !errorlevel! equ 0 (
        echo [WARN] File .env vẫn đang dùng domain mẫu ^(api.example.com^).
        echo        Hãy sửa file .env thành domain API thật, rồi chạy lại start.bat để áp dụng ngay.
    )
)

echo.

REM ------------------------------------------------------------
REM 4. Build và khởi chạy container bằng Docker Compose
REM ------------------------------------------------------------
echo [4/5] Đang build và khởi chạy VibeMovies bằng Docker Compose...
"%DOCKER_CMD%" compose up -d --build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Khởi chạy Docker Compose thất bại.
    echo         Kiểm tra log chi tiết bằng lệnh: docker compose logs web
    goto :fail_exit
)

echo.

REM ------------------------------------------------------------
REM 5. Kiểm tra healthcheck và mở trình duyệt
REM ------------------------------------------------------------
echo [5/5] Đang kiểm tra trạng thái ứng dụng tại http://localhost:!APP_PORT!/healthz ...

set "HEALTHY=0"
for /L %%H in (1,1,15) do (
    if "!HEALTHY!"=="0" (
        curl.exe -fsS "http://localhost:!APP_PORT!/healthz" >nul 2>&1
        if !errorlevel! equ 0 (
            set "HEALTHY=1"
        ) else (
            ping -n 3 127.0.0.1 >nul
        )
    )
)

echo.
echo ============================================================
if "!HEALTHY!"=="1" (
    echo   [OK] VibeMovies ĐÃ CHẠY THÀNH CÔNG
) else (
    echo   [WARN] Container đã lên nhưng /healthz chưa kịp phản hồi.
    echo          Bạn có thể tải lại trang sau vài giây hoặc xem log: docker compose logs -f web
)
echo   - Truy cập ứng dụng : http://localhost:!APP_PORT!
echo   - Healthcheck       : http://localhost:!APP_PORT!/healthz
echo   - Để dừng ứng dụng  : chạy file stop.bat
echo ============================================================
echo.

if "!NO_OPEN!"=="0" (
    echo Đang mở trình duyệt tại http://localhost:!APP_PORT! ...
    start "" "http://localhost:!APP_PORT!"
)

if "!NO_PAUSE!"=="0" pause
exit /b 0

:fail_exit
echo.
if "!NO_PAUSE!"=="0" pause
exit /b 1
