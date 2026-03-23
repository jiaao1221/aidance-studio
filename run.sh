#!/usr/bin/env bash
# AI Dance Studio — 一键启动 / 停止 / 重启
set -e

PID_FILE=".dev.pid"
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

start() {
  if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
    echo "⚠  服务已在运行 (PID $(cat "$PID_FILE"))，先停止再启动"
    stop
  fi

  # 启动前确保端口干净
  cleanup_orphans

  echo "🚀 启动 AI Dance Studio ..."
  npx concurrently \
    --names "vite,server" \
    --prefix-colors "cyan,green" \
    "npm run dev" \
    "npm run dev:server" &

  echo $! > "$PID_FILE"
  echo "✅ 已启动 (PID $!)"
  echo "   前端: http://localhost:5173"
  echo "   后端: http://localhost:3001"
}

stop() {
  if [ ! -f "$PID_FILE" ]; then
    echo "ℹ  没有找到运行中的服务"
    # 兜底：清理残留的 node 进程
    cleanup_orphans
    return
  fi

  local pid
  pid=$(cat "$PID_FILE")

  if kill -0 "$pid" 2>/dev/null; then
    echo "🛑 停止服务 (PID $pid) ..."
    # 终止进程组，确保子进程也被清理
    kill -- -"$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true
    # 等待进程退出
    for i in $(seq 1 10); do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.3
    done
    # 如果还没退出，强制 kill
    if kill -0 "$pid" 2>/dev/null; then
      kill -9 -- -"$pid" 2>/dev/null || kill -9 "$pid" 2>/dev/null || true
    fi
    echo "✅ 已停止"
  else
    echo "ℹ  进程 $pid 已不存在"
  fi

  rm -f "$PID_FILE"
  cleanup_orphans
}

cleanup_orphans() {
  # 清理可能残留的 vite / server 子进程
  local pids
  pids=$(lsof -ti:5173,3001 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "🧹 清理残留端口进程: $pids"
    echo "$pids" | xargs kill 2>/dev/null || true
    sleep 0.5
    # 兜底：强制杀掉还没退出的
    pids=$(lsof -ti:5173,3001 2>/dev/null || true)
    if [ -n "$pids" ]; then
      echo "🔪 强制清理: $pids"
      echo "$pids" | xargs kill -9 2>/dev/null || true
    fi
  fi
}

status() {
  if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
    echo "✅ 服务运行中 (PID $(cat "$PID_FILE"))"
  else
    echo "⏹  服务未运行"
    rm -f "$PID_FILE"
  fi
}

case "${1:-}" in
  start)   start ;;
  stop)    stop ;;
  restart) stop; start ;;
  status)  status ;;
  *)
    echo "用法: ./run.sh {start|stop|restart|status}"
    exit 1
    ;;
esac
