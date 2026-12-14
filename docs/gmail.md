# 메일함 — 지메일 연결

메일함(`/mail`)은 브라우저에서 Google 계정으로 연결해 Gmail API를 바로 읽습니다.

- 권한은 읽기만 받습니다(`gmail.readonly`). 답장·보내기는 「지메일에서 열기」로 지메일 화면에서 합니다.
- 연결 권한(토큰)은 그 탭의 메모리에만 있습니다. 서버·Supabase·브라우저 저장소에 남기지 않습니다. 새로고침하거나 1시간이 지나면 다시 연결합니다.
- 코드: `src/lib/gmail.ts`(연결·읽기), `src/pages/MailPage.tsx`(화면)

## Google Cloud 설정 (한 번만)

[Google Cloud Console](https://console.cloud.google.com/)에서 합니다.

1. **프로젝트 만들기** — 위쪽 프로젝트 선택 → 새 프로젝트 → 이름 `woodlab`.
2. **Gmail API 켜기** — API 및 서비스 → 라이브러리 → 「Gmail API」 → 사용.
3. **OAuth 동의 화면** — API 및 서비스 → OAuth 동의 화면(Google 인증 플랫폼).
   - 사용자 유형: **외부**
   - 앱 이름 `태중 작업대`, 지원 이메일·개발자 연락처는 내 메일
   - 데이터 액세스(범위): `.../auth/gmail.readonly` 추가
   - 대상(테스트 사용자): **내 Gmail 주소를 추가**. 게시 상태는 「테스트」 그대로 둡니다
4. **OAuth 클라이언트 ID 만들기** — 사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID.
   - 애플리케이션 유형: **웹 애플리케이션**
   - 승인된 JavaScript 원본:
     - `http://localhost:5173`
     - `https://woodlab-ten.vercel.app`
   - 승인된 리디렉션 URI는 비워 둡니다
5. 만들어진 **클라이언트 ID**(`…apps.googleusercontent.com`)를 복사합니다. 클라이언트 보안 비밀번호(secret)는 쓰지 않습니다.

## 클라이언트 ID 넣기

로컬 — `.env.local`에 한 줄:

```
VITE_GOOGLE_CLIENT_ID=…apps.googleusercontent.com
```

Vercel — Production·Preview·Development에 같은 값:

```
vercel env add VITE_GOOGLE_CLIENT_ID production
vercel env add VITE_GOOGLE_CLIENT_ID preview
vercel env add VITE_GOOGLE_CLIENT_ID development
```

넣은 뒤 개발 서버를 다시 켜고(`npm run dev`), 배포본은 다시 배포해야 반영됩니다.

## 알아둘 것

- **열리는 주소는 등록한 원본뿐입니다.** `http://127.0.0.1:5173`이나 Vercel 미리보기 주소(`woodlab-xxxx-….vercel.app`)는 매번 달라서 연결 창이 `origin_mismatch`로 막힙니다. 로컬은 `localhost`로 여십시오.
- **테스트 모드라 테스트 사용자만 연결됩니다.** 다른 사람이 작업대 주소를 열어도 내 메일은 보이지 않고, 그 사람은 연결할 수 없습니다(각자 자기 계정으로만 연결되는 구조이기도 합니다).
- 연결할 때 「Google에서 확인하지 않은 앱」 경고가 나옵니다. 내가 만든 앱이므로 「계속」을 누르면 됩니다.
- `gmail.readonly`는 Google의 「제한된 범위」입니다. 앱을 일반 공개(게시)하려면 Google 심사가 필요하므로 테스트 모드로 씁니다.
- 연결을 완전히 끊으려면 화면의 「연결 끊기」, 또는 [Google 계정 › 타사 앱](https://myaccount.google.com/connections)에서 앱을 지웁니다.
