-- OneHub starter schema for Supabase. Apply only after reviewing the RLS policies
-- and configuring private Storage buckets for production use.
create extension if not exists pgcrypto;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  location text,
  education text,
  interests text[] not null default '{}',
  preferred_language text not null default 'English',
  role text not null default 'member' check (role in ('member', 'provider', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains (id) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  unique (domain_id, slug)
);

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles (user_id) on delete cascade,
  name text not null,
  description text not null default '',
  contact_email text,
  contact_phone text,
  location text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected', 'suspended')),
  reviewed_by uuid references public.profiles (user_id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_user_id, name)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references public.providers (id) on delete set null,
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  description text not null default '',
  eligibility text,
  availability text,
  price numeric(12, 2) check (price is null or price >= 0),
  currency_code char(3) not null default 'INR',
  location text,
  source_url text,
  source_name text,
  source_verified_at timestamptz,
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected', 'archived')),
  reviewed_by uuid references public.profiles (user_id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.scholarships (
  service_id uuid primary key references public.services (id) on delete cascade,
  award_amount numeric(12, 2),
  currency_code char(3) not null default 'INR',
  deadline_at timestamptz,
  official_application_url text,
  benefits text,
  instructions text,
  created_at timestamptz not null default now()
);

create table public.courses (
  service_id uuid primary key references public.services (id) on delete cascade,
  level text,
  duration text,
  delivery_mode text,
  enrollment_url text,
  created_at timestamptz not null default now()
);

create table public.internships (
  service_id uuid primary key references public.services (id) on delete cascade,
  organization text,
  role_title text,
  application_deadline timestamptz,
  application_url text,
  created_at timestamptz not null default now()
);

create table public.financial_products (
  service_id uuid primary key references public.services (id) on delete cascade,
  product_type text not null,
  annual_rate_min numeric(7, 4),
  annual_rate_max numeric(7, 4),
  fee_summary text,
  term_summary text,
  official_application_url text,
  created_at timestamptz not null default now()
);

create table public.healthcare_appointments (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete restrict,
  patient_user_id uuid not null references public.profiles (user_id) on delete cascade,
  requested_at timestamptz not null,
  patient_name text not null,
  patient_phone text not null,
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'cancel_requested', 'cancelled', 'completed', 'rejected')),
  provider_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.agricultural_market_prices (
  id uuid primary key default gen_random_uuid(),
  crop_name text not null,
  market_name text not null,
  location text,
  minimum_price numeric(12, 2) not null check (minimum_price >= 0),
  maximum_price numeric(12, 2) not null check (maximum_price >= minimum_price),
  modal_price numeric(12, 2) not null check (modal_price >= 0),
  currency_code char(3) not null default 'INR',
  unit text not null default 'quintal',
  observed_at timestamptz not null,
  source_name text not null,
  source_url text,
  created_at timestamptz not null default now()
);

create table public.agricultural_listings (
  service_id uuid primary key references public.services (id) on delete cascade,
  seller_user_id uuid references public.profiles (user_id) on delete set null,
  crop_name text not null,
  quantity numeric(12, 2),
  quantity_unit text,
  price_per_unit numeric(12, 2),
  contact_instructions text,
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  application_reference text not null unique default ('APP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  status text not null default 'draft' check (status in ('draft', 'in_progress', 'submitted_external', 'submitted_onehub', 'under_review', 'approved', 'rejected', 'withdrawn')),
  submission_channel text not null default 'onehub_draft' check (submission_channel in ('onehub_draft', 'onehub', 'external')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null,
  owner_user_id uuid not null references public.profiles (user_id) on delete cascade,
  storage_path text not null,
  document_type text,
  created_at timestamptz not null default now(),
  unique (application_id, storage_path),
  foreign key (application_id, owner_user_id) references public.applications (id, user_id) on delete cascade
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles (user_id) on delete cascade,
  storage_path text not null unique,
  display_name text not null,
  content_type text,
  document_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.saved_services (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, service_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_user_id uuid not null references public.profiles (user_id) on delete restrict,
  seller_user_id uuid references public.profiles (user_id) on delete set null,
  status text not null default 'initiated' check (status in ('initiated', 'pending', 'confirmed', 'fulfilled', 'cancelled', 'refunded')),
  currency_code char(3) not null default 'INR',
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  item_name text not null,
  quantity numeric(12, 2) not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete restrict,
  user_id uuid not null references public.profiles (user_id) on delete restrict,
  amount numeric(12, 2) not null check (amount >= 0),
  currency_code char(3) not null default 'INR',
  status text not null default 'initiated' check (status in ('initiated', 'pending', 'successful', 'failed', 'refunded')),
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'completed')),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text,
  moderation_status text not null default 'pending' check (moderation_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (service_id, user_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles (user_id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index services_category_status_idx on public.services (category_id, approval_status);
create index services_provider_status_idx on public.services (provider_id, approval_status);
create index providers_owner_idx on public.providers (owner_user_id);
create index appointments_patient_date_idx on public.healthcare_appointments (patient_user_id, requested_at desc);
create index applications_user_created_idx on public.applications (user_id, created_at desc);
create index applications_service_status_idx on public.applications (service_id, status);
create index market_prices_crop_observed_idx on public.agricultural_market_prices (crop_name, observed_at desc);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index payments_user_created_idx on public.payments (user_id, created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.domains enable row level security;
alter table public.categories enable row level security;
alter table public.providers enable row level security;
alter table public.services enable row level security;
alter table public.scholarships enable row level security;
alter table public.courses enable row level security;
alter table public.internships enable row level security;
alter table public.financial_products enable row level security;
alter table public.healthcare_appointments enable row level security;
alter table public.agricultural_market_prices enable row level security;
alter table public.agricultural_listings enable row level security;
alter table public.applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.documents enable row level security;
alter table public.saved_services enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;
alter table public.audit_logs enable row level security;

create policy "Profiles are visible to their owner and admins" on public.profiles
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "Members can create their own member profile" on public.profiles
  for insert to authenticated with check (user_id = auth.uid() and role = 'member');
create policy "Owners can update their profile without changing role" on public.profiles
  for update to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and role = 'member');
create policy "Providers can update their profile without changing role" on public.profiles
  for update to authenticated using (user_id = auth.uid() and role = 'provider')
  with check (user_id = auth.uid() and role = 'provider');
create policy "Admins can manage profiles" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Domains are public" on public.domains for select to anon, authenticated using (true);
create policy "Admins manage domains" on public.domains for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Categories are public" on public.categories for select to anon, authenticated using (true);
create policy "Admins manage categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Approved providers are public" on public.providers for select to anon, authenticated
  using (verification_status = 'approved' or owner_user_id = auth.uid() or public.is_admin());
create policy "Provider owners create pending profiles" on public.providers for insert to authenticated
  with check (owner_user_id = auth.uid() and verification_status = 'pending');
create policy "Providers update own pending profile" on public.providers for update to authenticated
  using (owner_user_id = auth.uid() and verification_status = 'pending')
  with check (owner_user_id = auth.uid() and verification_status = 'pending');
create policy "Admins manage providers" on public.providers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Approved services are public" on public.services for select to anon, authenticated
  using (approval_status = 'approved' or public.is_admin() or exists (
    select 1 from public.providers p where p.id = provider_id and p.owner_user_id = auth.uid()
  ));
create policy "Provider owners submit pending services" on public.services for insert to authenticated
  with check (approval_status = 'pending' and exists (
    select 1 from public.providers p where p.id = provider_id and p.owner_user_id = auth.uid() and p.verification_status = 'approved'
  ));
create policy "Provider owners update pending services" on public.services for update to authenticated
  using (approval_status = 'pending' and exists (
    select 1 from public.providers p where p.id = provider_id and p.owner_user_id = auth.uid()
  ))
  with check (approval_status = 'pending' and exists (
    select 1 from public.providers p where p.id = provider_id and p.owner_user_id = auth.uid()
  ));
create policy "Admins manage services" on public.services for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Approved scholarship details are public" on public.scholarships for select to anon, authenticated
  using (exists (select 1 from public.services s where s.id = service_id and s.approval_status = 'approved') or public.is_admin());
create policy "Admins manage scholarships" on public.scholarships for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Approved course details are public" on public.courses for select to anon, authenticated
  using (exists (select 1 from public.services s where s.id = service_id and s.approval_status = 'approved') or public.is_admin());
create policy "Admins manage courses" on public.courses for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Approved internship details are public" on public.internships for select to anon, authenticated
  using (exists (select 1 from public.services s where s.id = service_id and s.approval_status = 'approved') or public.is_admin());
create policy "Admins manage internships" on public.internships for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Approved financial products are public" on public.financial_products for select to anon, authenticated
  using (exists (select 1 from public.services s where s.id = service_id and s.approval_status = 'approved') or public.is_admin());
create policy "Admins manage financial products" on public.financial_products for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Patients providers and admins can read appointments" on public.healthcare_appointments for select to authenticated
  using (patient_user_id = auth.uid() or public.is_admin() or exists (
    select 1 from public.services s
    join public.providers p on p.id = s.provider_id
    where s.id = service_id and p.owner_user_id = auth.uid()
  ));
create policy "Patients create appointment requests" on public.healthcare_appointments for insert to authenticated
  with check (patient_user_id = auth.uid() and status = 'requested');
create policy "Patients can request appointment cancellation" on public.healthcare_appointments for update to authenticated
  using (patient_user_id = auth.uid() and status in ('requested', 'confirmed'))
  with check (patient_user_id = auth.uid() and status = 'cancel_requested');
create policy "Admins manage appointments" on public.healthcare_appointments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Market prices are public" on public.agricultural_market_prices for select to anon, authenticated using (true);
create policy "Admins manage market prices" on public.agricultural_market_prices for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Approved agricultural listings are public" on public.agricultural_listings for select to anon, authenticated
  using (exists (select 1 from public.services s where s.id = service_id and s.approval_status = 'approved') or seller_user_id = auth.uid() or public.is_admin());
create policy "Owners manage agricultural listings" on public.agricultural_listings for all to authenticated
  using (seller_user_id = auth.uid() or public.is_admin()) with check (seller_user_id = auth.uid() or public.is_admin());

create policy "Users read their applications" on public.applications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "Users create application drafts" on public.applications for insert to authenticated
  with check (user_id = auth.uid() and status in ('draft', 'in_progress') and submission_channel = 'onehub_draft');
create policy "Users update application drafts" on public.applications for update to authenticated
  using (user_id = auth.uid() and status in ('draft', 'in_progress'))
  with check (user_id = auth.uid() and status in ('draft', 'in_progress') and submission_channel = 'onehub_draft');
create policy "Users delete application drafts" on public.applications for delete to authenticated
  using (user_id = auth.uid() and status = 'draft');
create policy "Admins manage applications" on public.applications for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Users read their application documents" on public.application_documents for select to authenticated
  using (owner_user_id = auth.uid() or public.is_admin());
create policy "Users attach documents to their own applications" on public.application_documents for insert to authenticated
  with check (owner_user_id = auth.uid() or public.is_admin());
create policy "Users delete their application documents" on public.application_documents for delete to authenticated
  using (owner_user_id = auth.uid() or public.is_admin());
create policy "Admins manage application documents" on public.application_documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Users manage their private documents" on public.documents for all to authenticated
  using (owner_user_id = auth.uid() or public.is_admin())
  with check (owner_user_id = auth.uid() or public.is_admin());
create policy "Users manage saved services" on public.saved_services for all to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

create policy "Order participants and admins can read orders" on public.orders for select to authenticated
  using (buyer_user_id = auth.uid() or seller_user_id = auth.uid() or public.is_admin());
create policy "Admins manage orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Order participants can read order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.buyer_user_id = auth.uid() or o.seller_user_id = auth.uid())) or public.is_admin());
create policy "Admins manage order items" on public.order_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Users read their own payments" on public.payments for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "Users read refunds for their payments" on public.refunds for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id and p.user_id = auth.uid()) or public.is_admin());
create policy "Users read their notifications" on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "Admins manage notifications" on public.notifications for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Approved reviews are public" on public.reviews for select to anon, authenticated
  using (moderation_status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "Users submit pending reviews" on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and moderation_status = 'pending');
create policy "Admins moderate reviews" on public.reviews for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins read audit logs" on public.audit_logs for select to authenticated using (public.is_admin());
create policy "Service role writes audit logs" on public.audit_logs for insert to service_role with check (true);

insert into public.domains (slug, name, description) values
  ('education', 'Education', 'Scholarships, courses, internships and learning resources.'),
  ('finance', 'Finance', 'Financial tools, products and literacy resources.'),
  ('healthcare', 'Healthcare', 'Provider discovery, appointment requests and health resources.'),
  ('agriculture', 'Agriculture', 'Market information, crop resources and agricultural listings.')
on conflict (slug) do nothing;

insert into public.categories (domain_id, slug, name)
select d.id, c.slug, c.name
from public.domains d
join (values
  ('education', 'scholarship', 'Scholarship'),
  ('education', 'course', 'Course'),
  ('education', 'internship', 'Internship'),
  ('finance', 'money-tools', 'Money tools'),
  ('finance', 'loans', 'Loans'),
  ('finance', 'financial-literacy', 'Financial literacy'),
  ('healthcare', 'doctor', 'Doctor'),
  ('healthcare', 'clinic', 'Clinic'),
  ('healthcare', 'lab', 'Lab'),
  ('agriculture', 'weather', 'Weather'),
  ('agriculture', 'crop-resources', 'Crop resources'),
  ('agriculture', 'marketplace', 'Marketplace')
) as c(domain_slug, slug, name) on c.domain_slug = d.slug
on conflict (domain_id, slug) do nothing;
