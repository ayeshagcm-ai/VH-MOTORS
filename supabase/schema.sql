create extension if not exists pgcrypto;

create table if not exists public.dealer_purchases (
  id uuid primary key default gen_random_uuid(),
  dealer_name text not null,
  car_make text not null,
  model text not null,
  chassis_no text not null,
  color text not null,
  booking_date date not null,
  promised_delivery_date date not null,
  status text not null check (status in ('Booked', 'Payment Pending', 'Received', 'Cancelled')),
  payment_given numeric(12, 2) not null default 0,
  total_price numeric(12, 2) not null default 0,
  payment_left numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists dealer_purchases_chassis_no_idx on public.dealer_purchases (chassis_no);

create table if not exists public.inventory_sales (
  id uuid primary key default gen_random_uuid(),
  car_make text not null,
  model text not null,
  color text not null,
  chassis_no text not null,
  car_status text not null check (car_status in ('In Stock', 'Booked by Client')),
  client_name text,
  broker_name text,
  payment_type text not null check (payment_type in ('Cash', 'Bank Finance')),
  bank_name text,
  banker_name text,
  client_booking_date date,
  total_sale_price numeric(12, 2) not null default 0,
  amount_received_from_client numeric(12, 2) not null default 0,
  balance_due numeric(12, 2) not null default 0,
  delivery_deadline date,
  comments text,
  receipt_path text,
  created_at timestamptz not null default now()
);

create index if not exists inventory_sales_chassis_no_idx on public.inventory_sales (chassis_no);
create index if not exists inventory_sales_payment_type_idx on public.inventory_sales (payment_type);
create index if not exists inventory_sales_car_status_idx on public.inventory_sales (car_status);

create table if not exists public.bank_finance_cases (
  id uuid primary key default gen_random_uuid(),
  car_make text not null,
  model text not null,
  color text not null,
  chassis_no text not null,
  car_status text not null check (car_status in ('In Process', 'Approved', 'Canceled')),
  client_name text not null,
  bank_name text not null,
  banker_name text,
  client_booking_date date,
  total_sale_price numeric(12, 2) not null default 0,
  amount_received_from_client numeric(12, 2) not null default 0,
  balance_due numeric(12, 2) not null default 0,
  delivery_deadline date,
  comments text,
  bank_document_path text,
  created_at timestamptz not null default now()
);

create index if not exists bank_finance_cases_chassis_no_idx on public.bank_finance_cases (chassis_no);
create index if not exists bank_finance_cases_car_status_idx on public.bank_finance_cases (car_status);
create index if not exists bank_finance_cases_bank_name_idx on public.bank_finance_cases (bank_name);

alter table public.dealer_purchases enable row level security;
alter table public.inventory_sales enable row level security;
alter table public.bank_finance_cases enable row level security;

drop policy if exists "authenticated dealer purchases" on public.dealer_purchases;
create policy "authenticated dealer purchases"
  on public.dealer_purchases
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated inventory sales" on public.inventory_sales;
create policy "authenticated inventory sales"
  on public.inventory_sales
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated bank finance cases" on public.bank_finance_cases;
create policy "authenticated bank finance cases"
  on public.bank_finance_cases
  for all
  to authenticated
  using (true)
  with check (true);

insert into storage.buckets (id, name, public)
values
  ('module2-receipts', 'module2-receipts', true),
  ('module3-documents', 'module3-documents', true)
on conflict (id) do nothing;

drop policy if exists "authenticated upload module2 receipts" on storage.objects;
create policy "authenticated upload module2 receipts"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'module2-receipts')
  with check (bucket_id = 'module2-receipts');

drop policy if exists "authenticated upload module3 documents" on storage.objects;
create policy "authenticated upload module3 documents"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'module3-documents')
  with check (bucket_id = 'module3-documents');
