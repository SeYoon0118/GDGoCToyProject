"""
parse_request 오프라인 테스트 (Gemini 호출 없이 가짜 LLM으로 합치기·재시도·fallback 확인)

실행 (ai 폴더에서): python3 test_parse_request.py
"""

import json
from pathlib import Path

from gemini_client import GeminiError
from parse_request import parse_request

SCHEMA = json.loads((Path(__file__).parent / "parse_request_schema.json").read_text(encoding="utf-8"))
RESP = SCHEMA["$defs"]["Response"]


def check_shape(r):
    """스키마의 Response 필수 항목·값 범위를 간단히 확인"""
    assert set(r) == set(RESP["required"]), f"필드가 달라요: {sorted(r)}"
    assert r["status"] in RESP["properties"]["status"]["enum"]
    assert r["category"] in RESP["properties"]["category"]["enum"]
    assert set(r["place"]) == {"building", "building_raw", "room"}
    assert all(m in ["menu", "store", "place", "time"] for m in r["missing"])
    assert all(w in ["place_unmatched", "time_past", "time_too_soon"] for w in r["warnings"])
    for it in r["items"]:
        assert set(it) == {"name", "qty", "options"} and it["qty"] >= 1


def fake(out):
    return lambda sp, t, sc: out


def te(type_, hour=None, minute=None, ampm=None, offset_min=None):
    return {"type": type_, "hour": hour, "minute": minute, "ampm": ampm, "offset_min": offset_min}


cases = [
    ("스키마 예시 1: 모두 채움",
     dict(text="9시까지 수정관 301 앞으로 메가 아아 두 잔", campus="수정", now="2026-12-16T08:30:00+09:00",
          llm=fake({"category": "커피·음료", "items": [{"name": "아아", "qty": 2, "options": []}], "store_raw": "메가",
                    "building_raw": "수정관", "room": "301 앞", "time_expr": te("absolute", 9, 0)})),
     {"status": "ok", "category": "커피·음료", "items": [{"name": "아이스 아메리카노", "qty": 2, "options": []}],
      "store": "메가커피", "place": {"building": "수정관", "building_raw": "수정관", "room": "301 앞"},
      "arrival_time": "2026-12-16T09:00:00+09:00", "missing": [], "warnings": []}),

    ("스키마 예시 2: 메뉴만",
     dict(text="아아 샷추가 두 잔이요", campus="수정", now="2026-12-16T10:00:00+09:00",
          llm=fake({"category": "커피·음료", "items": [{"name": "아이스 아메리카노", "qty": 2, "options": ["샷추가"]}],
                    "store_raw": None, "building_raw": None, "room": None, "time_expr": te(None)})),
     {"status": "ok", "category": "커피·음료", "items": [{"name": "아이스 아메리카노", "qty": 2, "options": ["샷추가"]}],
      "store": None, "place": {"building": None, "building_raw": None, "room": None},
      "arrival_time": None, "missing": ["store", "place", "time"], "warnings": []}),

    ("스키마 예시 3: 건물 매칭 실패 + 지난 시간",
     dict(text="공관 앞으로 오전 8시까지 편의점 삼각김밥 2개랑 바나나우유", campus="수정", now="2026-12-16T08:40:00+09:00",
          llm=fake({"category": "편의점·간식",
                    "items": [{"name": "삼각김밥", "qty": 2, "options": []}, {"name": "바나나우유", "qty": 1, "options": []}],
                    "store_raw": "편의점", "building_raw": "공관", "room": "앞", "time_expr": te("absolute", 8, 0, "am")})),
     {"status": "ok", "category": "편의점·간식",
      "items": [{"name": "삼각김밥", "qty": 2, "options": []}, {"name": "바나나우유", "qty": 1, "options": []}],
      "store": "편의점", "place": {"building": None, "building_raw": "공관", "room": "앞"},
      "arrival_time": None, "missing": ["place", "time"], "warnings": ["place_unmatched", "time_past"]}),
]


def always_fail(sp, t, sc):
    raise GeminiError("HTTP 503: high demand")


calls = {"n": 0}


def fail_once(sp, t, sc):
    calls["n"] += 1
    if calls["n"] == 1:
        raise GeminiError("TimeoutError")
    return {"category": "식사", "items": [{"name": "김밥", "qty": 1, "options": []}], "store_raw": None,
            "building_raw": "학관", "room": None, "time_expr": te("relative", offset_min=30)}


ok = 0
total = 0
for name, kw, exp in cases:
    total += 1
    got, info = parse_request(**kw)
    check_shape(got)
    good = got == exp
    ok += good
    print(("OK  " if good else "FAIL"), name, "" if good else f"\n   got={got}\n   exp={exp}")

# 스키마 예시 4: 두 번 다 실패 → fallback
total += 1
got, info = parse_request("아무 문장", "수정", llm=always_fail)
check_shape(got)
good = got["status"] == "fallback" and got["missing"] == ["menu", "store", "place", "time"] and info["attempts"] == 2
ok += good
print(("OK  " if good else "FAIL"), "스키마 예시 4: 두 번 다 실패 → fallback", info)

# 한 번 실패 후 재시도 성공
total += 1
got, info = parse_request("30분 안에 학관으로 김밥", "수정", now="2026-12-16T10:00:00+09:00", llm=fail_once)
check_shape(got)
good = (got["status"] == "ok" and info["attempts"] == 2 and got["place"]["building"] == "학생회관"
        and got["arrival_time"] == "2026-12-16T10:30:00+09:00" and got["missing"] == ["store"])
ok += good
print(("OK  " if good else "FAIL"), "한 번 실패 후 재시도 성공", "" if good else got)

# LLM이 엉뚱한 형식을 줘도 죽지 않고 빈 칸으로
total += 1
got, info = parse_request("아무 문장", "운정그린", llm=fake({"items": "아아", "time_expr": "9시"}))
check_shape(got)
good = got["status"] == "ok" and got["missing"] == ["menu", "store", "place", "time"]
ok += good
print(("OK  " if good else "FAIL"), "형식이 깨진 LLM 출력", "" if good else got)

print(f"{ok}/{total}")
