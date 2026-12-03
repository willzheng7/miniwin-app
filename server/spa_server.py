#!/usr/bin/env python3
"""MiniWin 本地服务：
1. 静态文件 + SPA 回退（找不到的路径一律返回 index.html，保证 /auth 等前端路由刷新不 404）。
2. 数据接口：任务数据存在同目录的 db.json，APP 和 Claude CLI（~/.claude/bin/miniwin）都读写它。
   GET  /api/rev     -> {"rev": N}
   GET  /api/db      -> {"rev": N, "db": {表名: [行...]}}
   POST /api/mutate  -> body {"ops": [{"table": "...", "upsert": [行...], "delete": [id...]}]}
                        upsert 按 id 合并（已有行只覆盖给出的字段），返回 {"rev": N}
"""
import json
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8091
BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(BASE, "dist")
DB_PATH = os.environ.get("MINIWIN_DB", os.path.join(BASE, "db.json"))

TABLES = [
    "profiles",
    "player_stats",
    "tasks",
    "subtasks",
    "pomodoro_sessions",
    "daily_stats",
    "task_timer_sessions",
]

_lock = threading.Lock()


def _load():
    """读 db.json；不存在或损坏时返回空库（损坏的文件先改名留底）。"""
    state = {"rev": 0, "db": {t: [] for t in TABLES}}
    if not os.path.exists(DB_PATH):
        return state
    try:
        with open(DB_PATH, "r", encoding="utf-8") as f:
            raw = json.load(f)
        state["rev"] = int(raw.get("rev", 0))
        for t in TABLES:
            if isinstance(raw.get("db", {}).get(t), list):
                state["db"][t] = raw["db"][t]
    except Exception as e:  # noqa: BLE001
        os.replace(DB_PATH, DB_PATH + ".corrupt")
        sys.stderr.write(f"db.json 损坏，已改名为 .corrupt: {e}\n")
    return state


def _save(state):
    """先写临时文件再原子替换，避免写到一半断电留下半截文件。"""
    tmp = DB_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False)
    os.replace(tmp, DB_PATH)


STATE = _load()


def apply_ops(ops):
    with _lock:
        # 先整体校验，再动数据：一批操作要么全做要么全不做
        for op in ops:
            if op.get("table") not in TABLES:
                raise ValueError(f"表不存在: {op.get('table')}")
            for row in op.get("upsert") or []:
                if not isinstance(row, dict) or not row.get("id"):
                    raise ValueError("upsert 的行必须带 id")
        for op in ops:
            table = op["table"]
            rows = STATE["db"][table]
            by_id = {r.get("id"): r for r in rows}
            for row in op.get("upsert") or []:
                rid = row["id"]
                if rid in by_id:
                    by_id[rid].update(row)
                else:
                    rows.append(row)
                    by_id[rid] = row
            dead = set(op.get("delete") or [])
            if dead:
                STATE["db"][table] = [r for r in rows if r.get("id") not in dead]
        STATE["rev"] += 1
        _save(STATE)
        return STATE["rev"]


class SPAHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        # 去掉 query，判断真实文件是否存在；不存在就回退到 index.html
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        if path == "/api/rev":
            return self._json(200, {"rev": STATE["rev"]})
        if path == "/api/db":
            with _lock:
                return self._json(200, {"rev": STATE["rev"], "db": STATE["db"]})
        local = os.path.join(ROOT, path.lstrip("/"))
        if path != "/" and not os.path.exists(local):
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path != "/api/mutate":
            return self._json(404, {"error": "not found"})
        # 只收 JSON：别的网站的表单提交发不出这个 Content-Type，挡掉跨站请求
        if "application/json" not in (self.headers.get("Content-Type") or ""):
            return self._json(415, {"error": "Content-Type 必须是 application/json"})
        try:
            length = int(self.headers.get("Content-Length") or 0)
            payload = json.loads(self.rfile.read(length) or b"{}")
            rev = apply_ops(payload.get("ops") or [])
        except Exception as e:  # noqa: BLE001
            return self._json(400, {"error": str(e)})
        return self._json(200, {"rev": rev})

    def end_headers(self):
        # index.html 不缓存，避免重建后浏览器拿旧壳
        if self.path.endswith("index.html") or self.path == "/":
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        # 只记错误，别把每个静态请求都刷进日志
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            super().log_message(fmt, *args)


if __name__ == "__main__":
    if not os.path.isdir(ROOT):
        sys.exit(f"dist 目录不存在: {ROOT}，先 npm run build 再 rsync")
    try:
        ThreadingHTTPServer(("127.0.0.1", PORT), SPAHandler).serve_forever()
    except OSError as e:
        sys.exit(f"端口 {PORT} 启动失败: {e}")
