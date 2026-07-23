-- Run this in Supabase Dashboard -> SQL Editor

create table students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  class text,
  roll_no text,
  email text,
  checked_in boolean default false,
  checked_in_at timestamptz,
  created_at timestamptz default now()
);

-- Allow the app to read/write using the public anon key.
-- (Fine for an internal event tool; tighten later if needed.)
alter table students enable row level security;

create policy "Allow all access for now"
on students
for all
using (true)
with check (true);
