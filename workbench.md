# 작업대 (workbench) 안내

「태중 작업대」는 바오밥목공전문학원 AI 수업의 「내 작업대 예시」 견본을 woodlab에 들여와서 고쳐 쓰는 개인 관리 화면입니다.
시간·일정·만든 가구·돈 칸에 더해 woodlab의 **주먹장 계산기**를 메뉴 하나로 넣었습니다.
화면 속 사람과 자료(이름 「태중」, 가구 PBL 14기 훈련생, 고객·금액·메일)는 모두 견본용 가상 자료입니다.

## 여는 법

빌드 단계는 없습니다. 브라우저로 파일을 열면 됩니다.

- **파일로 열기:** 저장소 맨 위 `index.html`을 더블클릭합니다.
- **로컬 서버로 열기:** 저장소 맨 위에서 `python3 -m http.server 8000`을 실행하고 http://localhost:8000/index.html 을 엽니다. `.claude/launch.json`의 `woodlab` 설정과 같습니다.

## 폴더 구조

```
index.html                 작업대 홈(이번 주). <base href="workbench/"> 로 아래 폴더의 파일을 불러옴
assets/fonts/              글꼴(woff2) — woodlab 전체가 같이 쓰는 자리
  NotoSansKR-VF.woff2        본문 글꼴 Noto Sans KR (가변, 굵기 100~900)
  GmarketSansTTF{Light,Medium,Bold}.woff2   제목 글꼴 G마켓 산스
  OFL-NotoSansKR.txt · OFL-GmarketSans.txt  라이선스 원문 (SIL OFL)
workbench/
  *.html                   화면 하나에 파일 하나 (time, calendar, works, money, calc-dovetail …)
  _새칸_틀.html            새 화면을 만들 때 복사하는 틀
  읽어주세요.html          견본 원래 안내문
  assets/css/
    shell.css              모든 화면이 같이 쓰는 모양 (왼쪽 띠·메뉴판·머리줄·카드·글꼴)
    money.css              돈 묶음 화면 모양
    calc-dovetail.css      주먹장 계산기 모양 (calc/css/dovetail.css 를 .dt 아래로 가둔 사본 + 작업대 색)
  assets/js/
    shell.js               Shell.boot — 왼쪽 띠·메뉴판·머리줄·바닥글을 그림
    link.js · money-parts.js
  data/
    map.js                 작업대 지도 — 메뉴 묶음과 칸 목록 (하나뿐인 지도)
    data.js                내 자료 (window.WB) — 주인 이름, 고친 기록, 화면별 자료
    cal-data.js · mail-data.js
  images/                  사진 자리 (비어 있음)
```

경로 규칙: 화면 파일은 `assets/…`, `data/…`로 상대 경로를 씁니다. 맨 위 `index.html`은 `<base href="workbench/">` 덕분에 같은 경로로 씁니다.
`shell.css`의 글꼴 경로는 `../../../assets/fonts/…`(맨 위 `assets/fonts`)입니다.

## 메뉴 (data/map.js)

| 묶음 | 칸 |
|---|---|
| 나 | 홈 · 이번 주(`../index.html`) · 작업대 지도 · 고친 기록 |
| 시간 | 시간 집계 · 내 일정 |
| 만들기 | 만든 가구 · 제안서 |
| 챙길 것 | 챙길 날짜 · 내 계정(아직) |
| 밖으로 | 내 홈페이지 · 한집 관리자 · 한집 손님 · 검색 현황 · 일 메일 · 문의함 |
| **계산기** | **주먹장(`calc-dovetail.html`)** |
| 돈 | 돈 칸 · 자금일보 · 받을 돈 · 손익 · 재무상태 · 부가세 · 내 자산 · 견적 · 계약서 |

메뉴판·홈·작업대 지도가 모두 `map.js` 하나만 읽습니다.

**새 화면을 넣는 법**
1. `_새칸_틀.html`을 복사해서 화면 파일을 만듭니다.
2. `map.js`의 알맞은 묶음에 칸 한 줄을 더합니다. 적는 값은 slug, label, icon, href, status, usage, fill, session, what입니다.
3. `<body data-slug="…">`에 그 칸의 slug를 적으면, 메뉴판에서 지금 화면으로 표시됩니다.

## 주먹장 계산기 화면 (calc-dovetail.html)

원본 `calc/dovetail.html`은 그대로 두고, 같은 계산기를 작업대 화면 안에 녹였습니다.

- **마크업:** 원본에서 제목 줄과 소개를 뺀 계산기 부분을 `<template id="dovetail-ui">` 안에 `<div class="dt">`로 감싸 두었습니다. `Shell.boot`가 `body`를 새로 그리기 때문에, 그리기 전에 template을 복제해 두었다가 본문에 넣습니다.
- **JS:** 원본과 같은 `../calc/js/dovetail.js`를 그대로 불러옵니다. 화면을 다 그린 뒤 동적으로 붙입니다. 사이드바 검색칸을 건드리지 않도록 dovetail.js는 `.app input`만 다룹니다.
- **CSS:** `calc-dovetail.css`는 `calc/css/dovetail.css`의 모든 선택자 앞에 `.dt`를 붙인 사본입니다. 맨 앞에 shell.css가 새어 들어오는 것을 되돌리는 초기화 블록이 있고, 뒤에 작업대 색(숲빛·원목 갈색)이 덮여 있습니다.
- **미리보기 제목:** 「A형 주먹장 작도 미리보기」처럼 형 이름이 앞에 붙습니다. 이 화면에만 해당합니다.
- **입력값 sticky:** 입력값이 위에 붙을 때 작업대 머리줄 바로 아래에 붙습니다. 화면이 머리줄(`.topbar`) 높이를 재서 `--wb-top`으로 넘기고, 폭이 바뀌면 다시 잽니다. PC는 `--wb-top + 4px`, 모바일은 접힌 막대와 펼친 입력창 모두 `--wb-top`입니다.

**고치는 규칙**
- 작업대 계산기 화면만 바꿀 때는 `workbench/calc-dovetail.html`과 `calc-dovetail.css`만 고칩니다.
- `calc/dovetail.html`은 따로 요청이 있을 때만 고칩니다.
- `calc/js/dovetail.js`는 두 화면이 같이 씁니다. 고치면 양쪽 모두 바뀌므로 둘 다 확인합니다.
- `calc/css/dovetail.css`를 크게 바꾸면 `calc-dovetail.css` 사본도 맞춰야 합니다.

## 글꼴

- **본문:** Noto Sans KR (`--font`)
- **제목:** G마켓 산스 500, Medium (`--font-display`). 대상은 작업대 이름, 메뉴 묶음 제목, 화면 제목, 홈 숫자 카드, 맨 위 로고 글자, 돈 칸 금액입니다.
- **불러오는 법:** 둘 다 `assets/fonts`의 로컬 woff2를 `@font-face`로 불러옵니다. 인터넷 없이도 같은 모양이고, 외부 요청은 없습니다.
- **라이선스:** G마켓 산스는 수정하면 이름을 바꾸라는 조건이 있습니다. woff2 변환은 형식만 바꾼 것이라 이름을 그대로 썼습니다. 서브셋처럼 글꼴 내용을 바꾸면 이름을 바꿔야 할 수 있습니다.

## 모바일

- **맨 위 영역 띠:** 왼쪽 세로 띠가 모바일에서 가로 띠가 됩니다. 메뉴가 화면보다 길면 가로로 밀어서 봅니다.
  - 스크롤바는 숨겼습니다.
  - 더 있는 쪽 끝 18px이 50%까지 흐려집니다(`.rail.more-l` / `.more-r`).
  - 화면을 열면 지금 영역 단추가 가운데로 오게 밀려 있습니다.
  - PC에서 창을 좁게 줄였을 때는 마우스 휠도 가로로 움직입니다.
- **머리줄:** 「‹ 뒤로 · 태중 · 이 화면 고치고 싶어요」 머리줄은 위에 붙어 있습니다.

## 알려진 문제

- **열리지 않는 링크:** 한집 관리자/손님 앱(`../견본_마법_관리자앱.html`, `../견본_마법_손님앱.html`)과 수업 안내(`session5.html`, `session6.html`)는 파일이 없습니다. 견본에서부터 그랬습니다.
- **작업대 지도 가로 밀림:** 작업대 지도 화면은 모바일에서 본문이 화면보다 넓어 화면 전체가 가로로 밀립니다.
- **안내 문구가 사실과 다름:** 화면 곳곳의 「이 작업대는 내 컴퓨터에만 있습니다」, 「공유하지 마십시오」 문구는 견본 원래 문구입니다. 지금은 작업대가 GitHub에 올라가 있어서 사실과 다릅니다.

## 바뀐 기록

- 2026-12-14 · 견본을 `workbench/`로 들여옴. css/js는 `assets/`, 자료는 `data/`, 사진 폴더는 `images/`로 정리하고 홈 `index.html`은 맨 위로 옮김
- 2026-12-14 · 이름 한결 → 태중, 가구 정규 13기 → 가구 PBL 14기
- 2026-12-14 · 「계산기 › 주먹장」 묶음·칸 추가. 원본 계산기를 iframe 없이 화면에 녹임
- 2026-12-14 · 글꼴: 제목 G마켓 산스 500, 본문 Noto Sans KR. 로컬 woff2를 맨 위 `assets/fonts`에 둠
- 2026-12-14 · 작업대 전체를 GitHub에 올림 (`.gitignore` 삭제). 원본 계산기 제목 줄에 ⌂ 홈 버튼
- 2026-12-14 · 주먹장 입력값 sticky를 머리줄 아래로 옮김. 모바일 영역 띠 가로 스크롤과 끝 흐림 추가
