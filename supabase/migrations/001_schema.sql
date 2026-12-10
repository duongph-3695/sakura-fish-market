-- Sakura Fish Market prototype — schema + business functions
-- All writes go through SECURITY DEFINER functions that check the caller's role,
-- so the business rules (BR-PERM-01, BR-LOT-02, BR-CLOSE-01, BR-INC-01, GOV-RULE-01)
-- are enforced in the database, not only in the UI.

create extension if not exists pgcrypto;

-- ---------- master / reference ----------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  roles text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists items (
  id serial primary key,
  code text unique not null,
  name text not null,
  unit text not null default 'kg',
  tax_rate numeric(4,2) not null default 8.00
);

create table if not exists business_days (
  business_date date primary key,
  status text not null default 'open' check (status in ('open','locked')),
  locked_by uuid references profiles(id),
  locked_at timestamptz,
  unlock_reason text
);

-- 4 participant kinds with 4 different legal bases (許可 ≠ 承認, trap T2)
create table if not exists participants (
  id serial primary key,
  code text unique not null,
  name text not null,
  kind text not null check (kind in ('wholesaler','intermediary','trading_participant','buyer')),
  basis_type text not null check (basis_type in ('market_registration','permit','approval','site_registration')),
  basis_no text not null,
  valid_from date not null,
  valid_to date not null,
  status text not null default 'active' check (status in ('active','suspended','expired','reexam')),
  credit_limit numeric(14,0),           -- 参加上限 (trading_participant only)
  phone text,
  note text,
  constraint kind_basis check (
    (kind = 'wholesaler' and basis_type = 'market_registration') or
    (kind = 'intermediary' and basis_type = 'permit') or
    (kind = 'trading_participant' and basis_type = 'approval') or
    (kind = 'buyer' and basis_type = 'site_registration'))
);

create table if not exists participant_status_history (
  id bigserial primary key,
  participant_id int not null references participants(id),
  from_status text not null,
  to_status text not null,
  reason text not null,
  changed_by uuid references profiles(id),
  changed_at timestamptz not null default now()
);

-- ---------- lots ----------
create table if not exists lots (
  id serial primary key,
  lot_no text unique not null,
  business_date date not null references business_days(business_date),
  wholesaler_id int not null references participants(id),
  item_id int not null references items(id),
  vessel text,
  origin text,
  quantity numeric(10,1) not null check (quantity > 0),
  available_qty numeric(10,1) not null check (available_qty >= 0),   -- BR-LOT-02
  status text not null default 'received' check (status in ('received','evaluated','sold_out')),
  grade text,
  evaluation_note text,
  evaluated_by uuid references profiles(id),
  evaluated_at timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------- trades (相対取引 = main flow, せり = result entry only) ----------
create table if not exists trades (
  id serial primary key,
  trade_no text unique not null,
  business_date date not null references business_days(business_date),
  lot_id int not null references lots(id),
  trade_type text not null check (trade_type in ('aitai','seri')),
  buyer_id int not null references participants(id),
  quantity numeric(10,1) not null check (quantity > 0),
  unit_price numeric(10,0) not null check (unit_price > 0),
  amount numeric(14,0) not null,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled','corrected')),
  seri_confirmer text,
  confirmed_by uuid references profiles(id),
  confirmed_at timestamptz not null default now(),
  cancel_reason text
);

create table if not exists correction_requests (
  id serial primary key,
  trade_id int not null references trades(id),
  reason text not null,
  before_qty numeric(10,1) not null,
  before_price numeric(10,0) not null,
  after_qty numeric(10,1) not null,
  after_price numeric(10,0) not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid references profiles(id),
  requested_at timestamptz not null default now(),
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  decision_note text
);

-- reverse / delta rows created when a locked day is corrected (BR-CLOSE-01, trap T4)
create table if not exists trade_adjustments (
  id serial primary key,
  trade_id int not null references trades(id),
  correction_id int references correction_requests(id),
  kind text not null check (kind in ('reverse','delta')),
  quantity numeric(10,1) not null,
  amount numeric(14,0) not null,
  applied_business_date date not null references business_days(business_date),
  created_at timestamptz not null default now()
);

-- ---------- deliveries (multiple per trade, trap T7) ----------
create table if not exists deliveries (
  id serial primary key,
  trade_id int not null references trades(id),
  kind text not null default 'normal' check (kind in ('normal','shortage','return')),
  quantity numeric(10,1) not null check (quantity > 0),
  note text,
  delivered_by uuid references profiles(id),
  delivered_at timestamptz not null default now()
);

-- ---------- 完納奨励金 ----------
create table if not exists rate_versions (
  id serial primary key,
  version_no text unique not null,
  rate_percent numeric(5,3) not null check (rate_percent > 0),
  min_eligible_amount numeric(14,0) not null default 0,
  effective_from date not null,
  status text not null default 'draft' check (status in ('draft','approved','rejected')),
  note text,
  drafted_by uuid references profiles(id),
  drafted_at timestamptz not null default now(),
  approved_by uuid references profiles(id),
  approved_at timestamptz
);

create table if not exists payments (
  id serial primary key,
  participant_id int not null references participants(id),
  period text not null,               -- 'YYYY-MM'
  amount numeric(14,0) not null,
  due_date date not null,
  paid_date date
);

create table if not exists incentive_results (
  id serial primary key,
  participant_id int not null references participants(id),
  period text not null,
  eligible_amount numeric(14,0) not null,
  overdue_amount numeric(14,0) not null,
  rate_version_id int references rate_versions(id),
  rate_percent numeric(5,3),
  incentive numeric(14,0) not null,
  calculated_at timestamptz not null default now(),
  unique (participant_id, period)
);

-- ---------- audit ----------
create table if not exists audit_logs (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb
);

-- ---------- RLS: logged-in staff can read, nobody writes directly ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','items','business_days','participants','participant_status_history',
    'lots','trades','correction_requests','trade_adjustments','deliveries','rate_versions','payments',
    'incentive_results','audit_logs']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists read_authenticated on %I', t);
    execute format('create policy read_authenticated on %I for select to authenticated using (true)', t);
  end loop;
end $$;

-- ---------- helpers ----------
create or replace function require_role(variadic rs text[]) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles p where p.id = auth.uid() and p.active and p.roles && rs) then
    raise exception 'PERMISSION_DENIED: cần vai trò %', array_to_string(rs, ' / ') using errcode = '42501';
  end if;
end $$;

create or replace function write_audit(p_action text, p_entity text, p_entity_id text, p_detail jsonb)
returns void language sql security definer set search_path = public as $$
  insert into audit_logs(actor_id, actor_email, action, entity, entity_id, detail)
  values (auth.uid(), (select email from profiles where id = auth.uid()), p_action, p_entity, p_entity_id, p_detail)
$$;

create or replace function current_business_date() returns date
language sql stable security definer set search_path = public as $$
  select max(business_date) from business_days where status = 'open'
$$;

create or replace function assert_day_open(d date) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from business_days where business_date = d and status = 'open') then
    raise exception 'DAY_LOCKED: 業務日 % đã khóa sổ — chỉ được sửa qua 訂正申請 (reverse/delta)', d;
  end if;
end $$;

-- BR-PERM-01: check eligibility AT THE MOMENT of trade confirmation
create or replace function check_buyer(p_buyer int, p_type text, p_date date, p_amount numeric) returns void
language plpgsql stable security definer set search_path = public as $$
declare b participants; used numeric;
begin
  select * into b from participants where id = p_buyer;
  if not found then raise exception 'BUYER_NOT_FOUND: không tìm thấy người mua'; end if;
  if b.kind = 'wholesaler' then
    raise exception 'BUYER_NOT_ALLOWED: 卸売業者 là bên bán, không được mua';
  end if;
  if p_type = 'seri' and b.kind = 'buyer' then
    raise exception 'BUYER_NOT_ALLOWED: 買出人 không tham gia せり (chỉ 仲卸 / 売買参加者)';
  end if;
  if b.status <> 'active' then
    raise exception 'BUYER_INELIGIBLE: % đang ở trạng thái % — từ chối giao dịch', b.name, b.status;
  end if;
  if p_date < b.valid_from or p_date > b.valid_to then
    raise exception 'BUYER_INELIGIBLE: % của % hết hiệu lực ngày % — từ chối giao dịch',
      case b.basis_type when 'permit' then '許可' when 'approval' then '承認' when 'site_registration' then '登録' else '登録' end,
      b.name, b.valid_to;
  end if;
  if b.kind = 'trading_participant' and b.credit_limit is not null then
    select coalesce(sum(amount),0) into used from trades
      where buyer_id = b.id and business_date = p_date and status <> 'cancelled';
    if used + p_amount > b.credit_limit then
      raise exception 'CREDIT_LIMIT: vượt 参加上限 của % (đã dùng %, thêm %, hạn mức %)', b.name, used, p_amount, b.credit_limit;
    end if;
  end if;
end $$;

create or replace function next_no(prefix text, d date, tbl text) returns text
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if tbl = 'lots' then select count(*) + 1 into n from lots where business_date = d;
  else select count(*) + 1 into n from trades where business_date = d; end if;
  return prefix || to_char(d, 'YYYYMMDD') || '-' || lpad(n::text, 3, '0');
end $$;

-- ---------- lots ----------
create or replace function create_lot(p_wholesaler int, p_item int, p_qty numeric, p_vessel text, p_origin text)
returns lots language plpgsql security definer set search_path = public as $$
declare d date := current_business_date(); l lots;
begin
  perform require_role('INTAKE');
  perform assert_day_open(d);
  if not exists (select 1 from participants where id = p_wholesaler and kind = 'wholesaler' and status = 'active') then
    raise exception 'INVALID_WHOLESALER: chỉ 卸売業者 đang hiệu lực mới được nhập lot';
  end if;
  insert into lots(lot_no, business_date, wholesaler_id, item_id, vessel, origin, quantity, available_qty, created_by)
  values (next_no('L', d, 'lots'), d, p_wholesaler, p_item, p_vessel, p_origin, p_qty, p_qty, auth.uid())
  returning * into l;
  perform write_audit('LOT_CREATE', 'lot', l.lot_no, jsonb_build_object('qty', p_qty));
  return l;
end $$;

-- evaluation is recorded by a human judge; the system only stores it (trap T3)
create or replace function evaluate_lot(p_lot int, p_grade text, p_note text)
returns lots language plpgsql security definer set search_path = public as $$
declare l lots;
begin
  perform require_role('JUDGE');
  select * into l from lots where id = p_lot for update;
  if not found then raise exception 'LOT_NOT_FOUND'; end if;
  perform assert_day_open(l.business_date);
  update lots set grade = p_grade, evaluation_note = p_note, evaluated_by = auth.uid(), evaluated_at = now(),
    status = case when status = 'received' then 'evaluated' else status end
  where id = p_lot returning * into l;
  perform write_audit('LOT_EVALUATE', 'lot', l.lot_no, jsonb_build_object('grade', p_grade));
  return l;
end $$;

-- ---------- trades ----------
create or replace function confirm_trade_internal(p_lot int, p_buyer int, p_qty numeric, p_price numeric, p_type text, p_confirmer text)
returns trades language plpgsql security definer set search_path = public as $$
declare l lots; t trades; amt numeric := round(p_qty * p_price);
begin
  select * into l from lots where id = p_lot for update;
  if not found then raise exception 'LOT_NOT_FOUND'; end if;
  perform assert_day_open(l.business_date);
  if l.status = 'received' then
    raise exception 'LOT_NOT_EVALUATED: lot % chưa có kết quả 目利き — chưa được giao dịch', l.lot_no;
  end if;
  if p_qty > l.available_qty then
    raise exception 'QTY_EXCEEDED: lot % chỉ còn % kg, không đủ % kg', l.lot_no, l.available_qty, p_qty;
  end if;
  perform check_buyer(p_buyer, p_type, l.business_date, amt);
  update lots set available_qty = available_qty - p_qty,
    status = case when available_qty - p_qty = 0 then 'sold_out' else status end
  where id = p_lot;
  insert into trades(trade_no, business_date, lot_id, trade_type, buyer_id, quantity, unit_price, amount, seri_confirmer, confirmed_by)
  values (next_no(case when p_type = 'aitai' then 'A' else 'S' end, l.business_date, 'trades'),
          l.business_date, p_lot, p_type, p_buyer, p_qty, p_price, amt, p_confirmer, auth.uid())
  returning * into t;
  perform write_audit('TRADE_CONFIRM', 'trade', t.trade_no,
    jsonb_build_object('type', p_type, 'lot', l.lot_no, 'buyer', p_buyer, 'qty', p_qty, 'price', p_price));
  return t;
end $$;

create or replace function confirm_aitai(p_lot int, p_buyer int, p_qty numeric, p_price numeric)
returns trades language plpgsql security definer set search_path = public as $$
begin
  perform require_role('TRADE');
  return confirm_trade_internal(p_lot, p_buyer, p_qty, p_price, 'aitai', null);
end $$;

-- せり: only the FINAL result is entered (no OCR / no live auction). Several winners allowed.
create or replace function confirm_seri(p_lot int, p_winners jsonb, p_confirmer text)
returns setof trades language plpgsql security definer set search_path = public as $$
declare w jsonb;
begin
  perform require_role('TRADE');
  if coalesce(trim(p_confirmer), '') = '' then raise exception 'CONFIRMER_REQUIRED: phải nhập người xác nhận せり'; end if;
  if jsonb_array_length(p_winners) = 0 then raise exception 'WINNER_REQUIRED'; end if;
  for w in select * from jsonb_array_elements(p_winners) loop
    return next confirm_trade_internal(p_lot, (w->>'buyer_id')::int, (w->>'quantity')::numeric,
                                       (w->>'unit_price')::numeric, 'seri', p_confirmer);
  end loop;
end $$;

create or replace function cancel_trade(p_trade int, p_reason text)
returns trades language plpgsql security definer set search_path = public as $$
declare t trades;
begin
  perform require_role('TRADE');
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED: phải nhập lý do hủy'; end if;
  select * into t from trades where id = p_trade for update;
  if t.status <> 'confirmed' then raise exception 'INVALID_STATUS: chỉ hủy được giao dịch đang 確定'; end if;
  perform assert_day_open(t.business_date);
  if exists (select 1 from deliveries where trade_id = p_trade) then
    raise exception 'HAS_DELIVERY: đã có giao hàng — dùng 訂正申請 thay vì hủy';
  end if;
  update lots set available_qty = available_qty + t.quantity,
    status = case when status = 'sold_out' then 'evaluated' else status end where id = t.lot_id;
  update trades set status = 'cancelled', cancel_reason = p_reason where id = p_trade returning * into t;
  perform write_audit('TRADE_CANCEL', 'trade', t.trade_no, jsonb_build_object('reason', p_reason));
  return t;
end $$;

-- ---------- corrections (maker / checker) ----------
create or replace function request_correction(p_trade int, p_qty numeric, p_price numeric, p_reason text)
returns correction_requests language plpgsql security definer set search_path = public as $$
declare t trades; c correction_requests;
begin
  perform require_role('TRADE','DELIVERY','SETTLEMENT');
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED: phải nhập lý do sửa'; end if;
  select * into t from trades where id = p_trade;
  if t.status = 'cancelled' then raise exception 'INVALID_STATUS: giao dịch đã hủy'; end if;
  if exists (select 1 from correction_requests where trade_id = p_trade and status = 'pending') then
    raise exception 'PENDING_EXISTS: đã có yêu cầu sửa đang chờ duyệt';
  end if;
  insert into correction_requests(trade_id, reason, before_qty, before_price, after_qty, after_price, requested_by)
  values (p_trade, p_reason, t.quantity, t.unit_price, p_qty, p_price, auth.uid()) returning * into c;
  perform write_audit('CORRECTION_REQUEST', 'trade', t.trade_no, jsonb_build_object('after_qty', p_qty, 'after_price', p_price));
  return c;
end $$;

create or replace function decide_correction(p_id int, p_approve boolean, p_note text)
returns correction_requests language plpgsql security definer set search_path = public as $$
declare c correction_requests; t trades; l lots; locked boolean; cur date := current_business_date();
        new_amt numeric; diff_qty numeric;
begin
  perform require_role('SETTLEMENT');
  select * into c from correction_requests where id = p_id for update;
  if c.status <> 'pending' then raise exception 'INVALID_STATUS: yêu cầu đã được xử lý'; end if;
  if c.requested_by = auth.uid() then raise exception 'SAME_PERSON: người duyệt phải khác người yêu cầu'; end if;
  select * into t from trades where id = c.trade_id for update;
  if not p_approve then
    update correction_requests set status = 'rejected', decided_by = auth.uid(), decided_at = now(), decision_note = p_note
      where id = p_id returning * into c;
    perform write_audit('CORRECTION_REJECT', 'trade', t.trade_no, jsonb_build_object('note', p_note));
    return c;
  end if;
  diff_qty := c.after_qty - c.before_qty;
  select * into l from lots where id = t.lot_id for update;
  if diff_qty > l.available_qty then
    raise exception 'QTY_EXCEEDED: lot % chỉ còn % kg', l.lot_no, l.available_qty;
  end if;
  update lots set available_qty = available_qty - diff_qty,
    status = case when available_qty - diff_qty = 0 then 'sold_out' when status = 'sold_out' then 'evaluated' else status end
    where id = l.id;
  new_amt := round(c.after_qty * c.after_price);
  select status = 'locked' into locked from business_days where business_date = t.business_date;
  if locked then
    -- original row stays immutable: reverse it and add a delta on the current open day
    insert into trade_adjustments(trade_id, correction_id, kind, quantity, amount, applied_business_date)
    values (t.id, c.id, 'reverse', -c.before_qty, -t.amount, cur),
           (t.id, c.id, 'delta', c.after_qty, new_amt, cur);
    update trades set status = 'corrected' where id = t.id;
  else
    update trades set quantity = c.after_qty, unit_price = c.after_price, amount = new_amt where id = t.id;
  end if;
  update correction_requests set status = 'approved', decided_by = auth.uid(), decided_at = now(), decision_note = p_note
    where id = p_id returning * into c;
  perform write_audit('CORRECTION_APPROVE', 'trade', t.trade_no,
    jsonb_build_object('locked_day', locked, 'mode', case when locked then 'reverse+delta' else 'update' end));
  return c;
end $$;

-- ---------- deliveries ----------
create or replace function record_delivery(p_trade int, p_qty numeric, p_kind text, p_note text)
returns deliveries language plpgsql security definer set search_path = public as $$
declare t trades; done numeric; d deliveries;
begin
  perform require_role('DELIVERY');
  select * into t from trades where id = p_trade;
  if t.status = 'cancelled' then raise exception 'INVALID_STATUS: giao dịch đã hủy'; end if;
  if p_kind <> 'normal' and coalesce(trim(p_note), '') = '' then
    raise exception 'REASON_REQUIRED: giao thiếu / trả hàng phải có lý do';
  end if;
  select coalesce(sum(quantity),0) into done from deliveries where trade_id = p_trade and kind in ('normal','shortage');
  if p_kind in ('normal','shortage') and done + p_qty > t.quantity then
    raise exception 'QTY_EXCEEDED: đã giao % / % kg, không thể giao thêm % kg', done, t.quantity, p_qty;
  end if;
  insert into deliveries(trade_id, kind, quantity, note, delivered_by) values (p_trade, p_kind, p_qty, p_note, auth.uid())
  returning * into d;
  perform write_audit('DELIVERY_RECORD', 'trade', t.trade_no, jsonb_build_object('kind', p_kind, 'qty', p_qty));
  return d;
end $$;

-- ---------- participants ----------
create or replace function change_participant_status(p_id int, p_status text, p_reason text)
returns participants language plpgsql security definer set search_path = public as $$
declare p participants; old text;
begin
  perform require_role('SETTLEMENT');
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED: phải nhập lý do'; end if;
  select * into p from participants where id = p_id for update;
  old := p.status;
  if old = p_status then raise exception 'NO_CHANGE'; end if;
  -- FIG-010: expired must go through re-examination before becoming active again
  if old = 'expired' and p_status = 'active' then
    raise exception 'INVALID_TRANSITION: 失効 → phải qua 再審査 trước khi 有効';
  end if;
  update participants set status = p_status where id = p_id returning * into p;
  insert into participant_status_history(participant_id, from_status, to_status, reason, changed_by)
  values (p_id, old, p_status, p_reason, auth.uid());
  perform write_audit('PARTICIPANT_STATUS', 'participant', p.code, jsonb_build_object('from', old, 'to', p_status, 'reason', p_reason));
  return p;
end $$;

-- ---------- business day lock ----------
create or replace function lock_business_day(p_date date)
returns business_days language plpgsql security definer set search_path = public as $$
declare b business_days; nxt date;
begin
  perform require_role('SETTLEMENT');
  if exists (select 1 from correction_requests c join trades t on t.id = c.trade_id
             where t.business_date = p_date and c.status = 'pending') then
    raise exception 'PENDING_CORRECTION: còn 訂正申請 chờ duyệt của ngày này';
  end if;
  update business_days set status = 'locked', locked_by = auth.uid(), locked_at = now()
    where business_date = p_date and status = 'open' returning * into b;
  if not found then raise exception 'INVALID_STATUS: ngày không ở trạng thái mở'; end if;
  -- open the next market day (Sundays closed) so the demo never depends on the wall clock
  nxt := p_date + 1;
  if extract(dow from nxt) = 0 then nxt := nxt + 1; end if;
  insert into business_days(business_date) values (nxt) on conflict do nothing;
  perform write_audit('DAY_LOCK', 'business_day', p_date::text, '{}'::jsonb);
  return b;
end $$;

create or replace function unlock_business_day(p_date date, p_reason text)
returns business_days language plpgsql security definer set search_path = public as $$
declare b business_days;
begin
  perform require_role('SETTLEMENT');
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED: mở khóa phải có lý do'; end if;
  update business_days set status = 'open', unlock_reason = p_reason
    where business_date = p_date and status = 'locked' returning * into b;
  if not found then raise exception 'INVALID_STATUS'; end if;
  perform write_audit('DAY_UNLOCK', 'business_day', p_date::text, jsonb_build_object('reason', p_reason));
  return b;
end $$;

-- ---------- rate versions (GOV-RULE-01) ----------
create or replace function draft_rate_version(p_rate numeric, p_min numeric, p_from date, p_note text)
returns rate_versions language plpgsql security definer set search_path = public as $$
declare r rate_versions; n int;
begin
  perform require_role('RULE_ADMIN');
  if p_from <= current_business_date() then
    raise exception 'INVALID_DATE: ngày hiệu lực phải ở tương lai (không đổi dữ liệu đã chốt)';
  end if;
  select count(*) + 1 into n from rate_versions;
  insert into rate_versions(version_no, rate_percent, min_eligible_amount, effective_from, note, drafted_by)
  values ('v' || n, p_rate, p_min, p_from, p_note, auth.uid()) returning * into r;
  perform write_audit('RATE_DRAFT', 'rate_version', r.version_no, jsonb_build_object('rate', p_rate, 'from', p_from));
  return r;
end $$;

create or replace function decide_rate_version(p_id int, p_approve boolean)
returns rate_versions language plpgsql security definer set search_path = public as $$
declare r rate_versions; cnt int;
begin
  perform require_role('RULE_ADMIN','SETTLEMENT');
  select * into r from rate_versions where id = p_id for update;
  if r.status <> 'draft' then raise exception 'INVALID_STATUS'; end if;
  if r.drafted_by = auth.uid() then raise exception 'SAME_PERSON: người duyệt phải khác người soạn'; end if;
  if p_approve then
    select count(*) into cnt from rate_versions
      where status = 'approved' and extract(year from effective_from) = extract(year from r.effective_from);
    if cnt >= 4 then raise exception 'GOV_RULE_01: đã đủ 4 lần thay đổi tỷ lệ trong năm %', extract(year from r.effective_from); end if;
  end if;
  update rate_versions set status = case when p_approve then 'approved' else 'rejected' end,
    approved_by = auth.uid(), approved_at = now() where id = p_id returning * into r;
  perform write_audit(case when p_approve then 'RATE_APPROVE' else 'RATE_REJECT' end, 'rate_version', r.version_no, '{}'::jsonb);
  return r;
end $$;

-- ---------- 完納奨励金 (BR-INC-01) ----------
-- incentive = floor(on-time paid amount × rate% × 110/100); overdue → 0; no grace period.
create or replace function calculate_incentives(p_period text)
returns setof incentive_results language plpgsql security definer set search_path = public as $$
declare period_end date := (to_date(p_period || '-01', 'YYYY-MM-DD') + interval '1 month - 1 day')::date;
        rv rate_versions;
begin
  perform require_role('SETTLEMENT');
  select * into rv from rate_versions where status = 'approved' and effective_from <= period_end
    order by effective_from desc limit 1;
  if not found then raise exception 'NO_RATE: không có version tỷ lệ hiệu lực cho kỳ %', p_period; end if;
  delete from incentive_results where period = p_period;
  insert into incentive_results(participant_id, period, eligible_amount, overdue_amount, rate_version_id, rate_percent, incentive)
  select x.participant_id, p_period, x.ontime, x.overdue, rv.id, rv.rate_percent,
         case when x.ontime >= rv.min_eligible_amount
              then floor(x.ontime * rv.rate_percent / 100 * 110 / 100) else 0 end
  from (select participant_id,
               coalesce(sum(amount) filter (where paid_date is not null and paid_date <= due_date), 0) as ontime,
               coalesce(sum(amount) filter (where paid_date is null or paid_date > due_date), 0) as overdue
        from payments where period = p_period group by participant_id) x;
  perform write_audit('INCENTIVE_CALC', 'period', p_period, jsonb_build_object('rate_version', rv.version_no));
  return query select * from incentive_results where period = p_period;
end $$;

-- ---------- accounts ----------
create or replace function set_user_roles(p_user uuid, p_roles text[], p_active boolean)
returns profiles language plpgsql security definer set search_path = public as $$
declare p profiles; old text[];
begin
  perform require_role('SYS_ADMIN');
  select roles into old from profiles where id = p_user;
  update profiles set roles = p_roles, active = p_active where id = p_user returning * into p;
  perform write_audit('ROLE_CHANGE', 'account', p.email, jsonb_build_object('from', old, 'to', p_roles, 'active', p_active));
  return p;
end $$;

-- only authenticated users may call the business functions
do $$
declare f text;
begin
  foreach f in array array['create_lot','evaluate_lot','confirm_aitai','confirm_seri','cancel_trade','request_correction',
    'decide_correction','record_delivery','change_participant_status','lock_business_day','unlock_business_day',
    'draft_rate_version','decide_rate_version','calculate_incentives','set_user_roles','current_business_date',
    'confirm_trade_internal','check_buyer','next_no','write_audit','require_role','assert_day_open']
  loop
    execute format('revoke all on function %I from public, anon', f);
  end loop;
end $$;
-- internal helpers: callable only from inside the definer functions above
do $$
declare f text;
begin
  foreach f in array array['confirm_trade_internal','check_buyer','next_no','write_audit','require_role','assert_day_open']
  loop
    execute format('revoke all on function %I from authenticated', f);
  end loop;
end $$;

-- explicit grants: this project does not auto-grant tables created from SQL.
-- authenticated = read only (RLS policy above); writes only through the RPC functions.
grant usage on schema public to authenticated;
grant select on all tables in schema public to authenticated;
grant execute on function create_lot, evaluate_lot, confirm_aitai, confirm_seri, cancel_trade, request_correction,
  decide_correction, record_delivery, change_participant_status, lock_business_day, unlock_business_day,
  draft_rate_version, decide_rate_version, calculate_incentives, set_user_roles, current_business_date to authenticated;
-- defaults left TRUNCATE / TRIGGER / REFERENCES on the API roles: remove them (TRUNCATE bypasses RLS)
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
