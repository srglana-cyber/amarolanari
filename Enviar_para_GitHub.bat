@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

title Enviar WebGIS Amaro Lanari para GitHub e Vercel

if exist "C:\Users\Sergio\MinGit\cmd\git.exe" (
    set "PATH=C:\Users\Sergio\MinGit\cmd;%PATH%"
)

where git >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Git nao encontrado. Instale o Git ou verifique C:\Users\Sergio\MinGit\cmd.
    pause
    exit /b 1
)

for /f "delims=" %%i in ('git config user.name 2^>nul') do set "GIT_NAME=%%i"
if not defined GIT_NAME git config user.name "Sergio Lana"

for /f "delims=" %%i in ('git config user.email 2^>nul') do set "GIT_EMAIL=%%i"
if not defined GIT_EMAIL git config user.email "srglana@gmail.com"

echo [1/4] Sincronizando referencias do GitHub...
git fetch origin
if errorlevel 1 (
    echo [ERRO] Falha ao acessar o repositorio remoto.
    pause
    exit /b 1
)

git rev-parse --verify HEAD >nul 2>&1
if errorlevel 1 (
    echo [2/4] Alinhando branch main local com origin/main...
    git reset --mixed origin/main
) else (
    echo [2/4] Branch local ja inicializada.
)

echo [3/4] Preparando todas as pastas e arquivos do projeto...
git add .
git rm --cached --ignore-unmatch next-env.d.ts tsconfig.tsbuildinfo >nul 2>&1
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "feat: envia pastas completas da aplicacao WebGIS Amaro Lanari"
) else (
    echo [INFO] Nenhuma alteracao pendente para commit.
)

echo [4/4] Enviando para o GitHub ^(srglana-cyber/amarolanari^)...
git push -u origin main
if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao enviar para o GitHub. Verifique a autenticacao na conta srglana-cyber.
    pause
    exit /b 1
)

echo.
echo [SUCESSO] Projeto completo enviado para o GitHub!
echo A Vercel detectara o novo commit e fara o deploy automaticamente.
pause
