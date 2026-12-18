# 제주대 천원의 아침밥 모아보기

제주대학교 홈페이지에 식당별로 나뉘어 있는 식단표를 한 화면에 모은 비공식 페이지입니다.
맨 위에 그날의 **천원의 아침밥**을 모아 보여 주고, 아래에 식당별 전체 식단을 보여 줍니다.

## 모으는 곳

| 식당 | 원본 | 천원의 아침밥 | 메뉴 수집 |
| --- | --- | --- | --- |
| 학생생활관 6호관 | [fixfirst.htm](https://www.jejunu.ac.kr/camp/stud/foodmenu/fixfirst.htm) + [아이비푸드 주간식단표](https://ibfood8.cafe24.com/default/02/01.php?com_board_id=5) | 월~토, 간편식·일반식 | 자동 (학교 페이지에 없는 날은 업체 식단표 그림을 AI로 읽은 메뉴) |
| 백두관 | [firstfixmenu.htm](https://www.jejunu.ac.kr/camp/stud/foodmenu/firstfixmenu.htm) | 표기 없음 | 자동 |
| 사라캠퍼스 | [secondfixmenu.htm](https://www.jejunu.ac.kr/camp/stud/foodmenu/secondfixmenu.htm) | 없음 | 자동 |

운영시간·가격 같은 안내 문구는 [`scripts/cafeterias.mjs`](scripts/cafeterias.mjs)에 손으로 옮겨 두었습니다 (`CHECKED_AT` 날짜 기준).
학교 안내가 바뀌면 이 파일을 고쳐 주세요.

## 6호관 업체 식단표 그림

6호관 운영 업체(아이비푸드)는 다음 주 식단표를 그 전 주 수·목요일에 그림으로 올리지만, 학교 페이지는 그 주가 돼야 바뀝니다.
수집 작업이 최신 그림 한 장을 `public/data/dorm6-week.jpg` 로 받아 두고([`scripts/ibfood.mjs`](scripts/ibfood.mjs)),
학교 페이지에 아직 없는 날에는 그 그림의 메뉴를 보여 줍니다.

- 그림 속 표는 Gemini 로 읽어 날짜·끼니(간편식/조식/중식/석식)별로 나눕니다 ([`scripts/gemini.mjs`](scripts/gemini.mjs)).
  결과는 `menus.json` 의 `weekImage.read` 에 저장하고, 같은 그림은 다시 읽지 않습니다.
- 읽은 요일 열에 적힌 날짜가 게시글 날짜로 계산한 주와 다르거나, 메뉴를 하나도 못 읽으면 버리고 그림을 그대로 보여 줍니다.
- 화면에는 'AI로 읽은 메뉴'라고 적고 원본 그림 링크를 함께 둡니다 (틀릴 수 있음).
- 설정: 저장소 **Settings → Secrets and variables → Actions** 에서
  - Secret `GEMINI_API_KEY` — [Google AI Studio](https://aistudio.google.com/apikey) 에서 받은 키. 없으면 그림만 보여 줍니다.
  - (선택) Variable `GEMINI_MODEL` — 모델 이름. 비우면 키로 쓸 수 있는 모델 중 가장 새 `gemini-N-flash` 를 고릅니다.

## 고장 알림

수집 워크플로 마지막에 `npm run check` 가 돕니다. 학교 식단이 며칠째 갱신되지 않거나 갱신 실패가 기록되면
실패하고, GitHub 가 저장소 주인에게 실패 메일을 보냅니다. 식단표 그림 읽기 실패는 그림으로 대신 보여 주므로 경고만 남깁니다.

## 공휴일

[`scripts/holidays.mjs`](scripts/holidays.mjs) — 한국천문연구원 달력자료 기준. 임시공휴일이 생기면 추가해 주세요.
공휴일에는 식당마다 '운영 확인'으로 표시합니다.

## 헬스장

체육관 지하 피트니스센터 시간표는 페이지 맨 아래 한 줄로 보여 줍니다 (지금 상태 + 평일 시간표).
값은 [`public/app.js`](public/app.js) 의 `GYM` 에 손으로 옮겨 두었습니다.
출처는 시설물예약시스템 공지 「제주대학교 무료·유료 개방 체육시설 안내('26. 5. 13. 기준)」(표 이미지)와
「피트니스센터(헬스장) 개방 및 이용 안내('23. 3. 6.~)」입니다. 시간이 바뀌면 `GYM.sessions` 를 고쳐 주세요.

## 의견 보내기

[`public/app.js`](public/app.js) 맨 위 `FEEDBACK_URL` 에 구글 설문지 주소를 넣으면 화면 아래에 버튼이 생깁니다.

## 구조

```
scripts/parse.mjs        식단 표(#plannerWrap) → JSON
scripts/scrape.mjs       학교 페이지를 받아 public/data/menus.json 생성
scripts/ibfood.mjs       6호관 업체 게시판 → 최신 주간식단표 그림
scripts/gemini.mjs       주간식단표 그림 → 날짜·끼니별 메뉴 (Gemini)
scripts/cafeterias.mjs   식당 목록·운영 정보
public/                  정적 사이트 (Vercel 이 그대로 배포)
.github/workflows/       하루 세 번 수집, 메뉴가 바뀌었으면 커밋
```

GitHub Actions 가 `menus.json` 을 커밋하면 Vercel 이 자동으로 다시 배포합니다.
한 식당 수집이 실패하면 그 식당은 직전 데이터를 유지하고 화면에 "갱신 실패"를 표시합니다.

## 로컬 실행

```sh
npm test          # 저장된 학교 페이지(test/fixtures)로 파서 확인
npm run scrape    # 실제 학교 페이지에서 수집 (Node 22 이상)
npm run dev       # http://localhost:3000
```

### 인증서 관련

`www.jejunu.ac.kr` 서버가 중간 인증서(Sectigo Public Server Authentication CA DV R36)를 보내지 않아
Node 기본 설정으로는 TLS 검증이 실패합니다. 검증을 끄지 않고, 해당 중간 인증서를
`certs/sectigo-dv-r36.pem` 에 두고 `NODE_EXTRA_CA_CERTS` 로 추가합니다.
(출처: 인증서에 적힌 AIA 주소 `http://crt.sectigo.com/SectigoPublicServerAuthenticationCADVR36.crt`, 2036-03-21 만료)

## 배포 (Vercel)

1. Vercel 에서 이 저장소를 Import → Framework Preset 은 **Other**, 나머지는 기본값
2. `vercel.json` 이 `public/` 을 그대로 배포하도록 설정되어 있습니다.
