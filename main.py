"""Start AirPiano on localhost."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os, threading, webbrowser
os.chdir(Path(__file__).resolve().parent / "web")
URL = "http://127.0.0.1:8000"
threading.Timer(0.7, lambda: webbrowser.open(URL)).start()
print(f"AirPiano 已啟動：{URL}（按 Ctrl+C 停止）")
ThreadingHTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler).serve_forever()
