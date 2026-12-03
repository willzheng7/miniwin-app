-- 双击右 ⌘ 呼出 MiniWin（Chrome app 模式窗口，由 ~/Applications/MiniWin.app 启动）
-- 没开 → 打开；已开 → 激活并显示（最小化的也拉回来）
-- 判定规则：右 ⌘ 单独按下又松开（中间没按别的键）算一次"点"，两次间隔 ≤ DOUBLE_TAP_WINDOW 秒触发

local M = {}

local DOUBLE_TAP_WINDOW = 0.4 -- 两次点击的最大间隔（秒）
local RIGHT_CMD_KEYCODE = 54 -- 右 ⌘ 的 keyCode（左 ⌘ 是 55）
local WINDOW_TITLE_KEYWORD = "MiniWin" -- Chrome app 窗口标题里必含的字
local APP_PATH = os.getenv("HOME") .. "/Applications/MiniWin.app"

local lastTapTime = 0 -- 上一次有效"点"的时间戳
local cmdHeld = false -- 右 ⌘ 是否正被按住
local otherKeyPressed = false -- 按住期间有没有按过别的键（有就不算"点"）

-- 找到 MiniWin 的 Chrome app 窗口（可能有多个 Chrome 窗口，按标题过滤）
local function findMiniWinWindow()
    local chrome = hs.application.get("Google Chrome")
    if not chrome then return nil end
    for _, win in ipairs(chrome:allWindows()) do
        local title = win:title() or ""
        if title:find(WINDOW_TITLE_KEYWORD, 1, true) then
            return win
        end
    end
    return nil
end

local previousWindow = nil -- 呼出 MiniWin 前的焦点窗口，再次双击时让位给它

function M.show()
    local win = findMiniWinWindow()
    if win then
        local focused = hs.window.focusedWindow()
        -- MiniWin 已在前台：让位。优先回到之前的窗口；没有可回的就把 MiniWin 最小化
        if focused and focused:id() == win:id() then
            if previousWindow and previousWindow:isVisible() and previousWindow:id() ~= win:id() then
                previousWindow:focus()
            else
                win:minimize()
            end
            previousWindow = nil
            return
        end
        -- 记住当前窗口，再把 MiniWin 拉到前台
        previousWindow = focused
        if win:isMinimized() then win:unminimize() end
        win:focus() -- 会把 Chrome 带到前台并聚焦这个窗口
        return
    end
    previousWindow = hs.window.focusedWindow()
    -- 没开：交给 launcher（它会确保本地服务在跑再开窗口）
    hs.task.new("/usr/bin/open", function(exitCode, _, stderr)
        if exitCode ~= 0 then
            hs.alert.show("MiniWin 打开失败: " .. (stderr or ""))
        end
    end, { "-a", APP_PATH }):start()
end

-- 监听修饰键变化：只关心右 ⌘ 的按下/松开
M.flagsTap = hs.eventtap.new({ hs.eventtap.event.types.flagsChanged }, function(event)
    if event:getKeyCode() ~= RIGHT_CMD_KEYCODE then
        -- 按住右 ⌘ 期间又按了别的修饰键，视为组合键，不算"点"
        if cmdHeld then otherKeyPressed = true end
        return false
    end

    local cmdDown = event:getFlags().cmd
    if cmdDown then
        cmdHeld = true
        otherKeyPressed = false
        return false
    end

    -- 松开
    cmdHeld = false
    if otherKeyPressed then return false end

    local now = hs.timer.secondsSinceEpoch()
    if now - lastTapTime <= DOUBLE_TAP_WINDOW then
        lastTapTime = 0 -- 触发后清零，避免三连击再触发一次
        M.show()
    else
        lastTapTime = now
    end
    return false
end)

-- 监听普通按键：右 ⌘ 按住期间按了任何键（⌘C 之类），这次就不算"点"
M.keyTap = hs.eventtap.new({ hs.eventtap.event.types.keyDown }, function()
    if cmdHeld then otherKeyPressed = true end
    return false
end)

function M.start()
    M.flagsTap:start()
    M.keyTap:start()
end

M.start()
return M
