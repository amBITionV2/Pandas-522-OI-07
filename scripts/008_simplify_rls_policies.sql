-- Completely remove and recreate RLS policies to eliminate infinite recursion
-- This script simplifies policies to avoid any circular dependencies

-- Drop ALL existing policies on capsules table
drop policy if exists "capsules_select_own" on public.capsules;
drop policy if exists "capsules_select_owner" on public.capsules;
drop policy if exists "capsules_select_public" on public.capsules;
drop policy if exists "capsules_select_public_unlocked" on public.capsules;
drop policy if exists "capsules_select_shared" on public.capsules;
drop policy if exists "capsules_select_via_access" on public.capsules;
drop policy if exists "capsules_select_shared_access" on public.capsules;
drop policy if exists "capsules_update_own" on public.capsules;
drop policy if exists "capsules_update_owner" on public.capsules;
drop policy if exists "capsules_update_via_access" on public.capsules;
drop policy if exists "capsules_update_shared_status" on public.capsules;
drop policy if exists "capsules_insert_own" on public.capsules;
drop policy if exists "capsules_insert_owner" on public.capsules;
drop policy if exists "capsules_delete_own" on public.capsules;
drop policy if exists "capsules_delete_owner" on public.capsules;

-- Drop ALL existing policies on capsule_access table
drop policy if exists "capsule_access_select" on public.capsule_access;
drop policy if exists "capsule_access_select_own" on public.capsule_access;
drop policy if exists "capsule_access_insert" on public.capsule_access;
drop policy if exists "capsule_access_insert_any" on public.capsule_access;
drop policy if exists "capsule_access_update" on public.capsule_access;
drop policy if exists "capsule_access_update_own" on public.capsule_access;
drop policy if exists "capsule_access_delete" on public.capsule_access;
drop policy if exists "capsule_access_delete_own" on public.capsule_access;

-- ============================================
-- CAPSULE_ACCESS POLICIES (Simple, no circular refs)
-- ============================================

-- Users can see their own access records
create policy "capsule_access_select_own"
  on public.capsule_access for select
  using (auth.uid() = user_id);

-- Allow service role to insert access records
create policy "capsule_access_insert_any"
  on public.capsule_access for insert
  with check (true);

-- Users can update their own access records
create policy "capsule_access_update_own"
  on public.capsule_access for update
  using (auth.uid() = user_id);

-- Users can delete their own access records
create policy "capsule_access_delete_own"
  on public.capsule_access for delete
  using (auth.uid() = user_id);

-- ============================================
-- CAPSULES POLICIES (Simplified to avoid recursion)
-- ============================================

-- SELECT: Users can view their own capsules
create policy "capsules_select_owner"
  on public.capsules for select
  using (auth.uid() = user_id);

-- SELECT: Users can view capsules shared with them
create policy "capsules_select_shared"
  on public.capsules for select
  using (
    exists (
      select 1 from public.capsule_access
      where capsule_access.capsule_id = capsules.id
      and capsule_access.user_id = auth.uid()
    )
  );

-- SELECT: Anyone can view public unlocked capsules
create policy "capsules_select_public"
  on public.capsules for select
  using (privacy = 'public' and status = 'unlocked');

-- INSERT: Users can create their own capsules
create policy "capsules_insert_owner"
  on public.capsules for insert
  with check (auth.uid() = user_id);

-- UPDATE: Users can update their own capsules (no subqueries!)
create policy "capsules_update_owner"
  on public.capsules for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- UPDATE: Users with shared access can update capsule status
create policy "capsules_update_shared"
  on public.capsules for update
  using (
    exists (
      select 1 from public.capsule_access
      where capsule_access.capsule_id = capsules.id
      and capsule_access.user_id = auth.uid()
    )
  );

-- DELETE: Users can delete their own capsules
create policy "capsules_delete_owner"
  on public.capsules for delete
  using (auth.uid() = user_id);
