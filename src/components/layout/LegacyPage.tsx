import { useEffect, useRef, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from './PageHeader';

/* src/features/legacy/pages/*.js — 옛 workbench 화면 스크립트를 옮긴 모듈 */
export interface LegacyModule {
  title: string;
  sub: string;
  mount: (app: HTMLElement) => void | (() => void);
}

interface Props {
  slug: string;
  mod: LegacyModule;
  /* 돈 묶음 공용 모양(money.css)을 쓰는 화면 */
  money?: boolean;
}

/* mount 가 도는 동안 window · document 에 거는 이벤트에 signal 을 붙여, 화면을 나갈 때 한 번에 걷어 냅니다.
   옛 스크립트는 이벤트를 mount 안에서 바로 겁니다 — 나중에(클릭할 때 등) window · document 에 거는 것은 여기서 잡지 못합니다 */
function withSignal(signal: AbortSignal, run: () => void) {
  const targets: EventTarget[] = [window, document];
  for (const t of targets) {
    const orig = EventTarget.prototype.addEventListener;
    Object.defineProperty(t, 'addEventListener', {
      configurable: true,
      value(type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | AddEventListenerOptions) {
        const o = typeof opts === 'object' ? { ...opts, signal } : { capture: Boolean(opts), signal };
        return orig.call(this, type, fn, o);
      },
    });
  }
  try {
    run();
  } finally {
    for (const t of targets) delete (t as unknown as Record<string, unknown>).addEventListener;
  }
}

/* 아직 React 부품으로 다시 쓰지 않은 화면 — 옛 스크립트가 그리는 HTML 을 그대로 담고, 작업대 안 링크는 라우터로 넘깁니다 */
export function LegacyPage({ slug, mod, money }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ac = new AbortController();
    let dispose: void | (() => void);
    try {
      withSignal(ac.signal, () => { dispose = mod.mount(el); });
    } catch (err) {
      console.error(err);
      el.innerHTML = '<div class="note">이 화면을 그리다 멈췄습니다 — ' + String(err instanceof Error ? err.message : err).replace(/[&<>"]/g, '') + '</div>';
    }
    return () => {
      ac.abort();
      if (typeof dispose === 'function') dispose();
      el.innerHTML = '';
      el.className = '';
    };
  }, [mod]);

  /* 같은 화면 안의 #해시 이동은 브라우저에 맡깁니다(옛 스크립트가 hashchange 로 장면을 바꿈) */
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.('a');
    if (!a || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.startsWith('/workbench/')) return;
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  };

  return (
    <div className={'pg-' + slug + (money ? ' legacy-money' : '')} onClick={onClick}>
      <PageHeader title={mod.title} sub={<span dangerouslySetInnerHTML={{ __html: mod.sub }} />} />
      <div ref={host} />
    </div>
  );
}
