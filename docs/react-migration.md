# 작업대 React 전환 설계

정적 HTML 작업대(`workbench/`)를 Vite + React + TypeScript 프로젝트로 옮기는 설계입니다.
`calc/`는 더 쓰지 않으므로 그대로 두고, 빌드에도 넣지 않습니다.

## 정한 것

| 항목 | 결정 |
|---|---|
| 위치 | 저장소 맨 위에 둡니다. `calc/`·`workbench/`는 빌드 대상이 아닙니다 |
| 도구 | Vite · React · TypeScript · React Router |
| 자료 이름 | 영어로 바꿉니다 (Supabase 테이블·열 이름과 맞추려고). 화면에 보이는 글은 한국어 그대로 |
| 방식 | 단계별. 옛 `workbench/`를 남겨 두고 화면을 하나씩 옮긴 뒤 마지막에 지웁니다 |
| 배포 | Vercel. Supabase는 5단계에서 붙입니다 |

## 지금 구조 (옮기기 전)

- 화면 22개가 모두 `data.js` → `map.js` → `shell.js`를 불러오고 `Shell.boot(제목, 설명, render)`로 그립니다. `render`는 HTML 문자열을 `innerHTML`로 넣습니다.
- `map.js` 하나가 메뉴판·홈·작업대 지도의 근원입니다.
- 자료는 세 갈래입니다.
  - `data.js` (`window.WB`) — 고정 자료
  - `money-parts.js` — 돈 묶음 견본 숫자와 계산
  - `link.js` (`HG`) — 문의·견적·서명. `localStorage`에 저장
- 화면 안 상태를 주소의 `#`에 담습니다 (`quote.html#id/calc`, `proposal.html#id/plan`, `map.html#money`).
- 주먹장 화면은 `../calc/js/dovetail.js`를 직접 불러옵니다. 이 파일은 `window`·`document`에 이벤트를 걸고 해제하지 않습니다.

## 목표 구조

```
woodlab/
├── calc/                     그대로 둠 (빌드에 포함 안 됨)
├── workbench/                옛 정적 판 — 옮기는 동안 비교용, 6단계에서 삭제
├── docs/react-migration.md   이 문서
├── index.html                Vite 진입점
├── package.json · vite.config.ts · tsconfig*.json
├── vercel.json               모든 경로를 index.html로 (SPA)
├── .env.example              VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY
├── public/
│   ├── fonts/                글꼴 woff2 + 라이선스
│   └── favicon.svg · favicon.png
└── src/
    ├── main.tsx · App.tsx    라우터
    ├── config/menu.ts        map.js → 타입 있는 지도. 라우트도 여기서 만듦
    ├── data/                 data.js · cal-data · mail-data · 돈 견본
    ├── lib/                  week · dday · won · num 같은 계산 함수
    ├── store/                link.js의 저장 부분
    │   ├── types.ts          Store 인터페이스 (문의·견적·서명)
    │   ├── localStore.ts     localStorage 구현
    │   └── supabaseStore.ts  같은 인터페이스의 Supabase 구현 (5단계)
    ├── components/
    │   ├── layout/           Shell · Rail · Panel · Topbar · FixBox · PageHeader · Footer
    │   └── ui/               Card · Stat · Tag · TimeBar
    ├── pages/                화면 하나에 파일 하나
    ├── features/dovetail/    dovetail.js 사본 → init(root)/cleanup 형태
    └── styles/               shell.css · money.css · dovetail.css (처음엔 전역 그대로)
```

## 설계 원칙

1. **지도는 하나.** `src/config/menu.ts`의 칸 하나에 `slug · label · icon · path(또는 외부 href) · status · usage · fill · session · what`을 적습니다. 메뉴판·라우트·작업대 지도·홈이 모두 이 파일에서 나옵니다. 페이지 컴포넌트는 `src/pages/registry.ts`에서 slug로 짝짓습니다.
2. **주소.** `BrowserRouter`. `#` 상태는 경로로 옮깁니다.

   | 옛 주소 | 새 주소 |
   |---|---|
   | `index.html` | `/` |
   | `time.html` | `/time` |
   | `map.html#money` | `/map#money` (묶음 강조는 그대로 hash) |
   | `quote.html#id/calc` | `/quote/:id/:tab?` |
   | `proposal.html#id/plan` | `/proposal/:id/:scene?` |
   | `calc-dovetail.html` | `/dovetail` |

3. **모양은 그대로.** `shell.css` 등을 전역 CSS로 옮기고 클래스 이름을 유지합니다. 화면을 다 옮긴 뒤에 CSS 정리를 따로 합니다.
4. **자료 접근은 Store로만.** 화면은 `useStore()`로 문의·견적을 읽고 씁니다. Supabase로 바꿀 때 화면 코드는 건드리지 않습니다.
5. **문자열 HTML 금지.** `innerHTML` + `esc()` 대신 JSX를 씁니다. `esc`는 필요 없어집니다.
6. **주먹장.** 1차는 `dovetail.js`를 `src/features/dovetail/`로 복사해 `init(rootEl)`이 해제 함수를 돌려주게 고치고, 마크업은 JSX로 옮겨 `useEffect`로 붙입니다. 계산·그림을 순수 함수로 나누는 일은 그 뒤에 합니다.

## 자료 이름 (한글 → 영어)

`data.js`

| 옛 이름 | 새 이름 |
|---|---|
| `주인 { 이름, 작업대이름, 소개 }` | `owner { name, workbenchName, intro }` |
| `하루_깨어있는_시간` | `awakeHoursPerDay` |
| `영역 [{ 이름, 설명, 색 }]` | `areas [{ name, description, color }]` |
| `시간 [{ 주, <영역이름>: 시간 }]` | `timeLogs [{ week, hours: { <영역이름>: 시간 } }]` |
| `만든가구 [{ 이름, 나무, 끝난날, 걸린시간, 어려웠던것, 사진 }]` | `works [{ name, wood, finishedOn, duration, hardPart, photo }]` |
| `검색현황 { 기준, 검색어 [{ 검색어, 노출, 클릭, 순위 }] }` | `searchStats { basis, queries [{ query, impressions, clicks, position }] }` |
| `챙길날짜 [{ 날짜, 무엇, 놓치면, 예시 }]` | `dueDates [{ date, what, ifMissed, example }]` |
| `고친기록 [{ 날짜, 무엇, 왜, 칸, 새칸, 추가, 삭제 }]` | `changeLog [{ date, what, why, cells, newCells, added, removed }]` |
| `이번주검토 [{ 볼것, 어디서 }]` | `weeklyReview [{ item, where }]` |

시간 집계의 영역 이름(`훈련`, `자기공부` …)은 사람이 정하는 값이라 키가 아닌 값으로 다룹니다(`hours` 안의 키).
돈 묶음·문의·견적 자료의 이름은 해당 단계에서 이 표에 더합니다.

## 단계

| 단계 | 내용 | 확인 기준 |
|---|---|---|
| 0 | Vite·라우터·전역 CSS·글꼴, Shell 레이아웃, `menu.ts`, 홈·작업대 지도 | 메뉴판·모바일 띠가 옛 판과 같게 보임 |
| 1 | 시간 집계·챙길 날짜·만든 가구·고친 기록·검색 현황·일 메일·내 일정 | 화면 숫자가 옛 판과 같음 |
| 2 | 돈 묶음 7개 (`money-parts.js` → `lib/money.ts`) | 손익·부가세 값 일치 |
| 3 | 문의함·견적·제안서·계약서 (`link.js` → `store/`) | 문의 → 견적 → 서명 → 잠금 흐름 동작 |
| 4 | 주먹장 계산기 | 화면을 오가도 이벤트가 겹치지 않음, SVG·DXF 저장 동작 |
| 5 | Vercel 배포, Supabase 연결 | 다른 기기에서 보낸 문의가 쌓임 |
| 6 | `workbench/` 삭제, `workbench.md` 새 구조로 고침 | — |

2·3단계는 두 번에 나눕니다. 1차는 옛 스크립트를 모듈로 옮겨 React 화면 안에서 그대로 돌리고(아래 「옛 스크립트를 담은 화면」), 2차에서 JSX · `lib/money.ts` · `store/`로 다시 씁니다. 없는 파일(한집 관리자·손님 앱)은 「준비 중」으로 표시합니다.

## 진행 상황

- [x] 0단계 — 2026-12-14. 홈(`/`)·작업대 지도(`/map`)는 옛 판과 같은 모양으로 확인함 (PC·모바일 390px)
- [x] 4단계 중 주먹장 — 2026-12-14 앞당김. `/dovetail`. `calc/js/dovetail.js`를 `src/features/dovetail/`로 복사해 `initDovetail()`이 정리 함수를 돌려주게 고침. 화면을 오가도 이벤트가 하나씩만 남는 것을 확인함
- [x] 메일함 — 2026-12-14. 「일 메일」을 `/mail`로 (docs/gmail.md)
- [x] 1단계 — 2026-12-15. 시간 집계 `/time` · 챙길 날짜 `/dates` · 만든 가구 `/works` · 고친 기록 `/history` · 검색 현황 `/search` · 내 일정 `/calendar`를 JSX로 다시 씀. 내 일정 자료는 `src/data/calendar.ts`(영어 키). 본문 글자가 옛 판과 같음을 확인함(고친 기록은 12-14에 더한 줄만큼 다름)
- [x] 2단계 1차 — 2026-12-15. 돈 칸 · 자금일보 · 받을 돈 · 손익 · 재무상태 · 부가세 · 내 자산(`/money` `/cash` `/receive` `/pl` `/bs` `/vat` `/asset`). 본문 글자가 옛 판과 같음
- [x] 3단계 1차 — 2026-12-15. 문의함 · 견적 · 제안서 · 계약서(`/inbox` `/quote` `/proposal` `/contract`). 본문 글자가 옛 판과 같고, 문의 → 견적 만들기 → `/quote#id` 이동 동작
- [ ] 2단계 2차 — `money-parts.js` → `lib/money.ts` + JSX
- [ ] 3단계 2차 — `link.js` → `store/`(localStorage · Supabase) + JSX
- [ ] 5 · 6단계

이제 메뉴의 모든 칸이 React 주소로 열립니다. 옛 화면을 배포본에 복사하던 `legacyWorkbench` 플러그인은 지웠습니다.

## 옛 스크립트를 담은 화면 (2·3단계 1차)

- `src/features/legacy/` — `link.js`(`HG`) · `money-parts.js`(`MP`)는 옛 파일을 모듈로 바꾼 것이고, `pages/*.js`는 옛 화면의 `Shell.boot(제목, 설명, function (app) { … })` 안쪽을 `mount(app)`으로 옮긴 것입니다. `shell.js`는 옛 `Shell`에서 HTML 문자열 도우미(`esc` · `stat` · `tag` · `card`)만 남겼습니다.
- `src/styles/legacy/` — 옛 화면의 `<style>`과 `money.css`. 화면끼리 같은 클래스 이름을 다르게 써서 `.pg-<slug>`(돈 묶음은 `.legacy-money`) 안에서만 적용되게 감쌌습니다.
- `src/components/layout/LegacyPage.tsx` — 들어올 때 `mount`를 부르고, 그동안 `window` · `document`에 건 이벤트를 나갈 때 한꺼번에 걷어 냅니다. 화면 안의 작업대 링크(`/quote#id` 등)는 라우터로 넘기고, 같은 화면 안의 `#` 이동은 브라우저에 맡깁니다(옛 스크립트가 `hashchange`로 장면을 바꿈).
- `src/pages/legacyPages.ts` — slug마다 스크립트와 css를 화면에 들어갈 때 불러옵니다.
- 옛 링크 `quote.html#id` 같은 것은 `/quote#id`로 바꿔 두었습니다. 저장소에 원본이 없는 `../session5.html` · `../견본_마법_손님앱.html` 링크는 옛 판에서처럼 열리지 않습니다.
- 내 자산의 가림(B 키)은 `body` 대신 화면 안쪽에 표시를 답니다.

## 연결 (2026-12-14)

| 서비스 | 값 |
|---|---|
| Supabase 프로젝트 | `woodlab` · ref `rsqkescrccihiwpflxxt` · 서울(ap-northeast-2) · [대시보드](https://supabase.com/dashboard/project/rsqkescrccihiwpflxxt) |
| Vercel 프로젝트 | `aziraell3-9629s-projects/woodlab` · 프로덕션 주소 https://woodlab-ten.vercel.app |
| GitHub | `aziraell3/woodlab` 연결됨 — `main`에 push하면 프로덕션, 다른 브랜치는 Preview로 배포 |

- 화면은 `src/lib/supabase.ts`의 `supabase`로 접속합니다. 환경변수가 없으면 `null`이고, 그때는 localStorage 저장소로 동작합니다.
- 환경변수 `VITE_SUPABASE_URL` · `VITE_SUPABASE_PUBLISHABLE_KEY`는 Vercel의 Production · Preview · Development에 모두 넣었습니다. 로컬 값은 `.env.local`에 있습니다(git 제외). 새 컴퓨터에서는 `vercel env pull .env.local`로 받습니다.
- `SUPABASE_DB_PASSWORD`는 `.env.local`에만 있습니다. `supabase link` · `supabase db push` 때 씁니다.
- 테이블은 `supabase/migrations/`에 SQL로 만들고 `supabase db push`로 올립니다(3단계).
- `.vercelignore`로 `.env*` · `calc/` · `workbench/` · `docs/` · `supabase/`는 업로드하지 않습니다.

## 여는 법

```
npm install
npm run dev      # http://localhost:5173
npm run build    # 타입 검사 + dist/ 생성
```

## 옛 판 보기

0단계에서 맨 위 `index.html`이 Vite 진입점이 되므로, 옛 홈은 `workbench/index.html`로 옮겼습니다(`map.js`의 홈 경로도 `index.html`로 고침). `npm run dev` 중에 `http://localhost:5173/workbench/index.html`로 옛 판을 열어 비교할 수 있습니다. 배포본에는 옛 판이 들어가지 않습니다.
글꼴은 옛 판이 계속 쓰도록 `assets/fonts`에 남겨 두고 `public/fonts`로 복사했습니다. 6단계에서 `assets/`를 지웁니다.
