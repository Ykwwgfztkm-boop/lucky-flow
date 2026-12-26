#!/bin/zsh
# Lucky Flow · 幸运封面 —— 双击这个文件即可启动并打开网站
cd "$(dirname "$0")" || exit 1

PORT=8787
while lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

PY="$(command -v python3 2>/dev/null)"
[ -z "$PY" ] && PY="/usr/bin/python3"

echo ""
echo "  Lucky Flow · 幸运封面"
echo "  正在启动本地服务器： http://localhost:$PORT"
echo "  保持这个窗口开着即可使用；按 Control + C 可以关闭网站。"
echo ""

( sleep 1; open "http://localhost:$PORT" ) &
exec "$PY" -m http.server "$PORT" --bind 127.0.0.1
