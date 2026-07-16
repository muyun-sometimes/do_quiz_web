import subprocess
import os
import sys
import time
import threading
import signal
import ctypes
from ctypes import wintypes

# Windows API 常量
WH_KEYBOARD_LL = 13
WM_KEYDOWN = 0x0100
VK_UP = 0x26
VK_DOWN = 0x28

# 全局进程引用
process = None

def is_port_in_use(port=5000):
    """检查端口是否被占用"""
    result = subprocess.run(['netstat', '-ano'], capture_output=True, text=True)
    return f':{port}' in result.stdout and 'LISTENING' in result.stdout

def start_server():
    global process
    if process and process.poll() is None:
        print("⚠️ Flask 已在运行")
        return
    if is_port_in_use():
        print("⚠️ 端口 5000 已被占用，可能 Flask 已在运行")
        return
    print("🚀 启动 Flask...")
    # 切换到项目目录
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    process = subprocess.Popen(
        [sys.executable, 'app.py'],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW
    )
    time.sleep(2)
    if is_port_in_use():
        print("✅ Flask 已启动，端口 5000")
        # 自动打开浏览器
        webbrowser.open('http://127.0.0.1:5000')
    else:
        print("❌ Flask 启动失败")

def stop_server():
    global process
    print("🛑 停止 Flask...")
    # 方法1：杀死子进程
    if process and process.poll() is None:
        process.terminate()
        process.kill()
        process = None
        time.sleep(0.5)
    # 方法2：杀死占用 5000 端口的进程
    try:
        result = subprocess.run(['netstat', '-ano'], capture_output=True, text=True)
        lines = result.stdout.splitlines()
        for line in lines:
            if ':5000' in line and 'LISTENING' in line:
                parts = line.split()
                pid = parts[-1]
                subprocess.run(['taskkill', '/F', '/PID', pid], capture_output=True)
                print(f"✅ 已杀死进程 PID: {pid}")
                return
        print("⚠️ 没有找到运行中的 Flask 服务")
    except Exception as e:
        print(f"❌ 停止失败：{e}")
    finally:
        process = None

def on_keyboard_event():
    """键盘钩子函数"""
    import webbrowser
    # 获取所有已加载的模块
    import sys
    if 'webbrowser' not in sys.modules:
        import webbrowser
    
    def hook_proc(nCode, wParam, lParam):
        if nCode >= 0 and wParam == WM_KEYDOWN:
            # 从 lParam 中提取按键码
            vk_code = ctypes.cast(lParam, ctypes.POINTER(wintypes.DWORD)).contents.value
            if vk_code == VK_UP:
                print("\n⬆️ 检测到上键 → 启动 Flask")
                threading.Thread(target=start_server, daemon=True).start()
            elif vk_code == VK_DOWN:
                print("\n⬇️ 检测到下键 → 停止 Flask")
                threading.Thread(target=stop_server, daemon=True).start()
        return ctypes.windll.user32.CallNextHookEx(0, nCode, wParam, lParam)

    # 设置钩子
    HOOKPROC = ctypes.WINFUNCTYPE(ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.POINTER(wintypes.DWORD))
    hook_proc = HOOKPROC(hook_proc)
    hook = ctypes.windll.user32.SetWindowsHookExW(WH_KEYBOARD_LL, hook_proc, 0, 0)

    if not hook:
        print("❌ 键盘钩子安装失败，请以管理员身份运行")
        return

    print("✅ 键盘监听已启动！")
    print("⬆️ 按 上键 启动 Flask")
    print("⬇️ 按 下键 停止 Flask")
    print("按 Ctrl+C 退出程序")

    # 消息循环
    try:
        msg = wintypes.MSG()
        while True:
            result = ctypes.windll.user32.GetMessageW(ctypes.byref(msg), 0, 0, 0)
            if result == -1:
                break
            ctypes.windll.user32.TranslateMessage(ctypes.byref(msg))
            ctypes.windll.user32.DispatchMessageW(ctypes.byref(msg))
    except KeyboardInterrupt:
        print("\n👋 退出程序")
    finally:
        ctypes.windll.user32.UnhookWindowsHookEx(hook)

if __name__ == '__main__':
    print("=" * 40)
    print("🎮 Flask 键盘控制器")
    print("=" * 40)
    # 切换到项目目录
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    on_keyboard_event()