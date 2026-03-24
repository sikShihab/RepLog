# SetLog

Track Every Rep
Never lose your progress.

SetLog is a premium-styled Expo + React Native app for gym users who want structure, fast workout logging, and clear progress tracking without relying on a personal trainer.

## Features

- Email/password authentication with Supabase Auth or a local fallback when Supabase is not configured
- Fast onboarding for goal and experience level
- Bottom-tab app shell with Home, Workout, Progress, and Profile
- Prebuilt Push, Pull, Legs, and Full Body plans with YouTube demo embeds
- Live workout session logging with active-set focus, rest timer modal, auto-save, and resume support
- Progress dashboard with history, volume stats, PR count, and a lightweight line chart
- Streak tracking and smart progression messaging
- Premium dark UI system, rounded cards, neon accent styling, and tactile button interactions

## Tech Stack

- Expo + React Native + TypeScript
- Expo Router
- Supabase Auth
- Supabase Postgres
- AsyncStorage for local fallback, caching, and workout resume state
- react-native-gifted-charts for progress charts
- react-native-webview for exercise demo embeds

## Project Structure

- `app/`: route-based screens and navigation shell
- `src/components/`: reusable UI, chart, and workout components
- `src/constants/`: plans and branded copy
- `src/context/`: app state provider
- `src/lib/`: Supabase bootstrap and repositories
- `src/theme/`: colors, spacing, radius, and shadow tokens
- `src/types/`: shared data contracts
- `src/utils/`: progression, streak, and date helpers

## Supabase Setup

1. Copy `.env.example` to `.env`.
2. Fill in your Supabase project URL and anon key.
3. In Supabase SQL Editor, run the schema below.
4. In Supabase Auth, enable the Email provider.
5. For the easiest local dev flow, disable email confirmation in Auth > Providers > Email.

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

Install dependencies, then start Expo:

```bash
npm install
npm run start
```

If Supabase variables are not set, SetLog falls back to local AsyncStorage so you can still preview the app instantly.
