#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

echo "============================================"
echo "  数智衡刑 - 智能办案辅助系统 一键启动"
echo "============================================"
echo ""

# 检查 Node.js
if ! command -v node &>/dev/null; then
    echo "[X] 未找到 Node.js"
    exit 1
fi

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "[!] 正在安装前端依赖..."
    npm install
fi
if [ ! -d "backend/node_modules" ]; then
    echo "[!] 正在安装后端依赖..."
    cd backend && npm install && cd ..
fi

# 创建 .env（如果不存在）
if [ ! -f "backend/.env" ]; then
    cp backend/.env.example backend/.env
    echo "[!] 已创建 backend/.env，请填入你的 AI_API_KEY"
fi

echo ""
echo "[1] 启动后端 :3001 ..."
cd backend && npm run dev &
BACKEND_PID=$!
cd ..

sleep 2

echo "[2] 启动前端 :5173 ..."
npm run dev &
FRONTEND_PID=$!

sleep 3

# 尝试获取 Codespaces 公网地址
FRONTEND_URL="http://localhost:5173"
if [ -n "${CODESPACE_NAME:-}" ]; then
    FRONTEND_URL="https://${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
fi

echo ""
echo "============================================"
echo "  后端 http://localhost:3001"
echo "  前端 $FRONTEND_URL"
echo "============================================"
echo "  Ctrl+C 停止所有服务"
echo ""

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
