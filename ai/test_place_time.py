from datetime import datetime
from place_time import resolve_place_time, KST

def T(h, m): return datetime(2026, 12, 16, h, m, tzinfo=KST)
def abs_(h, m=0, ampm=None): return {"type": "absolute", "hour": h, "minute": m, "ampm": ampm, "offset_min": None}
def rel(n): return {"type": "relative", "hour": None, "minute": None, "ampm": None, "offset_min": n}

cases = [
  ("정식명+9시", {"building_raw":"수정관","room":"301 앞","time_expr":abs_(9)}, "수정", T(8,30),
     {"building":"수정관","arrival_time":"2026-12-16T09:00:00+09:00","missing":[],"warnings":[]}),
  ("별칭 학관", {"building_raw":"학관","room":"1층","time_expr":abs_(12,30)}, "수정", T(11,0),
     {"building":"학생회관","arrival_time":"2026-12-16T12:30:00+09:00","missing":[],"warnings":[]}),
  ("원문에 앞 붙음", {"building_raw":"성신관앞","room":None,"time_expr":rel(30)}, "수정", T(10,0),
     {"building":"성신관","arrival_time":"2026-12-16T10:30:00+09:00","missing":[],"warnings":[]}),
  ("매칭 실패+지난 시간", {"building_raw":"공관","room":"앞","time_expr":abs_(8,0,"am")}, "수정", T(8,40),
     {"building":None,"arrival_time":None,"missing":["place","time"],"warnings":["place_unmatched","time_past"]}),
  ("2시 → 오후", {"building_raw":"A동","room":None,"time_expr":abs_(2)}, "운정그린", T(13,0),
     {"building":"A동","arrival_time":"2026-12-16T14:00:00+09:00","missing":[],"warnings":[]}),
  ("15분 이내", {"building_raw":"과학관","room":None,"time_expr":rel(10)}, "수정", T(10,0),
     {"building":"과학관","arrival_time":"2026-12-16T10:10:00+09:00","missing":[],"warnings":["time_too_soon"]}),
  ("다른 캠퍼스 건물", {"building_raw":"A동","room":None,"time_expr":None}, "수정", T(10,0),
     {"building":None,"arrival_time":None,"missing":["place","time"],"warnings":["place_unmatched"]}),
  ("아무것도 없음", {"building_raw":None,"room":None,"time_expr":None}, "수정", T(10,0),
     {"building":None,"arrival_time":None,"missing":["place","time"],"warnings":[]}),
  ("9:10에 9시 → 지남", {"building_raw":"수정관","room":None,"time_expr":abs_(9)}, "수정", T(9,10),
     {"building":"수정관","arrival_time":None,"missing":["time"],"warnings":["time_past"]}),
  ("8:00에 7시 → 오후 7시", {"building_raw":"수정관","room":None,"time_expr":abs_(7)}, "수정", T(8,0),
     {"building":"수정관","arrival_time":"2026-12-16T19:00:00+09:00","missing":[],"warnings":[]}),
  ("숫자가 문자열", {"building_raw":"수정관","room":None,"time_expr":{"type":"absolute","hour":"9","minute":"30","ampm":None,"offset_min":None}}, "수정", T(8,0),
     {"building":"수정관","arrival_time":"2026-12-16T09:30:00+09:00","missing":[],"warnings":[]}),
  ("time_expr 형식 깨짐", {"building_raw":"수정관","room":None,"time_expr":"9시"}, "수정", T(8,0),
     {"building":"수정관","arrival_time":None,"missing":["time"],"warnings":[]}),
  ("LLM 출력 없음", None, "수정", T(8,0),
     {"building":None,"arrival_time":None,"missing":["place","time"],"warnings":[]}),
  ("room 끝 조사 '으로'", {"building_raw":"수정관","room":"301 앞으로","time_expr":None}, "수정", T(8,0),
     {"building":"수정관","arrival_time":None,"missing":["time"],"warnings":[]}),
]
ok = 0
for name, llm, campus, now, exp in cases:
    r = resolve_place_time(llm, campus, now)
    got = {"building": r["place"]["building"], "arrival_time": r["arrival_time"], "missing": r["missing"], "warnings": r["warnings"]}
    good = got == exp
    ok += good
    print(("OK  " if good else "FAIL"), name, "" if good else f"\n   got={got}\n   exp={exp}")
print(f"{ok}/{len(cases)}")

from place_time import clean_room
room_cases = [("301 앞으로","301 앞"),("1층 라운지로","1층 라운지"),("로비에서","로비"),("앞까지","앞"),
              ("204호에","204호"),("로비","로비"),("통로","통로"),("통로로","통로"),("앞","앞"),("으로","으로"),(None,None)]
rok = 0
for raw, exp in room_cases:
    got = clean_room(raw); good = got == exp; rok += good
    print(("OK  " if good else "FAIL"), "clean_room", repr(raw), "->", repr(got), "" if good else f"(정답 {exp!r})")
print(f"clean_room {rok}/{len(room_cases)}")
