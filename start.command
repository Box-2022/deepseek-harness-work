#!/bin/bash
# 双击此文件：启动本地预览服务器并在浏览器中打开雨夜のコンビニ。
# 关闭终端窗口或按 Ctrl+C 即可停止服务器。
cd "$(dirname "$0")" || exit 1

URL="http://127.0.0.1:8123/"

# 服务器已经在运行：直接打开页面。
if /usr/bin/curl -fsS --max-time 1 "$URL" >/dev/null 2>&1; then
  [ "${RAINY_NO_OPEN:-0}" = "1" ] || /usr/bin/open "$URL"
  exit 0
fi

PYTHON_BIN="$(command -v python3)"
[ -n "$PYTHON_BIN" ] || PYTHON_BIN="/usr/bin/python3"

"$PYTHON_BIN" server.py &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' INT TERM EXIT

# 等服务器就绪（最多约 10 秒）。
for _ in $(seq 1 50); do
  if /usr/bin/curl -fsS --max-time 1 "$URL" >/dev/null 2>&1; then
    [ "${RAINY_NO_OPEN:-0}" = "1" ] || /usr/bin/open "$URL"
    break
  fi
  sleep 0.2
done

wait "$SERVER_PID"
