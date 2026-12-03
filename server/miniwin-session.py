#!/usr/bin/env python3
"""SessionStart hook：让每个交互式 Claude CLI 会话自动把工作记进 MiniWin。

只对人在用的交互会话生效；定时任务 / `claude -p` / SDK 起的会话跳过，免得 MiniWin 被自动任务刷屏。
MiniWin 服务没开时也跳过。
"""
import os
import sys
import urllib.request

# 非交互入口（sdk-cli、sdk-ts、sdk-py…）不记
if os.environ.get("CLAUDE_CODE_ENTRYPOINT", "cli").startswith("sdk"):
    sys.exit(0)

try:
    urllib.request.urlopen(os.environ.get("MINIWIN_URL", "http://127.0.0.1:8091") + "/api/rev", timeout=1).read()
except OSError:
    sys.exit(0)

print("""[MiniWin 记录] 本会话的工作要记进用户的 MiniWin APP（命令：~/.claude/bin/miniwin）。MiniWin 里一件事叫「目标」，目标下面的每一条叫「一小步」。
- 用户提出第一个需求时：若用户贴了「【MiniWin 目标】… 目标 id：…」，就用那个 id；若本会话之前已经建过目标，继续用它；否则运行 `~/.claude/bin/miniwin new "简短的目标标题"` 新建，记住输出的目标 id。第一个需求只建目标，不加一小步。
- 之后用户每提出一条新的跟进要求（补充、修改、追加需求；单纯回答你的提问或「好的/继续」不算）：动手之前先运行 `~/.claude/bin/miniwin step <目标id> "一句话"` 加一小步（会自动开始计时，输出这一步的 id），然后直接开始执行，不用等用户确认。这句话写成「要做的事」，结合上下文概括，要短，让用户一眼看懂；一条消息里提了几件事也只合成一条；不要照抄用户原话，也不要记你自己的执行步骤（读文件、跑命令、构建之类）。
- 这一小步做完：`~/.claude/bin/miniwin done <一小步id> "一句话结论"`（停表、打勾、写结论）。还没做完（比如在等用户回答）就不要 done，让计时继续。
- 每一轮做完：`~/.claude/bin/miniwin conclude <目标id> "当前的整体结论；没做完的事项也写明"`，每轮重写（覆盖旧的，自动标成未读）。
- 目标本身的完成勾由用户自己点，不要替用户勾；用户自己加的一小步也不要动。
- 这些命令静默执行，不用向用户复述；命令失败就跳过，不要影响正事。""")
