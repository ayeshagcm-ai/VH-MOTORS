# VH Motors — Car Dealer -> Inventory -> Bank Finance Tracker

Next.js + Supabase app with shared multi-user data and auth.

## Tech Stack

- Frontend: Next.js (App Router) + React
- Backend/DB/Auth/Storage: Supabase (Postgres, Auth, Storage)

## Required Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Supabase Setup

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
   - Creates all three module tables.
   - Adds RLS policies for authenticated users.
   - Creates storage buckets for receipt/document uploads.

## Run the App

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## What Is Implemented

- Supabase Auth login/sign-up for multi-user shared access.
- Module 1: Dealer Purchase Tracker with full CRUD, status badges, status/dealer filters,
  payment-left auto-calc, and **Move to Inventory** (visible only when status is `Received`).
- Module 2: Inventory & Client Sales Tracker with full CRUD, conditional fields, status/payment
  filters, upload support, summary cards, and **Move to Bank Finance** (visible only when payment
  type is `Bank Finance`).
- Module 3: Bank Finance Tracker with full CRUD, bank/status filters, upload support, and summary
  cards.
- Cross-module copy behavior using `chassis_no` with duplicate warning before copy.
- Independent per-module rows (copy, not move/delete/lock).
