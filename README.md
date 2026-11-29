# SetLog

Track Every Rep
Never lose your progress.

SetLog is a Vite + React + TypeScript web app for gym users who want structure, fast workout logging, and clear progress tracking without relying on a personal trainer.

## Features

- Email/password authentication with Supabase Auth or a local `localStorage` fallback when Supabase is not configured
- Fast onboarding for goal and experience level
- Bottom-tab app shell with Home, Workout, Progress, and Profile
- Prebuilt Push, Pull, Legs, and Full Body plans with YouTube demo embeds
- Live workout session logging with active-set focus, rest timer modal, auto-save, and resume support
- Progress dashboard with history, volume stats, PR count, and an interactive SVG weight progression chart
- Streak tracking and smart progression messaging
- Dark UI system, rounded cards, accent gradient styling, and tactile button interactions

## Tech Stack

- Vite + React + TypeScript
- Lucide React icons
- Supabase Auth & Postgres (optional, with automatic `localStorage` fallback)

## Project Structure

- `src/pages/`: Welcome, Auth, Onboarding, Home, Workout, Progress, and Profile views
- `src/components/`: reusable UI, SVG chart, layout, and workout components
- `src/constants/`: plans and branded copy
- `src/context/`: app state provider
- `src/lib/`: Supabase bootstrap, browser storage adapter, and repositories
- `src/styles/`: dark theme tokens and animations
- `src/types/`: shared data contracts
- `src/utils/`: progression, streak, haptics, and date helpers

## Supabase Setup

1. Copy `.env.example` to `.env`.
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. In Supabase SQL Editor, run the schema below.
4. In Supabase Auth, enable the Email provider.

### SQL Schema

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  age integer not null default 18,
  weight numeric not null default 0,
  height numeric not null default 0,
  goal text not null default 'muscle_gain',
  level text not null default 'beginner',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date timestamptz not null,
  plan_type text not null,
  duration_minutes integer not null,
  exercises jsonb not null,
  total_volume numeric not null default 0,
  completed boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.workouts enable row level security;

create policy "Users can read own profile"
on public.profiles for select
using (auth.uid() = id);

create policy "Users can insert own profile"
on public.profiles for insert
with check (auth.uid() = id);

create policy "Users can update own profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Users can read own workouts"
on public.workouts for select
using (auth.uid() = user_id);

create policy "Users can insert own workouts"
on public.workouts for insert
with check (auth.uid() = user_id);

create policy "Users can update own workouts"
on public.workouts for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
```

## Run

Install dependencies, then start the dev server on port 3000:

```bash
npm install
npm run dev
```

If Supabase variables are not set, SetLog falls back to `localStorage` so you can still preview and use the app instantly.
