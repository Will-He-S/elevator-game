import http.server
import socketserver
import webbrowser
import threading
import os

PORT = 8000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

VOICE_LANGS = ["zh-TW", "zh-CN", "en-US", "ja-JP", "ko-KR", "zh-HK", "nan-TW", "hak-TW"]

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    # 減少終端機 404 音檔檢查訊息洗版
    def log_message(self, format, *args):
        if len(args) > 1 and str(args[1]) == "404":
            return
        super().log_message(format, *args)

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

def open_browser():
    webbrowser.open(f"http://127.0.0.1:{PORT}")

if __name__ == "__main__":
    os.makedirs(STATIC_DIR, exist_ok=True)
    for lang in VOICE_LANGS:
        os.makedirs(os.path.join(STATIC_DIR, "voices", lang), exist_ok=True)

    print(f"電梯遊戲伺服器啟動中：http://127.0.0.1:{PORT}")
    print("已確認 static/voices/ 八種語言資料夾就緒，按下 Ctrl + C 可關閉伺服器")
    threading.Timer(0.8, open_browser).start()
    with ReusableTCPServer(("127.0.0.1", PORT), Handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n伺服器已關閉。")