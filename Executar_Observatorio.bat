@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

title AMARO LANARI - Observatorio Comunitario WebGIS

echo ============================================================================
echo   AMARO LANARI - Observatorio Comunitario de Riscos Socioambientais
echo   Monitoramento ambiental colaborativo e participacao cidada
echo ============================================================================
echo.

if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
)

where node >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Node.js nao encontrado no sistema.
    echo Instale o Node.js LTS em https://nodejs.org/ e tente novamente.
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo [INFO] Instalando dependencias do projeto ^(primeira execucao^)...
    call npm.cmd install
    if errorlevel 1 (
        echo [ERRO] Falha ao instalar dependencias.
        pause
        exit /b 1
    )
)

if not exist ".env.local" (
    echo [AVISO] Arquivo .env.local nao encontrado.
    echo A aplicacao sera iniciada em MODO DEMONSTRACAO.
    echo Para conectar ao banco real, copie .env.example para .env.local e preencha
    echo as credenciais do Supabase.
    echo.
) else (
    echo [OK] Configuracao .env.local detectada.
    echo.
)

echo [INFO] Iniciando servidor WebGIS em http://localhost:3000 ...
echo [INFO] Pressione Ctrl+C nesta janela para encerrar o servidor.
echo.

start "" /b cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"
call npm.cmd run dev

pause
