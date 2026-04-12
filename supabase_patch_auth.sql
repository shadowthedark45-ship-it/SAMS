-- ══════════════════════════════════════════
--  SAMS — Patch : username + système de validation
--  À exécuter dans Supabase > SQL Editor
-- ══════════════════════════════════════════

-- Ajouter les colonnes username et status à profiles
alter table public.profiles
  add column if not exists username text unique,
  add column if not exists status text default 'pending';

-- Index sur username pour recherche rapide
create index if not exists profiles_username_idx on public.profiles(username);

-- Politique : les admins voient tous les profils
drop policy if exists "Lecture tous profils (praticiens)" on public.profiles;
create policy "Lecture tous profils authentifiés" on public.profiles
  for select using (auth.role() = 'authenticated');

-- Politique insert : un utilisateur peut créer son profil
create policy "Insertion profil propre" on public.profiles
  for insert with check (auth.uid() = id);

-- Désactiver la confirmation email (inscription sans vrai email)
-- À faire dans Supabase > Authentication > Providers > Email :
--   "Confirm email" → OFF
