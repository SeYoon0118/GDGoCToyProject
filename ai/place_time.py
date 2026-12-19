"""
오는길에 AI - 장소·시간 후처리 (B 담당: 7 건물 매칭, 8 시간 계산, 9 빈 항목, 14 검증)

LLM은 원문 표현만 뽑고, 매칭·계산·검증은 이 코드가 한다.
  LLM 출력 예: {"building_raw": "학관", "room": "301 앞",
                "time_expr": {"type": "absolute", "hour": 9, "minute": 0, "ampm": None, "offset_min": None}}

사용:
  from place_time import resolve_place_time
  result = resolve_place_time(llm_out, campus="수정")           # now 생략 시 서버 KST 현재 시각
  result -> {"place": {...}, "arrival_time": "...", "missing": [...], "warnings": [...]}
"""

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

KST = timezone(timedelta(hours=9))
TOO_SOON_MIN = 15  # 수락 마감 = 희망 도착 시간 15분 전
PAST_GRACE_MIN = 30  # 오전/오후 표시 없는 시각이 이 시간 안에 막 지났으면 12시간 뒤로 넘기지 않고 '지남'으로 처리

_DIR = Path(__file__).parent


def _load_json(name):
    with open(_DIR / name, encoding="utf-8") as f:
        return json.load(f)


# campus_buildings.json: {"campuses": [{"campus": "수정", "buildings": [...]}, ...]}
_BUILDINGS = {c["campus"]: c["buildings"] for c in _load_json("campus_buildings.json")["campuses"]}

# building_aliases.json: {"수정": {"학생회관": ["학관", ...]}, ...}  (없으면 별칭 없이 동작)
try:
    _ALIASES = _load_json("building_aliases.json")
except FileNotFoundError:
    _ALIASES = {}


def _norm(s):
    return "".join(str(s).split()).lower()


def _int(v):
    """LLM이 "9"처럼 문자열로 줘도 정수로. 숫자가 아니면 None."""
    if v is None or isinstance(v, bool):
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


# 끝에 붙은 조사 떼기 ("301 앞으로" → "301 앞"). LLM이 가끔 조사를 남겨서 코드로 한 번 더 정리한다.
_ROOM_PARTICLES = ("으로", "에서", "까지", "에", "로")
_ENDS_WITH_RO = ("통로", "출입로", "진입로", "산책로", "도로")  # 원래 '로'로 끝나는 말은 건드리지 않음


def clean_room(room):
    if room is None:
        return None
    r = " ".join(str(room).split())
    for p in _ROOM_PARTICLES:
        if r.endswith(p):
            if len(r) > len(p) and not (p == "로" and r.endswith(_ENDS_WITH_RO)):
                r = r[: -len(p)].rstrip()
            break
    return r or None


# ---------- 7. 건물 매칭 ----------
def match_building(building_raw, campus):
    """원문 건물 표현 → 캠퍼스 건물 목록의 정식 이름. 못 맞추면 None."""
    if not building_raw:
        return None
    raw = _norm(building_raw)
    buildings = _BUILDINGS.get(campus, [])
    aliases = _ALIASES.get(campus, {})

    # 1) 정식 이름과 완전 일치
    for b in buildings:
        if raw == _norm(b):
            return b
    # 2) 별칭과 완전 일치
    for b, alist in aliases.items():
        if b in buildings and any(raw == _norm(a) for a in alist):
            return b
    # 3) 원문 안에 정식 이름이 들어 있음 (예: "수정관앞") — 긴 이름부터 비교
    for b in sorted(buildings, key=len, reverse=True):
        if _norm(b) in raw:
            return b
    return None


# ---------- 8. 시간 계산 ----------
def compute_arrival(time_expr, now):
    """time_expr + 현재 시각 → 도착 시각(datetime). 계산 불가면 None.

    absolute: hour(0~23), minute, ampm("am"/"pm"/None)
      - ampm이 없고 hour가 1~11이면 오전/오후 중 지금 이후로 가장 가까운 쪽
      - 둘 다 지났으면 가까운 과거 시각을 돌려줌 (→ 검증에서 time_past)
    relative: offset_min (예: "30분 안에" → 30)
    """
    if not isinstance(time_expr, dict) or not time_expr.get("type"):
        return None
    t = time_expr["type"]

    if t == "relative":
        off = _int(time_expr.get("offset_min"))
        if off is None or off < 0:
            return None
        return (now + timedelta(minutes=off)).replace(second=0, microsecond=0)

    if t == "absolute":
        h = _int(time_expr.get("hour"))
        m = _int(time_expr.get("minute")) or 0
        ampm = time_expr.get("ampm")
        if h is None or not (0 <= h <= 23) or not (0 <= m <= 59):
            return None

        if ampm == "pm" and h < 12:
            hours = [h + 12]
        elif ampm == "am":
            hours = [0 if h == 12 else h]
        elif 1 <= h <= 11:
            hours = [h, h + 12]
        else:
            hours = [h]

        cands = [now.replace(hour=x, minute=m, second=0, microsecond=0) for x in hours]
        # 오전 시각이 방금(30분 이내) 지났으면 오후로 넘기지 않고 지난 시각으로 본다
        #   예) 9:10에 "9시까지" → 21시가 아니라 time_past
        recent_past = [c for c in cands if timedelta(0) < now - c <= timedelta(minutes=PAST_GRACE_MIN)]
        if recent_past:
            return max(recent_past)
        future = [c for c in cands if c >= now]
        return min(future) if future else max(cands)

    return None


# ---------- 9 + 14. 빈 항목·검증 ----------
def resolve_place_time(llm_out, campus, now=None):
    if now is None:
        now = datetime.now(KST)
    elif now.tzinfo is None:
        now = now.replace(tzinfo=KST)
    else:
        now = now.astimezone(KST)

    if not isinstance(llm_out, dict):
        llm_out = {}
    missing, warnings = [], []

    # 장소
    building_raw = llm_out.get("building_raw") or None
    room = clean_room(llm_out.get("room") or None)
    building = match_building(building_raw, campus)
    if building is None:
        missing.append("place")
        if building_raw:
            warnings.append("place_unmatched")

    # 시간
    arrival = compute_arrival(llm_out.get("time_expr"), now)
    arrival_str = None
    if arrival is None:
        missing.append("time")
    elif arrival < now:
        missing.append("time")
        warnings.append("time_past")
    else:
        arrival_str = arrival.isoformat(timespec="seconds")
        if arrival - now <= timedelta(minutes=TOO_SOON_MIN):
            warnings.append("time_too_soon")

    return {
        "place": {"building": building, "building_raw": building_raw, "room": room},
        "arrival_time": arrival_str,
        "missing": missing,
        "warnings": warnings,
    }
