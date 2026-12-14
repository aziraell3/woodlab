/* 지메일 읽기 — 브라우저에서 Google 계정으로 연결해 Gmail API 를 바로 부릅니다
 * 권한은 읽기만(gmail.readonly). 토큰은 이 탭의 메모리에만 두고 어디에도 저장하지 않습니다 — 새로고침하면 다시 연결합니다.
 * VITE_GOOGLE_CLIENT_ID 는 Google Cloud Console 의 「웹 애플리케이션」 OAuth 클라이언트 ID 입니다.
 */

const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const API = 'https://gmail.googleapis.com/gmail/v1/users/me/';
const GIS_SRC = 'https://accounts.google.com/gsi/client';
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export const gmailConfigured = Boolean(clientId);

interface TokenResponse { access_token?: string; expires_in?: number; error?: string; error_description?: string }
interface TokenClient { requestAccessToken(overrides?: { prompt?: string }): void }
interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    callback: (r: TokenResponse) => void;
    error_callback?: (e: { type: string; message?: string }) => void;
  }): TokenClient;
  revoke(token: string, done?: () => void): void;
}
declare global {
  interface Window { google?: { accounts: { oauth2: GoogleOAuth2 } } }
}

export class GmailError extends Error {
  constructor(message: string, readonly kind: 'expired' | 'forbidden' | 'cancelled' | 'other') {
    super(message);
  }
}

let token: { value: string; expiresAt: number } | null = null;
let gisLoading: Promise<GoogleOAuth2> | null = null;

function loadGis(): Promise<GoogleOAuth2> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  gisLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GIS_SRC;
    s.async = true;
    s.onload = () => (window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error('Google 로그인 스크립트를 읽지 못했습니다')));
    s.onerror = () => { gisLoading = null; reject(new Error('Google 로그인 스크립트를 내려받지 못했습니다')); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

export function isConnected(): boolean {
  return Boolean(token && token.expiresAt > Date.now() + 60_000);
}

/* 버튼을 누른 순간에 불러야 합니다 — 팝업은 사용자 동작에서만 열립니다 */
export async function connect(): Promise<void> {
  if (!clientId) throw new GmailError('VITE_GOOGLE_CLIENT_ID 가 없습니다', 'other');
  const oauth2 = await loadGis();
  await new Promise<void>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) return reject(new GmailError(r.error_description || r.error || '권한을 받지 못했습니다', 'other'));
        token = { value: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000 };
        resolve();
      },
      error_callback: (e) => reject(new GmailError(e.type === 'popup_closed' ? '연결 창을 닫았습니다' : e.message || e.type, 'cancelled')),
    });
    client.requestAccessToken();
  });
}

export function disconnect(): void {
  if (token) window.google?.accounts.oauth2.revoke(token.value);
  token = null;
}

async function api<T>(path: string, params: Record<string, string | string[] | number | undefined>): Promise<T> {
  if (!isConnected()) throw new GmailError('연결이 끝났습니다. 다시 연결하십시오', 'expired');
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '') continue;
    for (const one of Array.isArray(v) ? v : [v]) qs.append(k, String(one));
  }
  const res = await fetch(API + path + '?' + qs, { headers: { Authorization: 'Bearer ' + token!.value } });
  if (res.status === 401) {
    token = null;
    throw new GmailError('연결이 끝났습니다. 다시 연결하십시오', 'expired');
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => null);
    throw new GmailError(body?.error?.message || 'Gmail API 를 쓸 권한이 없습니다', 'forbidden');
  }
  if (!res.ok) throw new GmailError(`Gmail API 오류 (${res.status})`, 'other');
  return res.json() as Promise<T>;
}

export interface MailSummary {
  id: string;
  threadId: string;
  from: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  date: Date;
  unread: boolean;
}

interface RawMessage {
  id: string;
  threadId: string;
  snippet?: string;
  internalDate?: string;
  labelIds?: string[];
  payload?: { headers?: { name: string; value: string }[] };
}

function decodeEntities(s: string): string {
  return new DOMParser().parseFromString(s, 'text/html').documentElement.textContent ?? s;
}

function parseFrom(v: string): { name: string; email: string } {
  const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(v);
  if (m) return { name: m[1].trim() || m[2], email: m[2] };
  return { name: v.trim(), email: v.trim() };
}

function toSummary(m: RawMessage): MailSummary {
  const header = (n: string) => m.payload?.headers?.find((h) => h.name.toLowerCase() === n)?.value ?? '';
  const from = parseFrom(header('from'));
  return {
    id: m.id,
    threadId: m.threadId,
    from: from.name,
    fromEmail: from.email,
    subject: header('subject') || '(제목 없음)',
    snippet: decodeEntities(m.snippet ?? ''),
    date: new Date(Number(m.internalDate) || Date.now()),
    unread: m.labelIds?.includes('UNREAD') ?? false,
  };
}

export async function getProfile(): Promise<{ emailAddress: string }> {
  return api('profile', {});
}

/* q 는 지메일 검색창과 같은 문법 (예: 'in:inbox is:unread 견적') */
export async function listMessages(q: string, pageToken?: string): Promise<{ mails: MailSummary[]; nextPageToken?: string }> {
  const list = await api<{ messages?: { id: string }[]; nextPageToken?: string }>('messages', { q, maxResults: 20, pageToken });
  const raws = await Promise.all(
    (list.messages ?? []).map((m) => api<RawMessage>('messages/' + m.id, { format: 'metadata', metadataHeaders: ['From', 'Subject'] })),
  );
  return { mails: raws.map(toSummary), nextPageToken: list.nextPageToken };
}

export function gmailWebUrl(threadId: string, account?: string): string {
  return 'https://mail.google.com/mail/' + (account ? '?authuser=' + encodeURIComponent(account) : 'u/0/') + '#all/' + threadId;
}
