#!/bin/bash
# MiniWin macOS 一键安装：构建前端 → 部署到数据目录 → 注册 launchd 常驻服务 → 生成 MiniWin.app
#
# 用法：
#   scripts/install-macos.sh               完整安装/更新
#   scripts/install-macos.sh --skip-build  不重新 npm run build，直接用现有 dist/
#   scripts/install-macos.sh --no-launchd  不碰 launchd（只部署文件和生成 .app，适合测试）
#   scripts/install-macos.sh --app-only    只重新生成 .app
#
# 配置读取顺序：仓库根目录 config.env（私有，不提交）> 环境变量 > 默认值。见 config.example.env。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG="$ROOT/packaging/macos"

SKIP_BUILD=0; NO_LAUNCHD=0; APP_ONLY=0
for arg in "$@"; do
  case "$arg" in
    --skip-build) SKIP_BUILD=1 ;;
    --no-launchd) NO_LAUNCHD=1 ;;
    --app-only) APP_ONLY=1 ;;
    -h|--help) sed -n '2,10p' "$0"; exit 0 ;;
    *) echo "未知参数: $arg" >&2; exit 1 ;;
  esac
done

# 读私有配置（有的话）
if [ -f "$ROOT/config.env" ]; then
  # shellcheck disable=SC1091
  set -a; . "$ROOT/config.env"; set +a
fi

PORT="${MINIWIN_PORT:-8091}"
LABEL="${MINIWIN_LABEL:-com.example.miniwin}"
PROFILE="${MINIWIN_CHROME_PROFILE:-Default}"
APP_DIR="${MINIWIN_APP_DIR:-$HOME/Applications}"
DATA_DIR="${MINIWIN_DATA_DIR:-$HOME/Library/Application Support/miniwin}"
LOG="${MINIWIN_LOG:-/tmp/miniwin-server.log}"
APP="$APP_DIR/MiniWin.app"

# 把模板里的 __XXX__ 占位符换成实际值（用 bash 字符串替换，路径里有空格也没问题）
render() {
  local s
  s="$(cat "$1")"
  s="${s//__PORT__/$PORT}"
  s="${s//__LABEL__/$LABEL}"
  s="${s//__PROFILE__/$PROFILE}"
  s="${s//__DATA_DIR__/$DATA_DIR}"
  s="${s//__LOG__/$LOG}"
  printf '%s\n' "$s"
}

build_app() {
  echo "→ 生成 $APP"
  mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
  render "$PKG/Info.plist.template" > "$APP/Contents/Info.plist"
  render "$PKG/launcher.template" > "$APP/Contents/MacOS/launcher"
  chmod +x "$APP/Contents/MacOS/launcher"
  cp "$PKG/icon.icns" "$APP/Contents/Resources/icon.icns"
  # 让 Finder / Spotlight 刷新图标和登记
  touch "$APP"
}

if [ "$APP_ONLY" = 1 ]; then build_app; exit 0; fi

# 1. 构建前端
if [ "$SKIP_BUILD" = 0 ]; then
  cd "$ROOT"
  [ -d node_modules ] || npm install
  npm run build
fi
[ -d "$ROOT/dist" ] || { echo "dist/ 不存在，先去掉 --skip-build 构建一次" >&2; exit 1; }

# 2. 部署到数据目录（db.json 在这里，不会被覆盖）
echo "→ 部署到 $DATA_DIR"
mkdir -p "$DATA_DIR"
rsync -a --delete "$ROOT/dist/" "$DATA_DIR/dist/"
SERVER_CHANGED=0
if ! cmp -s "$ROOT/server/spa_server.py" "$DATA_DIR/spa_server.py"; then
  cp "$ROOT/server/spa_server.py" "$DATA_DIR/spa_server.py"
  SERVER_CHANGED=1
fi

# 3. launchd 常驻服务
if [ "$NO_LAUNCHD" = 0 ]; then
  PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
  NEW_PLIST="$(render "$PKG/launchd.plist.template")"
  DOMAIN="gui/$(id -u)"
  if [ ! -f "$PLIST" ] || [ "$(cat "$PLIST")" != "$NEW_PLIST" ]; then
    echo "→ 写入并重新加载 $PLIST"
    mkdir -p "$(dirname "$PLIST")"
    launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
    printf '%s\n' "$NEW_PLIST" > "$PLIST"
    launchctl bootstrap "$DOMAIN" "$PLIST"
  elif [ "$SERVER_CHANGED" = 1 ]; then
    echo "→ 服务脚本有更新，重启服务"
    launchctl kickstart -k "$DOMAIN/$LABEL"
  else
    # 前端文件更新不用重启，服务每次请求都读磁盘
    launchctl kickstart "$DOMAIN/$LABEL" 2>/dev/null || true
  fi
fi

# 4. 生成 .app
build_app

echo "✓ 完成。打开：open \"$APP\"   （服务地址 http://localhost:${PORT}）"
