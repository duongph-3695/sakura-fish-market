-- Business-rule tests for the DB functions. Each case runs inside a sub-block that is
-- always rolled back (raise 'ROLLBACK_OK'), so demo data is never changed.
-- Run in Supabase SQL Editor; the result is one row per case: PASS / FAIL.
create temp table if not exists t_result (no serial, name text, expect text, got text, ok boolean);
truncate t_result;

create or replace function pg_temp.as_user(login text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', (select id from profiles where email = login || '@sakura-demo.example.com'), 'role', 'authenticated')::text, true);
end $$;

-- run sql as user; expect 'OK' or an error prefix like 'BUYER_INELIGIBLE'
create or replace function pg_temp.check_case(p_name text, p_login text, p_sql text, p_expect text) returns void language plpgsql as $$
declare got text;
begin
  begin
    perform pg_temp.as_user(p_login);
    execute p_sql;
    got := 'OK';
    raise exception 'ROLLBACK_OK';
  exception when others then
    if sqlerrm <> 'ROLLBACK_OK' then got := sqlerrm; end if;
  end;
  insert into t_result(name, expect, got, ok) values (p_name, p_expect, left(got, 140), got like p_expect || '%');
end $$;

do $$
declare
  lot int := (select id from lots where business_date = current_business_date() and status = 'evaluated' and available_qty >= 20 order by id limit 1);
  raw_lot int := (select id from lots where business_date = current_business_date() and status = 'received' order by id limit 1);
  avail numeric := (select available_qty from lots where id = (select id from lots where business_date = current_business_date() and status = 'evaluated' and available_qty >= 20 order by id limit 1));
  p_n01 int := (select id from participants where code = 'N01');
  p_n05 int := (select id from participants where code = 'N05');
  p_n06 int := (select id from participants where code = 'N06');
  p_t02 int := (select id from participants where code = 'T02');
  p_b01 int := (select id from participants where code = 'B01');
  p_w01 int := (select id from participants where code = 'W01');
  locked_trade int := (select id from trades where business_date = '2026-12-09' and status = 'confirmed' order by id limit 1);
  pending_corr int := (select id from correction_requests where status = 'pending' limit 1);
begin
  perform pg_temp.check_case('aitai OK (仲卸 N01)', 'trade', format('select confirm_aitai(%s,%s,10,500)', lot, p_n01), 'OK');
  perform pg_temp.check_case('aitai OK (買出人 B01)', 'trade', format('select confirm_aitai(%s,%s,10,500)', lot, p_b01), 'OK');
  perform pg_temp.check_case('BR-PERM-01 許可 expired N05', 'trade', format('select confirm_aitai(%s,%s,10,500)', lot, p_n05), 'BUYER_INELIGIBLE');
  perform pg_temp.check_case('suspended N06', 'trade', format('select confirm_aitai(%s,%s,10,500)', lot, p_n06), 'BUYER_INELIGIBLE');
  perform pg_temp.check_case('wholesaler cannot buy', 'trade', format('select confirm_aitai(%s,%s,10,500)', lot, p_w01), 'BUYER_NOT_ALLOWED');
  perform pg_temp.check_case('参加上限 T02 500k', 'trade', format('select confirm_aitai(%s,%s,%s,100000)', lot, p_t02, least(avail, 10)), 'CREDIT_LIMIT');
  perform pg_temp.check_case('BR-LOT-02 qty > available', 'trade', format('select confirm_aitai(%s,%s,%s,500)', lot, p_n01, avail + 1), 'QTY_EXCEEDED');
  perform pg_temp.check_case('lot not evaluated', 'trade', format('select confirm_aitai(%s,%s,10,500)', raw_lot, p_n01), 'LOT_NOT_EVALUATED');
  perform pg_temp.check_case('role check: judge cannot trade', 'judge', format('select confirm_aitai(%s,%s,10,500)', lot, p_n01), 'PERMISSION_DENIED');
  perform pg_temp.check_case('seri: 買出人 not allowed', 'trade',
    format('select confirm_seri(%s, %L::jsonb, %L)', lot, json_build_array(json_build_object('buyer_id', p_b01, 'quantity', 5, 'unit_price', 500)), '佐藤'), 'BUYER_NOT_ALLOWED');
  perform pg_temp.check_case('seri: 2 winners OK', 'trade',
    format('select * from confirm_seri(%s, %L::jsonb, %L)', lot, json_build_array(json_build_object('buyer_id', p_n01, 'quantity', 5, 'unit_price', 500), json_build_object('buyer_id', (select id from participants where code = 'T01'), 'quantity', 5, 'unit_price', 510)), '佐藤'), 'OK');
  perform pg_temp.check_case('BR-CLOSE-01 cancel on locked day', 'trade', format('select cancel_trade(%s, %L)', locked_trade, 'test'), 'DAY_LOCKED');
  perform pg_temp.check_case('correction on locked day → request OK', 'trade', format('select request_correction(%s, 10, 500, %L)', locked_trade, 'test'), 'OK');
  perform pg_temp.check_case('maker/checker: self approval blocked', 'demo',
    format('select decide_correction((request_correction(%s, 10, 500, %L)).id, true, null)', locked_trade, 'test'), 'SAME_PERSON');
  perform pg_temp.check_case('role check: trade cannot approve', 'trade', format('select decide_correction(%s, true, null)', pending_corr), 'PERMISSION_DENIED');
  perform pg_temp.check_case('approve pending correction (settlement)', 'settlement', format('select decide_correction(%s, true, %L)', pending_corr, 'ok'), 'OK');
  perform pg_temp.check_case('lock blocked by pending correction', 'settlement', format('select lock_business_day(%L)', current_business_date()), 'PENDING_CORRECTION');
  perform pg_temp.check_case('rate: past effective date rejected', 'rule', 'select draft_rate_version(0.5, 0, ''2026-01-01'', null)', 'INVALID_DATE');
  perform pg_temp.check_case('rate: drafter cannot approve own', 'rule', format('select decide_rate_version(%s, true)', (select id from rate_versions where status = 'draft' limit 1)), 'SAME_PERSON');
  perform pg_temp.check_case('participant: expired → active blocked', 'settlement', format('select change_participant_status(%s, %L, %L)', p_n05, 'active', 'x'), 'INVALID_TRANSITION');
  perform pg_temp.check_case('incentive calc 2026-11', 'settlement', 'select * from calculate_incentives(''2026-11'')', 'OK');
  perform pg_temp.check_case('direct table write blocked (RLS)', 'trade', 'set local role authenticated; insert into audit_logs(action, entity) values (''X'',''Y'')', 'permission denied');
  perform pg_temp.check_case('authenticated can read (RLS select)', 'trade', 'set local role authenticated; select 1 / (select count(*) from trades)::int', 'OK');
  perform pg_temp.check_case('anon cannot read', 'trade', 'set local role anon; select count(*) from trades', 'permission denied');
end $$;

-- BR-INC-01 vector check on the seeded 2026-10 results (v2 = 0.350%)
insert into t_result(name, expect, got, ok)
select 'INC ' || p.code, x.expect::text, r.incentive::text, r.incentive = x.expect
from (values ('N01', floor(4820000 * 0.35 / 100 * 110 / 100)), ('N02', floor(3120000 * 0.35 / 100 * 110 / 100)),
             ('N03', 0), ('T02', 0), ('B02', floor(285333 * 0.35 / 100 * 110 / 100)), ('N06', 0)) as x(code, expect)
join participants p on p.code = x.code
join incentive_results r on r.participant_id = p.id and r.period = '2026-10';

-- summary row first, then any failures
select 0 as no, 'TOTAL' as result, count(*) filter (where ok) || ' / ' || count(*) || ' PASS' as name, null as expect, null as got from t_result
union all
select no, 'FAIL', name, expect, got from t_result where not ok
order by no;
