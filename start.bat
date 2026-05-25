@echo off
chcp 65001 >nul
title 数智衡刑 - 一键启动
setlocal enabledelayedexpansion

set "ROOT=%~dp0"

echo ============================================
echo   数智衡刑 - 智能办案辅助系统 一键启动
echo ============================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [X] 未找到 Node.js
    pause
    exit /b 1
)

if not exist "%ROOT%node_modules\" (
    echo [!] 正在安装前端依赖...
    cd /d "%ROOT%"
    call npm install
)
if not exist "%ROOT%backend\node_modules\" (
    echo [!] 正在安装后端依赖...
    cd /d "%ROOT%backend"
    call npm install
)
if not exist "%ROOT%backend\.env" (
    echo PORT=3001> "%ROOT%backend\.env"
    echo AI_API_BASE_URL=https://api.openai.com/v1>> "%ROOT%backend\.env"
    echo AI_API_KEY=sk-please-replace-me>> "%ROOT%backend\.env"
    echo AI_MODEL=gpt-4o>> "%ROOT%backend\.env"
    echo CORS_ORIGIN=http://localhost:5173>> "%ROOT%backend\.env"
)

echo [1] 启动后端 :3001 ...
start "Backend" cmd /k "cd /d %ROOT%backend && npm run dev"
echo [2] 启动前端 :5173 ...
start "Frontend" cmd /k "cd /d %ROOT% && npm run dev"

echo.
echo ============================================
echo   后端 http://localhost:3001
echo   前端 http://localhost:5173
echo ============================================
echo.
pause
