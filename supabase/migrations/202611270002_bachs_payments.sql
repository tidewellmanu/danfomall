-- Danfo Mall: Bachs checkout metadata and payment references.
-- Apply after the existing featured-listings payment migration.
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='payments' and column_name='hubtel_transaction_id')
     and not exists (select 1 from information_schema.columns where table_schema='public' and table_name='payments' and column_name='provider_transaction_id') then
    alter table public.payments rename column hubtel_transaction_id to provider_transaction_id;
  end if;
end $$;
do $$ begin
  if to_regclass('public.payments_hubtel_transaction_unique') is not null and to_regclass('public.payments_provider_transaction_unique') is null then
    alter index public.payments_hubtel_transaction_unique rename to payments_provider_transaction_unique;
  end if;
end $$;
alter table public.payments add column if not exists bachs_checkout_id text;
alter table public.payments add column if not exists bachs_event_id text;
create unique index if not exists payments_bachs_checkout_unique on public.payments(bachs_checkout_id) where bachs_checkout_id is not null;
create unique index if not exists payments_bachs_event_unique on public.payments(bachs_event_id) where bachs_event_id is not null;

-- Replace the legacy RPC definition with a provider-neutral transaction reference.
drop function if exists public.complete_feature_payment(text,text,text,numeric);
create function public.complete_feature_payment(
  p_client_reference text,
  p_provider_transaction_id text,
  p_channel text,
  p_amount numeric
) returns jsonb language plpgsql security definer set search_path=public as $$
declare v_payment public.payments%rowtype; v_listing public.listings%rowtype; v_until timestamptz;
begin
  if p_amount <> 50.00 then raise exception 'Invalid payment amount'; end if;
  select * into v_payment from public.payments where client_reference=p_client_reference for update;
  if not found then raise exception 'Payment reference not found'; end if;
  if v_payment.amount<>50.00 or v_payment.currency<>'NGN' then raise exception 'Payment ledger validation failed'; end if;
  if v_payment.payment_status='completed' then return jsonb_build_object('ok',true,'already_completed',true,'listing_id',v_payment.listing_id); end if;
  select * into v_listing from public.listings where id=v_payment.listing_id for update;
  if not found then raise exception 'Listing not found'; end if;
  v_until:=greatest(coalesce(v_listing.featured_until,now()),now())+interval '7 days';
  update public.payments set payment_status='completed',provider_transaction_id=coalesce(p_provider_transaction_id,provider_transaction_id),channel=coalesce(nullif(p_channel,''),channel),updated_at=now() where id=v_payment.id;
  update public.listings set is_featured=true,featured_until=v_until where id=v_payment.listing_id;
  return jsonb_build_object('ok',true,'already_completed',false,'listing_id',v_payment.listing_id,'featured_until',v_until);
end; $$;
revoke all on function public.complete_feature_payment(text,text,text,numeric) from public,anon,authenticated;
grant execute on function public.complete_feature_payment(text,text,text,numeric) to service_role;
create unique index if not exists payments_provider_transaction_unique on public.payments(provider_transaction_id) where provider_transaction_id is not null;
