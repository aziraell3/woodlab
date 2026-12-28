-- 통계 코드값 — page 는 페이지 코드(exam.quiz), code 는 누른 것의 코드(exam.quiz.body.start). 코드표는 src/features/stats/codes.ts
alter table public.stat_events add column page text, add column code text;

create or replace function public.stat_track(events jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(events) is distinct from 'array' or jsonb_array_length(events) > 30 then
    raise exception 'bad events';
  end if;
  if (select count(*) from public.stat_events where at > now() - interval '1 hour') > 20000 then
    return;
  end if;
  insert into public.stat_events (kind, path, page, code, area, label, source, device, visitor, session, ms)
  select e->>'kind', left(e->>'path', 120), left(e->>'page', 60), left(e->>'code', 120), left(e->>'area', 20), left(e->>'label', 40), left(e->>'source', 80),
         case when e->>'device' in ('pc', 'mobile') then e->>'device' end,
         (e->>'visitor')::uuid, (e->>'session')::uuid,
         least(greatest((e->>'ms')::numeric, 0), 1800000)::integer
  from jsonb_array_elements(events) e
  where e->>'kind' in ('view', 'click', 'stay') and e->>'path' like '/%';
end $$;

-- 읽기: 합계만 돌려줍니다(방문자 번호는 나가지 않음). 날짜는 한국 시간. days=1 이면 오늘을 시간별로
create or replace function public.stat_summary(days integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  with span as (
    select (date_trunc('day', now() at time zone 'Asia/Seoul')
      - make_interval(days => least(greatest(days, 1), 90) - 1)) at time zone 'Asia/Seoul' as since
  ), ev as (
    select e.*, coalesce(e.page, e.path) as screen, to_char(e.at at time zone 'Asia/Seoul', case when days <= 1 then 'HH24' else 'YYYY-MM-DD' end) as bucket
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
      select max(page) as page, max(path) as path, count(*) filter (where kind = 'view') as views, count(*) filter (where kind = 'click') as clicks,
             count(distinct visitor) as visitors, coalesce(sum(ms) filter (where kind = 'stay'), 0) as ms
      from ev group by screen order by views desc limit 100) x),
    'clicks', (select coalesce(jsonb_agg(jsonb_build_object('page', x.page, 'path', x.path, 'area', x.area, 'code', x.code, 'label', x.label, 'n', x.n)
      order by x.n desc, x.code, x.label), '[]') from (
      select max(page) as page, max(path) as path, area, code, case when code is null then label end as label, count(*) as n,
             row_number() over (partition by screen order by count(*) desc, code, case when code is null then label end) as r
      from ev where kind = 'click' group by screen, area, code, case when code is null then label end) x where x.r <= 30),
    'sources', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (
      select source as name, count(*) as n from ev where kind = 'view' and source is not null group by source order by 2 desc limit 20) x),
    'devices', (select coalesce(jsonb_agg(x order by x.n desc, x.name), '[]') from (
      select device as name, count(*) as n from ev where kind = 'view' and device is not null group by device) x)
  )
$$;
