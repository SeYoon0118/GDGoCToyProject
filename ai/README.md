# 오는길에 AI — 요청글 자동 정리

사용자가 쓴 한 문장을 메뉴·가게·장소·시간 칸으로 바꿔 요청 작성 폼을 채워 주는 AI 서버입니다.

> "30분 안에 학관 301 앞으로 메가 아아 두 잔"
> → 메뉴 **아이스 아메리카노 2잔** · 가게 **메가커피** · 건물 **학생회관** · 위치 **301 앞** · 도착 **지금 + 30분**

## 구조

```
앱 ─▶ 백엔드(Spring Boot) ─▶ AI 서버 (POST /ai/parse-request) ─▶ Gemini (1번 호출)
                                     │
                                     └─ 코드 후처리 ─▶ 응답 (parse_request_schema.json)
```

1. **Gemini는 원문 표현만 뽑습니다.** 메뉴·가게 규칙과 장소·시간 규칙을 합친 프롬프트로 한 번만 호출해서 `"아아"`, `"학관"`, `"30분 안에"` 같은 표현을 JSON으로 받습니다.
2. **정리·계산·검증은 코드가 합니다.**
   - 메뉴·가게: 줄임말 풀기(아아 → 아이스 아메리카노), 가게 이름 정리(메가 → 메가커피), 메뉴 유형 분류
   - 장소·시간: 캠퍼스별 건물 목록·별칭 매칭(학관 → 학생회관), 서버 한국 시각 기준 도착 시각 계산, 지난 시간·15분 이내 검증
3. **모르면 비워 둡니다.** 문장에 없는 정보는 지어내지 않고 `missing`에 넣어 화면에서 강조합니다.
4. **AI가 실패해도 요청은 올라갑니다.** 재시도 후에도 실패하면 `status: "fallback"`으로 빈 칸을 돌려주고, 사용자는 직접 입력합니다.

## 폴더

| 파일 | 하는 일 |
|---|---|
| `server.py` | AI 서버 (`POST /ai/parse-request`, `GET /health`) |
| `parse_request.py` | 프롬프트 합치기 → Gemini 호출 → 후처리 → 응답 조립, 재시도·fallback |
| `gemini_client.py` | Gemini API 호출 공통 모듈 |
| `menu_store.py` | 메뉴·가게 후처리 |
| `place_time.py` | 장소·시간 후처리 |
| `prompts/menu_store.md`, `prompts/place_time.md` | Gemini에게 주는 추출 규칙과 예시 |
| `menu_aliases.json`, `store_aliases.json`, `building_aliases.json` | 줄임말·가게·건물 별칭 사전 |
| `campus_buildings.json` | 캠퍼스별 건물 목록 (백엔드 DB와 같은 목록) |
| `parse_request_schema.json` | 프론트·백엔드와 맞춘 요청·응답 형식 (예시 4개 포함) |
| `test_*.py` | 후처리·서버 단위 테스트 (Gemini 호출 없음) |
| `eval/` | 정확도 평가 스크립트와 테스트 문장 (개발용 40개, 평가용 20개) |

## 실행

파이썬 기본 모듈만 써서 따로 설치할 라이브러리가 없습니다. (Python 3.8 이상)

```bash
cd ai
cp .env.example .env          # GEMINI_API_KEY=본인 키 입력 (또는 환경 변수로)
python3 server.py              # http://localhost:8000
curl 127.0.0.1:8000/health     # {"ok": true, "model": "gemini-3.5-flash-lite"}
```

| 환경 변수 | 기본값 | 설명 |
|---|---|---|
| `GEMINI_API_KEY` | (없음) | Gemini API 키. 없으면 `ai/.env`에서 읽음 |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | 사용할 모델 |
| `PORT` | `8000` | 서버 포트 |

배포 환경에서는 백엔드와 같은 VM 안에서만 호출하고, 8000번 포트는 외부에 열지 않습니다. 호출은 재시도까지 최대 약 30초가 걸릴 수 있어 백엔드 호출 제한 시간은 그보다 길게 둡니다.

## API

**`POST /ai/parse-request`**

요청
```json
{"text": "30분 안에 학관 301 앞으로 메가 아아 두 잔", "campus": "수정"}
```
- `campus`: `"수정"` 또는 `"운정그린"`. 그 캠퍼스 건물 목록에서만 매칭합니다.
- `now`(선택): 테스트에서 기준 시각을 고정할 때만 보냅니다. 평소엔 서버가 한국 현재 시각을 씁니다.

응답 (200)
```json
{
  "status": "ok",
  "category": "커피·음료",
  "items": [{"name": "아이스 아메리카노", "qty": 2, "options": []}],
  "store": "메가커피",
  "place": {"building": "학생회관", "building_raw": "학관", "room": "301 앞"},
  "arrival_time": "2026-12-21T16:40:00+09:00",
  "missing": [],
  "warnings": []
}
```
- `missing`: 비어 있어 사용자가 직접 입력해야 하는 칸 (`menu`, `store`, `place`, `time`)
- `warnings`: `place_unmatched`(건물을 목록에서 못 찾음), `time_past`(이미 지난 시간), `time_too_soon`(15분 이내)
- 입력이 잘못되면 400 `{"error": "..."}`

전체 형식은 `parse_request_schema.json`을 참고하세요.

## 테스트와 평가

```bash
cd ai
python3 test_place_time.py && python3 test_menu_store.py && python3 test_parse_request.py   # 단위 테스트
python3 eval/eval_combined.py final    # 평가용 20문장, 실제 Gemini 호출 (약 2분)
```

평가용 문장은 개발용과 겹치지 않게 따로 만들고, 프롬프트를 고정한 뒤 한 번만 측정했습니다.

| 측정 | 메뉴·가게 | 장소·시간 | 응답 시간 | AI 실패 |
|---|---|---|---|---|
| 평가용 20문장 (최종) | 10/10 | 10/10 | 평균 1.4초, 최대 4.5초 | 0건 |
| 개발용 40문장 | 17/20 | 19/20 | 평균 1.7초 | 4건 |

개발용에서 틀린 4건은 모두 무료 사용량 분당 한도(429)로 응답을 받지 못한 경우이고, Gemini가 답한 36문장은 모두 맞았습니다.
