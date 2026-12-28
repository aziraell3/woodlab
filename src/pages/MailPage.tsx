import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { Tag } from '../components/ui/Tag';
import {
  connect, disconnect, getProfile, gmailConfigured, gmailWebUrl, GmailError, isConnected, listMessages, type MailSummary,
} from '../lib/gmail';
import '../styles/mail.css';

const FILTERS = [
  { key: 'primary', label: '받은편지함', q: 'in:inbox category:primary' },
  { key: 'unread', label: '안 읽음', q: 'in:inbox is:unread' },
  { key: 'starred', label: '별표', q: 'is:starred' },
  { key: 'all', label: '전체', q: '-in:spam -in:trash' },
] as const;
type FilterKey = (typeof FILTERS)[number]['key'];

function formatDate(d: Date): string {
  const now = new Date();
  const p2 = (n: number) => String(n).padStart(2, '0');
  if (d.toDateString() === now.toDateString()) return `오늘 ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}/${d.getDate()}`;
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

function errorText(e: unknown): string {
  if (e instanceof GmailError && e.kind === 'forbidden') return e.message + ' — Google Cloud Console 에서 Gmail API 를 「사용」으로 켰는지 확인하십시오.';
  return e instanceof Error ? e.message : String(e);
}

const SUB = '지메일을 바로 읽습니다 — 읽기만 합니다. 답장 · 보내기는 지메일에서 내가 누릅니다.';

export default function MailPage() {
  const [connected, setConnected] = useState(isConnected());
  const [account, setAccount] = useState('');
  const [filter, setFilter] = useState<FilterKey>('primary');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [mails, setMails] = useState<MailSummary[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const query = [FILTERS.find((f) => f.key === filter)!.q, applied].filter(Boolean).join(' ');

  const latest = useRef(0);
  const load = useCallback(async (pageToken?: string) => {
    const req = ++latest.current;
    setLoading(true);
    setError('');
    if (!pageToken) setMails([]);
    try {
      const r = await listMessages(query, pageToken);
      if (req !== latest.current) return;
      setMails((prev) => (pageToken ? [...prev, ...r.mails] : r.mails));
      setNext(r.nextPageToken);
    } catch (e) {
      if (req !== latest.current) return;
      if (e instanceof GmailError && e.kind === 'expired') setConnected(false);
      setError(errorText(e));
    } finally {
      if (req === latest.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (!connected) return;
    getProfile().then((p) => setAccount(p.emailAddress)).catch(() => {});
  }, [connected]);

  useEffect(() => {
    if (connected) load();
  }, [connected, load]);

  async function onConnect() {
    setError('');
    try {
      await connect();
      setConnected(true);
    } catch (e) {
      setError(errorText(e));
    }
  }

  function onDisconnect() {
    disconnect();
    setConnected(false);
    setAccount('');
    setMails([]);
    setNext(undefined);
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    setApplied(search.trim());
  }

  if (!gmailConfigured) {
    return (
      <>
        <PageHeader title="메일함" sub={SUB} />
        <Card title="지메일 연결 준비가 안 되었습니다">
          <p style={{ margin: 0 }}><code>VITE_GOOGLE_CLIENT_ID</code> 가 없습니다. Google Cloud Console 에서 OAuth 클라이언트 ID 를 만든 뒤 <code>.env.local</code> 과 Vercel 환경변수에 넣으십시오. 순서는 <code>docs/gmail.md</code> 에 있습니다.</p>
        </Card>
      </>
    );
  }

  if (!connected) {
    return (
      <>
        <PageHeader title="메일함" sub={SUB} />
        <Card title="지메일 연결">
          <p style={{ marginTop: 0 }}>Google 계정으로 연결하면 이 화면에서 지메일을 바로 읽습니다. 권한은 <b>읽기만</b> 받습니다.</p>
          <button type="button" className="b main" data-track="connect" onClick={onConnect}>Google 계정 연결</button>
          {error && <p className="note">{error}</p>}
        </Card>
        <div className="tip">연결 권한(토큰)은 이 탭을 연 동안만 브라우저 메모리에 있습니다. 서버 · 수파베이스 · 브라우저 저장소 어디에도 남기지 않습니다. 새로고침하거나 한 시간이 지나면 다시 연결합니다.</div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="메일함" sub={SUB} />
      <div className="mbar">
        <span className="who">{account ? <><b>{account}</b> · 연결됨</> : '연결됨'}</span>
        <span className="acts">
          <button type="button" className="b" data-track="refresh" onClick={() => load()} disabled={loading}>새로고침</button>
          <button type="button" className="b" data-track="disconnect" onClick={onDisconnect}>연결 끊기</button>
        </span>
      </div>

      <div className="filt">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" className={f.key === filter ? 'on' : ''} data-track={'filter-' + f.key} onClick={() => setFilter(f.key)}>{f.label}</button>
        ))}
      </div>
      <form className="msearch" onSubmit={onSearch}>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="지메일 검색과 같습니다 (예: 견적, from:목재상, has:attachment)" aria-label="메일 검색" />
        <button type="submit" data-track="find" className="b">찾기</button>
      </form>

      {error && <p className="note">{error}</p>}

      <div className="ml">
        {mails.map((m) => (
          <div key={m.id} className={'card' + (m.unread ? ' unread' : '')}>
            <div>
              <h2>{m.subject}{m.unread && <> <Tag tone="ex">안 읽음</Tag></>}</h2>
              <div className="meta" title={m.fromEmail}>{formatDate(m.date)} · {m.from}</div>
            </div>
            <div><a className="b" data-track="open" href={gmailWebUrl(m.threadId, account)} target="_blank" rel="noreferrer">지메일에서 열기</a></div>
            {m.snippet && <div className="sum">{m.snippet}</div>}
          </div>
        ))}
      </div>
      {!loading && !error && mails.length === 0 && <div className="empty">맞는 메일이 없습니다.</div>}
      {loading && <div className="empty">불러오는 중…</div>}
      {next && !loading && <div className="mmore"><button type="button" className="b" data-track="more" onClick={() => load(next)}>더 보기</button></div>}

      <div className="tip">메일은 <b>읽기만</b> 합니다. 답장 · 보내기는 「지메일에서 열기」로 지메일 화면에서 내가 누릅니다. 연결 권한은 이 탭의 메모리에만 있고 어디에도 저장하지 않습니다.</div>
    </>
  );
}
