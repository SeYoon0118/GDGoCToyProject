"""
Gemini 호출 공통 모듈 (서버용). 파이썬 기본 모듈만 사용.

키: 환경 변수 GEMINI_API_KEY가 있으면 그걸 쓰고, 없으면 ai/.env 에서 읽는다.
     (배포 서버에서는 환경 변수로, 개발할 때는 .env로)
모델: 환경 변수 GEMINI_MODEL (기본 gemini-3.5-flash-lite)
"""

import json
import os
import urllib.error
import urllib.request
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent
MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
URL_FMT = "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent"


class GeminiError(Exception):
    """호출 실패 (네트워크, HTTP 오류, 형식이 깨진 응답 등)"""


def load_key():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    env = AI_DIR / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("GEMINI_API_KEY="):
                key = line.split("=", 1)[1].strip()
                if key:
                    return key
    raise GeminiError("GEMINI_API_KEY 가 없어요 (환경 변수 또는 ai/.env)")


def call_gemini(system_prompt, text, schema, *, key=None, model=None, timeout=15):
    """문장 하나 → JSON(dict). 실패하면 GeminiError."""
    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"parts": [{"text": f"입력: {text}\n출력:"}]}],
        "generationConfig": {"responseMimeType": "application/json", "responseJsonSchema": schema},
    }
    req = urllib.request.Request(
        URL_FMT.format(model or MODEL),
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        method="POST",
        headers={"Content-Type": "application/json; charset=utf-8", "x-goog-api-key": key or load_key()},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            res = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        msg = e.read().decode("utf-8", "replace")[:200]
        raise GeminiError(f"HTTP {e.code}: {msg}") from e
    except Exception as e:  # 시간 초과, 연결 끊김, SSL 등
        raise GeminiError(f"{type(e).__name__}: {e}") from e

    try:
        out = json.loads(res["candidates"][0]["content"]["parts"][0]["text"])
    except Exception as e:
        raise GeminiError(f"응답 형식 오류: {type(e).__name__}") from e
    if not isinstance(out, dict):
        raise GeminiError("응답이 JSON 객체가 아님")
    return out
