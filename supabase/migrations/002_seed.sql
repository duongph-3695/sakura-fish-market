-- Mock / dump data for the prototype. No real business data.
-- Re-runnable: wipes app tables and demo auth users first.

truncate audit_logs, incentive_results, payments, rate_versions, deliveries, trade_adjustments,
  correction_requests, trades, lots, participant_status_history, participants, business_days, items, profiles
  restart identity cascade;

delete from auth.identities where user_id in (select id from auth.users where email like '%@sakura-demo.example.com');
delete from auth.users where email like '%@sakura-demo.example.com';

-- ---------- demo accounts (password for all: Sakura@2026) ----------
do $$
declare u record; uid uuid;
begin
  for u in select * from (values
    ('demo',       'デモ（全ロール）',   array['INTAKE','JUDGE','TRADE','DELIVERY','SETTLEMENT','RULE_ADMIN','SYS_ADMIN']),
    ('intake',     '受付 太郎',         array['INTAKE']),
    ('judge',      '目利き 次郎',       array['JUDGE']),
    ('trade',      '取引 花子',         array['TRADE']),
    ('delivery',   '引渡 三郎',         array['DELIVERY']),
    ('settlement', '照合 部長',         array['SETTLEMENT']),
    ('rule',       '規程 管理者',       array['RULE_ADMIN']),
    ('admin',      'システム 管理者',   array['SYS_ADMIN'])
  ) as t(login, full_name, roles)
  loop
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
      u.login || '@sakura-demo.example.com', extensions.crypt('Sakura@2026', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
      jsonb_build_object('sub', uid::text, 'email', u.login || '@sakura-demo.example.com', 'email_verified', true),
      'email', now(), now(), now());
    insert into profiles (id, email, full_name, roles) values (uid, u.login || '@sakura-demo.example.com', u.full_name, u.roles);
  end loop;
end $$;

-- ---------- items ----------
insert into items (code, name, unit, tax_rate) values
  ('AJI',  'マアジ',     'kg', 8), ('SABA', 'マサバ',   'kg', 8), ('BURI', 'ブリ',     'kg', 8),
  ('IKA',  'スルメイカ', 'kg', 8), ('TAI',  'マダイ',   'kg', 8), ('HIRA', 'ヒラメ',   'kg', 8),
  ('KATSUO','カツオ',    'kg', 8), ('SANMA','サンマ',   'kg', 8);

-- ---------- business days: 12/01–12/09 locked, 12/10 open (Sunday 12/06 closed) ----------
insert into business_days (business_date, status, locked_by, locked_at)
select d::date, 'locked', (select id from profiles where email like 'settlement@%'), d + interval '10 hours'
from generate_series('2026-12-01'::date, '2026-12-09'::date, interval '1 day') d
where extract(dow from d) <> 0;
insert into business_days (business_date) values ('2026-12-10');

-- ---------- participants: 4 kinds, 4 legal bases ----------
insert into participants (code, name, kind, basis_type, basis_no, valid_from, valid_to, status, credit_limit, phone, note) values
  ('W01', '桜浜水産卸 株式会社',   'wholesaler', 'market_registration', '市登-001', '2024-04-01', '2029-03-31', 'active', null, '0465-11-0001', '主要卸'),
  ('W02', '港南魚類 株式会社',     'wholesaler', 'market_registration', '市登-002', '2024-04-01', '2029-03-31', 'active', null, '0465-11-0002', null),
  ('N01', '丸八水産',             'intermediary', 'permit', '許-1021', '2023-04-01', '2028-03-31', 'active', null, '0465-22-1021', null),
  ('N02', '浜田商店',             'intermediary', 'permit', '許-1022', '2023-04-01', '2028-03-31', 'active', null, '0465-22-1022', null),
  ('N03', '魚吉',                 'intermediary', 'permit', '許-1023', '2023-04-01', '2027-01-15', 'active', null, '0465-22-1023', '許可更新 手続き中'),
  ('N04', '山長水産',             'intermediary', 'permit', '許-1024', '2024-04-01', '2029-03-31', 'active', null, '0465-22-1024', null),
  ('N05', '海幸',                 'intermediary', 'permit', '許-1025', '2021-12-01', '2026-11-30', 'expired', null, '0465-22-1025', '許可期限切れ'),
  ('N06', '大漁屋',               'intermediary', 'permit', '許-1026', '2023-04-01', '2028-03-31', 'suspended', null, '0465-22-1026', '代金未納のため一時停止'),
  ('T01', '桜浜スーパー 株式会社', 'trading_participant', 'approval', '承-2001', '2025-04-01', '2027-03-31', 'active', 3000000, '0465-33-2001', null),
  ('T02', '割烹 しおさい',         'trading_participant', 'approval', '承-2002', '2025-04-01', '2027-03-31', 'active', 500000,  '0465-33-2002', null),
  ('T03', 'さくら給食センター',     'trading_participant', 'approval', '承-2003', '2025-12-21', '2026-12-20', 'active', 1200000, '0465-33-2003', '承認期限 間近'),
  ('T04', '浜の宿',               'trading_participant', 'approval', '承-2004', '2024-04-01', '2026-10-31', 'reexam', 800000, '0465-33-2004', '再審査 申請済み'),
  ('B01', '鮮魚 まるとみ',         'buyer', 'site_registration', '買-3001', '2025-01-10', '2027-01-09', 'active', null, '0465-44-3001', null),
  ('B02', '寿司 一心',             'buyer', 'site_registration', '買-3002', '2025-06-01', '2027-05-31', 'active', null, '0465-44-3002', null),
  ('B03', '居酒屋 浜っ子',         'buyer', 'site_registration', '買-3003', '2025-06-01', '2027-05-31', 'active', null, '0465-44-3003', null),
  ('B04', '魚屋 ふくだ',           'buyer', 'site_registration', '買-3004', '2024-02-01', '2026-01-31', 'expired', null, '0465-44-3004', '登録期限切れ');

insert into participant_status_history (participant_id, from_status, to_status, reason, changed_by, changed_at)
select p.id, x.f, x.t, x.r, (select id from profiles where email like 'settlement@%'), x.at::timestamptz
from (values
  ('N05', 'active', 'expired', '許可期限 2026-11-30 到来（自動失効）', '2026-12-01 02:00+09'),
  ('N06', 'active', 'suspended', '10月分 代金未納（督促 2 回）', '2026-11-18 11:20+09'),
  ('T04', 'active', 'expired', '承認期限 2026-10-31 到来', '2026-11-01 02:00+09'),
  ('T04', 'expired', 'reexam', '再審査 申請書 受領', '2026-11-12 14:05+09'),
  ('B04', 'active', 'expired', '登録期限 到来', '2026-02-01 02:00+09')
) as x(code, f, t, r, at) join participants p on p.code = x.code;

-- ---------- rate versions ----------
insert into rate_versions (version_no, rate_percent, min_eligible_amount, effective_from, status, note, drafted_by, drafted_at, approved_by, approved_at) values
  ('v1', 0.300, 100000, '2026-04-01', 'approved', '令和8年度 当初料率', (select id from profiles where email like 'rule@%'), '2026-02-10', (select id from profiles where email like 'settlement@%'), '2026-02-20'),
  ('v2', 0.350, 100000, '2026-10-01', 'approved', '下期 料率改定（業務規程 第18条）', (select id from profiles where email like 'rule@%'), '2026-08-05', (select id from profiles where email like 'settlement@%'), '2026-08-25'),
  ('v3', 0.400, 150000, '2027-04-01', 'draft', '令和9年度 改定案', (select id from profiles where email like 'rule@%'), '2026-12-01', null, null);

-- ---------- lots, trades, deliveries (deterministic pseudo-random) ----------
do $$
declare
  d date; i int; n int; k int; lot_id int; qty numeric; left_qty numeric; tq numeric; price numeric;
  item record; buyer int; ttype text; tid int; tno int; lno int;
  intake uuid := (select id from profiles where email like 'intake@%');
  judge  uuid := (select id from profiles where email like 'judge@%');
  trader uuid := (select id from profiles where email like 'trade@%');
  deliv  uuid := (select id from profiles where email like 'delivery@%');
  buyers_all int[] := array(select id from participants where kind <> 'wholesaler' and status = 'active' order by code);
  buyers_seri int[] := array(select id from participants where kind in ('intermediary','trading_participant') and status = 'active' order by code);
  base_price jsonb := '{"AJI":620,"SABA":380,"BURI":980,"IKA":850,"TAI":1450,"HIRA":2200,"KATSUO":760,"SANMA":540}';
  is_today boolean;
begin
  perform setseed(0.42);
  for d in select business_date from business_days where business_date >= '2026-12-07' order by business_date loop
    is_today := d = '2026-12-10';
    n := case when is_today then 8 else 10 end;
    tno := 0;
    for lno in 1..n loop
      select * into item from items order by random() limit 1;
      qty := (100 + floor(random() * 50) * 10);
      insert into lots (lot_no, business_date, wholesaler_id, item_id, vessel, origin, quantity, available_qty, status, grade,
                        evaluation_note, evaluated_by, evaluated_at, created_by, created_at)
      values ('L' || to_char(d, 'YYYYMMDD') || '-' || lpad(lno::text, 3, '0'), d,
              (select id from participants where code = case when lno % 3 = 0 then 'W02' else 'W01' end),
              item.id, (array['第八桜丸','第三浜栄丸','大漁丸','金比羅丸','福徳丸'])[1 + floor(random()*5)::int],
              (array['桜浜沖','相模湾','伊豆東沖','房総沖'])[1 + floor(random()*4)::int],
              qty, qty, 'received',
              case when is_today and lno > 5 then null else (array['特上','上','中','並'])[1 + floor(random()*4)::int] end,
              case when is_today and lno > 5 then null else (array['鮮度良好','脂のり良','一部 傷あり','サイズ不揃い'])[1 + floor(random()*4)::int] end,
              case when is_today and lno > 5 then null else judge end,
              case when is_today and lno > 5 then null else d + interval '3 hours' end,
              intake, d + interval '2 hours 10 minutes' + lno * interval '4 minutes')
      returning id into lot_id;
      if is_today and lno > 5 then continue; end if;
      update lots set status = 'evaluated' where id = lot_id;
      -- today: leave some stock unsold so the trade screens have something to sell
      left_qty := case when is_today then floor(qty * 0.5) else qty end;
      k := 1 + floor(random() * 3)::int;
      for i in 1..k loop
        exit when left_qty <= 0;
        tq := case when i = k then left_qty else greatest(10, floor(left_qty / (k - i + 1) / 10) * 10) end;
        ttype := case when lno = 4 then 'seri' else 'aitai' end;   -- ~10% せり
        buyer := case when ttype = 'seri' then buyers_seri[1 + floor(random() * array_length(buyers_seri,1))::int]
                      else buyers_all[1 + floor(random() * array_length(buyers_all,1))::int] end;
        price := round((base_price->>item.code)::numeric * (0.85 + random() * 0.3));
        -- respect the 参加上限 of small trading participants in seed data too
        if (select credit_limit from participants where id = buyer) is not null and
           (select coalesce(sum(amount),0) from trades where buyer_id = buyer and business_date = d) + tq * price
             > (select credit_limit from participants where id = buyer) then
          buyer := (select id from participants where code = 'N01');
        end if;
        tno := tno + 1;
        insert into trades (trade_no, business_date, lot_id, trade_type, buyer_id, quantity, unit_price, amount,
                            seri_confirmer, confirmed_by, confirmed_at)
        values ((case when ttype = 'aitai' then 'A' else 'S' end) || to_char(d, 'YYYYMMDD') || '-' || lpad(tno::text, 3, '0'),
                d, lot_id, ttype, buyer, tq, price, round(tq * price),
                case when ttype = 'seri' then '佐藤（せり人）' end, trader,
                d + interval '5 hours' + tno * interval '3 minutes')
        returning id into tid;
        left_qty := left_qty - tq;
        update lots set available_qty = available_qty - tq where id = lot_id;
        -- deliveries: past days fully delivered (sometimes in 2 parts), today partially
        if not is_today then
          if random() < 0.3 then
            insert into deliveries (trade_id, kind, quantity, delivered_by, delivered_at) values
              (tid, 'normal', floor(tq / 2), deliv, d + interval '7 hours'),
              (tid, 'normal', tq - floor(tq / 2), deliv, d + interval '8 hours 20 minutes');
          else
            insert into deliveries (trade_id, kind, quantity, delivered_by, delivered_at)
            values (tid, 'normal', tq, deliv, d + interval '8 hours');
          end if;
        elsif random() < 0.5 then
          insert into deliveries (trade_id, kind, quantity, delivered_by, delivered_at)
          values (tid, 'normal', floor(tq / 2), deliv, d + interval '7 hours');
        end if;
      end loop;
      update lots set status = 'sold_out' where id = lot_id and available_qty = 0;
    end loop;
  end loop;
end $$;

-- one shortage exception on 12/09 (delivered less than traded, with reason)
with t as (select id, quantity from trades where business_date = '2026-12-09' order by id limit 1 offset 2)
update deliveries set quantity = deliveries.quantity - 10 from t where deliveries.trade_id = t.id
  and deliveries.id = (select max(id) from deliveries where trade_id = t.id);
insert into deliveries (trade_id, kind, quantity, note, delivered_by, delivered_at)
select trades.id, 'shortage', 10, '積込時 計量差異（10kg 不足）買受人 了承済み', (select id from profiles where email like 'delivery@%'), '2026-12-09 08:40+09'
from trades where business_date = '2026-12-09' order by trades.id limit 1 offset 2;

-- ---------- corrections ----------
-- (1) approved correction on a LOCKED day → original kept, reverse + delta created
do $$
declare t trades; c int; cur date := '2026-12-09';
begin
  select * into t from trades where business_date = '2026-12-08' and trade_type = 'aitai' order by id limit 1;
  insert into correction_requests (trade_id, reason, before_qty, before_price, after_qty, after_price, status,
    requested_by, requested_at, decided_by, decided_at, decision_note)
  values (t.id, '単価 入力誤り（伝票控えと照合）', t.quantity, t.unit_price, t.quantity, t.unit_price - 20, 'approved',
    (select id from profiles where email like 'trade@%'), '2026-12-09 10:30+09',
    (select id from profiles where email like 'settlement@%'), '2026-12-09 11:05+09', '伝票控え 確認済み')
  returning id into c;
  insert into trade_adjustments (trade_id, correction_id, kind, quantity, amount, applied_business_date, created_at) values
    (t.id, c, 'reverse', -t.quantity, -t.amount, cur, '2026-12-09 11:05+09'),
    (t.id, c, 'delta', t.quantity, round(t.quantity * (t.unit_price - 20)), cur, '2026-12-09 11:05+09');
  update trades set status = 'corrected' where id = t.id;
end $$;

-- (2) pending correction on today's open day (blocks the day lock until decided)
insert into correction_requests (trade_id, reason, before_qty, before_price, after_qty, after_price, requested_by, requested_at)
select trades.id, '数量 訂正（計量やり直し）', quantity, unit_price, quantity - 10, unit_price,
  (select id from profiles where email like 'trade@%'), '2026-12-10 06:15+09'
from trades where business_date = '2026-12-10' and quantity > 20 order by trades.id limit 1;

-- ---------- payments (for 完納奨励金) ----------
insert into payments (participant_id, period, amount, due_date, paid_date)
select p.id, x.period, x.amount, x.due::date, x.paid::date
from (values
  ('N01','2026-10', 4820000, '2026-11-10', '2026-11-09'),
  ('N02','2026-10', 3120000, '2026-11-10', '2026-11-10'),   -- paid ON the due date → eligible
  ('N03','2026-10', 1980000, '2026-11-10', '2026-11-11'),   -- 1 day late, no grace → 0
  ('N04','2026-10', 2650000, '2026-11-10', '2026-11-05'),
  ('N06','2026-10', 1430000, '2026-11-10', null),           -- unpaid
  ('T01','2026-10', 2210000, '2026-11-10', '2026-11-08'),
  ('T02','2026-10',   98000, '2026-11-10', '2026-11-10'),   -- below min eligible amount → 0
  ('T03','2026-10',  760000, '2026-11-10', '2026-11-10'),
  ('B01','2026-10',  340000, '2026-11-10', '2026-11-02'),
  ('B02','2026-10',  285333, '2026-11-10', '2026-11-04'),   -- fractional yen after ×110/100 → floor
  ('N01','2026-11', 5130000, '2026-12-10', '2026-12-08'),
  ('N02','2026-11', 2980000, '2026-12-10', '2026-12-09'),
  ('N03','2026-11', 2240000, '2026-12-10', null),
  ('N04','2026-11', 2410000, '2026-12-10', '2026-12-10'),
  ('T01','2026-11', 2560000, '2026-12-10', '2026-12-07'),
  ('T02','2026-11',  412000, '2026-12-10', '2026-12-11'),
  ('T03','2026-11',  805000, '2026-12-10', '2026-12-09'),
  ('B01','2026-11',  362000, '2026-12-10', '2026-12-03'),
  ('B02','2026-11',  301500, '2026-12-10', '2026-12-10'),
  ('B03','2026-11',  158000, '2026-12-10', '2026-12-05')
) as x(code, period, amount, due, paid) join participants p on p.code = x.code;

-- incentives for 2026-10 already calculated with v2 (2026-11 is left for the demo "calculate" button)
insert into incentive_results (participant_id, period, eligible_amount, overdue_amount, rate_version_id, rate_percent, incentive, calculated_at)
select x.participant_id, '2026-10', x.ontime, x.overdue, rv.id, rv.rate_percent,
       case when x.ontime >= rv.min_eligible_amount then floor(x.ontime * rv.rate_percent / 100 * 110 / 100) else 0 end,
       '2026-11-12 10:00+09'
from (select participant_id,
             coalesce(sum(amount) filter (where paid_date is not null and paid_date <= due_date), 0) ontime,
             coalesce(sum(amount) filter (where paid_date is null or paid_date > due_date), 0) overdue
      from payments where period = '2026-10' group by participant_id) x
cross join (select * from rate_versions where version_no = 'v2') rv;

-- ---------- a few audit rows so the log screen is not empty ----------
insert into audit_logs (at, actor_id, actor_email, action, entity, entity_id, detail)
select b.locked_at, b.locked_by, 'settlement@sakura-demo.example.com', 'DAY_LOCK', 'business_day', b.business_date::text, '{}'::jsonb
from business_days b where b.status = 'locked';
insert into audit_logs (at, actor_id, actor_email, action, entity, entity_id, detail)
select t.confirmed_at, t.confirmed_by, 'trade@sakura-demo.example.com', 'TRADE_CONFIRM', 'trade', t.trade_no,
       jsonb_build_object('type', t.trade_type, 'qty', t.quantity, 'price', t.unit_price)
from trades t;
