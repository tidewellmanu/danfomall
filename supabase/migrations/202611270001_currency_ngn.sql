-- Danfo Mall: NGN currency migration for NEW payment records.
-- Review existing payment history before applying. Do not relabel historical GHS transactions as NGN.
alter table public.payments alter column currency set default 'NGN';
alter table public.payments drop constraint if exists payments_currency_check;
alter table public.payments add constraint payments_currency_check check (currency in ('GHS','NGN'));
