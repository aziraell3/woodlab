-- 통계 수집 — track.js 가 보내는 기록(진입 · 클릭 · 머문 시간)
-- 표는 아무도 직접 읽거나 쓰지 못하고, 아래 함수 두 개로만 드나듭니다.
create table public.stat_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('view', 'click', 'stay')),
  path text not null,
  area text,
  label text,
  source text,
  device text,
  visitor uuid not null,
  session uuid not null,
  ms integer
);
create index stat_events_at_idx on public.stat_events (at);

alter table public.stat_events enable row level security;
revoke all on public.stat_events from public, anon, authenticated;

-- 넣기: 한 번에 30건, 글자 길이 제한, 한 시간 2만 건까지만(장난으로 채우는 것 막기)
create function public.stat_track(events jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(events) is distinct from 'array' or jsonb_array_length(events) > 30 then
    raise exception 'bad events';
  end if;
  if (select count(*) from public.stat_events where at > now() - interval '1 hour') > 20000 then
    return;
  end if;
  insert into public.stat_events (kind, path, area, label, source, device, visitor, session, ms)
  select e->>'kind', left(e->>'path', 120), left(e->>'area', 20), left(e->>'label', 40), left(e->>'source', 80),
         case when e->>'device' in ('pc', 'mobile') then e->>'device' end,
         (e->>'visitor')::uuid, (e->>'session')::uuid,
         least(greatest((e->>'ms')::numeric, 0), 1800000)::integer
  from jsonb_array_elements(events) e
  where e->>'kind' in ('view', 'click', 'stay') and e->>'path' like '/%';
end $$;

-- 읽기: 합계만 돌려줍니다(방문자 번호는 나가지 않음). 날짜는 한국 시간. days=1 이면 오늘을 시간별로
create function public.stat_summary(days integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  with span as (
    select (date_trunc('day', now() at time zone 'Asia/Seoul')
      - make_interval(days => least(greatest(days, 1), 90) - 1)) at time zone 'Asia/Seoul' as since
  ), ev as (
    select e.*, to_char(e.at at time zone 'Asia/Seoul', case when days <= 1 then 'HH24' else 'YYYY-MM-DD' end) as bucket
    from public.stat_events e, span where e.at >= span.since
  )
  select jsonb_build_object(
    'totals', (select jsonb_build_object(
      'views', count(*) filter (where kind = 'view'), 'clicks', count(*) filter (where kind = 'click'),
      'visitors', count(distinct visitor), 'sessions', count(distinct session),
      'ms', coalesce(sum(ms) filter (where kind = 'stay'), 0)) from ev),
    'buckets', (select coalesce(jsonb_agg(x order by x.bucket), '[]') from (
      select bucket, count(*) filter (where kind = 'view') as views, count(*) filter (where kind = 'click') as clicks,
             count(distinct visitor) as visitors from ev group by bucket) x),
    'pages', (select coalesce(jsonb_agg(x order by x.views desc, x.clicks desc, x.path), '[]') from (
      select path, count(*) filter (where kind = 'view') as views, count(*) filter (where kind = 'click') as clicks,
             count(distinct visitor) as visitors, coalesce(sum(ms) filter (where kind = 'stay'), 0) as ms
      from ev group by path order by 2 desc limit 100) x),
    'clicks', (select coalesce(jsonb_agg(jsonb_build_object('path', x.path, 'area', x.area, 'label', x.label, 'n', x.n)
      order by x.n desc, x.label), '[]') from (
      select path, area, label, count(*) as n, row_number() over (partition by path order by count(*) desc, label) as r
      from ev where kind = 'click' group by path, area, label) x where x.r <= 30),
    'sources', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (
      select source as name, count(*) as n from ev where kind = 'view' and source is not null group by source order by 2 desc limit 20) x),
    'devices', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (
      select device as name, count(*) as n from ev where kind = 'view' and device is not null group by device) x)
  )
$$;

revoke all on function public.stat_track(jsonb), public.stat_summary(integer) from public;
grant execute on function public.stat_track(jsonb), public.stat_summary(integer) to anon, authenticated;
