-- ══════════════════════════════════════════
--  SAMS — San Andreas Medical Service
--  Schéma SQL Supabase
--  À exécuter dans : Supabase > SQL Editor
-- ══════════════════════════════════════════

-- 1. PROFILES (rattaché à auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  specialty text,
  role text default 'doctor',
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "Lecture profil propre" on public.profiles for select using (auth.uid() = id);
create policy "Mise à jour profil propre" on public.profiles for update using (auth.uid() = id);
create policy "Lecture tous profils (praticiens)" on public.profiles for select using (auth.role() = 'authenticated');

-- Trigger : crée un profil automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 2. PATIENTS
create table if not exists public.patients (
  id uuid default gen_random_uuid() primary key,
  first_name text not null,
  last_name text not null,
  dob date,
  sex text default 'M',
  blood_type text,
  phone text,
  emergency_contact text,
  specialty text,
  allergies text[] default '{}',
  history text[] default '{}',
  prescriptions jsonb default '[]',
  notes text default '',
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.patients enable row level security;
create policy "Tous les praticiens voient tous les patients" on public.patients
  for select using (auth.role() = 'authenticated');
create policy "Création patient" on public.patients
  for insert with check (auth.role() = 'authenticated');
create policy "Modification patient" on public.patients
  for update using (auth.role() = 'authenticated');
create policy "Suppression patient" on public.patients
  for delete using (auth.role() = 'authenticated');

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;
create trigger patients_updated_at before update on public.patients
  for each row execute procedure public.set_updated_at();


-- 3. VITALS RECORDS
create table if not exists public.vitals_records (
  id uuid default gen_random_uuid() primary key,
  patient_id uuid references public.patients(id) on delete cascade,
  fc numeric,
  spo2 numeric,
  temp numeric,
  fr numeric,
  glyc numeric,
  pas numeric,
  pad numeric,
  recorded_by uuid references public.profiles(id),
  recorded_at timestamptz default now()
);
alter table public.vitals_records enable row level security;
create policy "Accès constantes" on public.vitals_records
  for all using (auth.role() = 'authenticated');


-- 4. CONSULTATIONS
create table if not exists public.consultations (
  id uuid default gen_random_uuid() primary key,
  patient_id uuid references public.patients(id) on delete cascade,
  title text default 'Consultation',
  content text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);
alter table public.consultations enable row level security;
create policy "Accès consultations" on public.consultations
  for all using (auth.role() = 'authenticated');


-- 5. IMAGING
create table if not exists public.imaging (
  id uuid default gen_random_uuid() primary key,
  patient_id uuid references public.patients(id) on delete cascade,
  type text default 'Radiographie',
  zone text,
  report text,
  conclusion text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);
alter table public.imaging enable row level security;
create policy "Accès imagerie" on public.imaging
  for all using (auth.role() = 'authenticated');


-- 6. INDICATORS
create table if not exists public.indicators (
  id uuid default gen_random_uuid() primary key,
  patient_id uuid references public.patients(id) on delete cascade,
  type text,
  content text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);
alter table public.indicators enable row level security;
create policy "Accès indicatifs" on public.indicators
  for all using (auth.role() = 'authenticated');


-- 7. DOCUMENTATION
create table if not exists public.documentation (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  specialty text,
  category text,
  content text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);
alter table public.documentation enable row level security;
create policy "Lecture documentation" on public.documentation
  for select using (auth.role() = 'authenticated');
create policy "Écriture documentation" on public.documentation
  for insert with check (auth.role() = 'authenticated');
create policy "Modification documentation" on public.documentation
  for update using (auth.role() = 'authenticated');
