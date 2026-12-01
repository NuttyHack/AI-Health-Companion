-- Professional access requests. Applicants can create and view their own
-- application, but cannot change its review status.
create table if not exists public.professional_applications (
  user_id uuid primary key references auth.users (id) on delete cascade,
  professional_type text not null check (
    professional_type in ('doctor', 'nurse', 'pharmacist', 'clinic', 'pharmacy', 'other')
  ),
  full_name text not null,
  organization_name text not null,
  registration_body text not null,
  registration_number text not null,
  work_email text not null,
  country text not null default 'South Africa',
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected')
  ),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

alter table public.professional_applications enable row level security;

revoke all on public.professional_applications from anon;
grant select, insert on public.professional_applications to authenticated;

drop policy if exists "Applicants can read their own application"
  on public.professional_applications;
create policy "Applicants can read their own application"
  on public.professional_applications
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Applicants can submit their own pending application"
  on public.professional_applications;
create policy "Applicants can submit their own pending application"
  on public.professional_applications
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
  );

-- There is intentionally no applicant UPDATE policy. Review status changes
-- must be made by an authorized reviewer through a trusted admin workflow.
