"""
오는길에 AI 서버 (10번). 파이썬 기본 모듈만 사용 — 따로 설치할 것 없음.

Spring Boot 백엔드가 이 서버의 POST /ai/parse-request 를 호출한다. (API 명세 25번)

실행 (ai 폴더에서):
  python3 server.py                 # http://localhost:8000
  PORT=9000 python3 server.py       # 포트 바꾸기

환경 변수:
  GEMINI_API_KEY   서버용 키 (없으면 ai/.env 에서 읽음)
  GEMINI_MODEL     기본 gemini-3.5-flash-lite
  PORT             기본 8000

엔드포인트:
  POST /ai/parse-request   {"text": "...", "campus": "수정", "now": "(선택, 테스트용)"}
                           → parse_request_schema.json 의 Response (200)
                           → 입력이 잘못되면 400 {"error": "..."}
  GET  /health             → {"ok": true, "model": "..."}

AI 호출이 실패해도 200 + status "fallback" 을 돌려준다. (화면에서 직접 입력하도록)
한 요청은 최대 약 30초(15초 × 2번)까지 걸릴 수 있으니, 백엔드 쪽 호출 제한 시간은 35초 이상으로.
"""

import json
import os
import sys
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from gemini_client import MODEL
from parse_request import CAMPUSES, parse_request

MAX_TEXT = 200
MAX_BODY = 10_000


def validate(body):
    """요청 본문 검사. 문제가 있으면 오류 메시지, 없으면 None."""
    if not isinstance(body, dict):
        return "JSON 객체로 보내주세요."
    text = body.get("text")
    if not isinstance(text, str) or not text.strip():
        return "분석할 문장을 입력해주세요."
    if len(text) > MAX_TEXT:
        return f"문장은 {MAX_TEXT}자 이하로 입력해주세요."
    if body.get("campus") not in CAMPUSES:
        return "올바른 캠퍼스를 선택해주세요."
    now = body.get("now")
    if now is not None:
        try:
            datetime.fromisoformat(now)
        except (TypeError, ValueError):
            return "now 는 ISO 8601 시각이어야 해요. (테스트용, 보통은 보내지 않음)"
    return None


class Handler(BaseHTTPRequestHandler):
    server_version = "OneungilAI/1.0"

    def _send(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/health":
            self._send(200, {"ok": True, "model": MODEL})
        else:
            self._send(404, {"error": "없는 경로예요."})

    def do_POST(self):
        if self.path != "/ai/parse-request":
            self._send(404, {"error": "없는 경로예요."})
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            self._send(400, {"error": "요청 본문이 비어 있거나 너무 커요."})
            return
        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send(400, {"error": "JSON 형식이 올바르지 않아요."})
            return

        err = validate(body)
        if err:
            self._send(400, {"error": err})
            return

        result, info = parse_request(body["text"].strip(), body["campus"], now=body.get("now"))
        # 문장 내용은 로그에 남기지 않음 (개인정보)
        print(f"[parse-request] status={result['status']} attempts={info['attempts']} "
              f"sec={info['sec']} len={len(body['text'])}" + (f" error={info['error']}" if info["error"] else ""),
              file=sys.stderr, flush=True)
        self._send(200, result)

    def log_message(self, fmt, *args):  # 기본 접근 로그는 끔 (위에서 직접 남김)
        pass


def main():
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print(f"오는길에 AI 서버 실행 중: http://localhost:{port}  (모델 {MODEL})  — 끄려면 Ctrl+C", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
