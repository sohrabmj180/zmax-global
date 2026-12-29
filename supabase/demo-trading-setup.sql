-- ZMAX Global Demo Trading schema. Run once in Supabase SQL Editor.
create table if not exists public.demo_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 balance numeric(18,2) not null default 10000 check(balance >= 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.demo_positions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 symbol text not null,
 side text not null check(side in ('BUY','SELL')),
 volume numeric(12,4) not null check(volume > 0 and volume <= 10),
 entry_price numeric(20,8) not null check(entry_price > 0),
 current_price numeric(20,8),
 exit_price numeric(20,8),
 stop_loss numeric(20,8),
 take_profit numeric(20,8),
 spread numeric(16,8) not null default 0,
 margin numeric(18,2) not null default 0,
 unrealized_pnl numeric(18,2) not null default 0,
 realized_pnl numeric(18,2),
 status text not null default 'open' check(status in ('open','closed')),
 opened_at timestamptz not null default now(),
 closed_at timestamptz
);
create index if not exists demo_positions_user_status_idx on public.demo_positions(user_id,status,opened_at desc);
alter table public.demo_accounts enable row level security;
alter table public.demo_positions enable row level security;
drop policy if exists "demo account owner read" on public.demo_accounts;
create policy "demo account owner read" on public.demo_accounts for select to authenticated using(user_id=auth.uid());
drop policy if exists "demo positions owner read" on public.demo_positions;
create policy "demo positions owner read" on public.demo_positions for select to authenticated using(user_id=auth.uid());
revoke all on public.demo_accounts from anon, authenticated;
grant select on public.demo_accounts to authenticated;
revoke all on public.demo_positions from anon, authenticated;
grant select on public.demo_positions to authenticated;
create or replace function public.demo_get_account()
returns public.demo_accounts language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.demo_accounts;
begin
 if auth.uid() is null then raise exception 'برای استفاده از حساب دمو وارد شو.'; end if;
 insert into public.demo_accounts(user_id) values(auth.uid()) on conflict(user_id) do nothing;
 select * into a from public.demo_accounts where user_id=auth.uid();
 return a;
end; $$;
create or replace function public.demo_open_trade(p_symbol text,p_side text,p_volume numeric,p_entry_price numeric,p_stop_loss numeric default null,p_take_profit numeric default null,p_spread numeric default 0)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid(); aid public.demo_accounts; tid uuid; mult numeric:=1; m numeric;
begin
 if uid is null then raise exception 'ابتدا وارد حساب شو.'; end if;
 if upper(p_side) not in ('BUY','SELL') then raise exception 'جهت معامله نامعتبر است.'; end if;
 if p_volume is null or p_volume<=0 or p_volume>10 then raise exception 'حجم باید بین 0.01 تا 10 لات باشد.'; end if;
 if p_entry_price is null or p_entry_price<=0 then raise exception 'قیمت ورود معتبر نیست.'; end if;
 if p_symbol not in ('XAUUSD','XAGUSD','BTCUSD','ETHUSD','EURUSD','GBPUSD','AUDUSD','UKOIL','NAS100','US30') then raise exception 'نماد پشتیبانی نمی‌شود.'; end if;
 if p_symbol='XAUUSD' then mult:=100; elsif p_symbol='XAGUSD' then mult:=5000; elsif p_symbol in ('EURUSD','GBPUSD','AUDUSD') then mult:=100000; elsif p_symbol='UKOIL' then mult:=1000; end if;
 if p_stop_loss is not null and ((upper(p_side)='BUY' and p_stop_loss>=p_entry_price) or (upper(p_side)='SELL' and p_stop_loss<=p_entry_price)) then raise exception 'حد ضرر در سمت نامعتبر قرار دارد.'; end if;
 if p_take_profit is not null and ((upper(p_side)='BUY' and p_take_profit<=p_entry_price) or (upper(p_side)='SELL' and p_take_profit>=p_entry_price)) then raise exception 'حد سود در سمت نامعتبر قرار دارد.'; end if;
 insert into public.demo_accounts(user_id) values(uid) on conflict(user_id) do nothing;
 select * into aid from public.demo_accounts where user_id=uid for update;
 m:=round((p_entry_price*p_volume*mult)/100,2);
 if m>aid.balance then raise exception 'موجودی آزاد برای این حجم کافی نیست.'; end if;
 insert into public.demo_positions(user_id,symbol,side,volume,entry_price,current_price,stop_loss,take_profit,spread,margin)
 values(uid,p_symbol,upper(p_side),p_volume,p_entry_price,p_entry_price,p_stop_loss,p_take_profit,greatest(coalesce(p_spread,0),0),m) returning id into tid;
 return tid;
end; $$;
create or replace function public.demo_close_trade(p_trade_id uuid,p_exit_price numeric)
returns numeric language plpgsql security definer set search_path=public,pg_temp as $$
declare p public.demo_positions; mult numeric:=1; pnl numeric;
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب شو.'; end if;
 select * into p from public.demo_positions where id=p_trade_id and user_id=auth.uid() and status='open' for update;
 if not found then raise exception 'معامله باز پیدا نشد.'; end if;
 if p_exit_price is null or p_exit_price<=0 then raise exception 'قیمت خروج معتبر نیست.'; end if;
 if p.symbol='XAUUSD' then mult:=100; elsif p.symbol='XAGUSD' then mult:=5000; elsif p.symbol in ('EURUSD','GBPUSD','AUDUSD') then mult:=100000; elsif p.symbol='UKOIL' then mult:=1000; end if;
 pnl:=round((p_exit_price-p.entry_price)*p.volume*mult*(case when p.side='BUY' then 1 else -1 end),2);
 update public.demo_positions set status='closed',exit_price=p_exit_price,current_price=p_exit_price,realized_pnl=pnl,unrealized_pnl=0,closed_at=now() where id=p_trade_id;
 update public.demo_accounts set balance=greatest(0,balance+pnl),updated_at=now() where user_id=auth.uid();
 return pnl;
end; $$;
revoke all on function public.demo_get_account() from public,anon;
revoke all on function public.demo_open_trade(text,text,numeric,numeric,numeric,numeric,numeric) from public,anon;
revoke all on function public.demo_close_trade(uuid,numeric) from public,anon;
grant execute on function public.demo_get_account() to authenticated;
grant execute on function public.demo_open_trade(text,text,numeric,numeric,numeric,numeric,numeric) to authenticated;
grant execute on function public.demo_close_trade(uuid,numeric) to authenticated;
