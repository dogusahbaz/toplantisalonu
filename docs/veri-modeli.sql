-- BATIÇİM Toplantı Yönetimi — PostgreSQL 16 şeması
-- Bu dosya yeni sürümün hedef veri modelidir. Eski MySQL verisi
-- ayrı bir aktarım betiğiyle bu şemaya taşınacaktır.

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enum'lar
-- ---------------------------------------------------------------------------
create type user_role as enum ('admin', 'manager', 'user');
create type reservation_status as enum ('pending', 'approved', 'cancelled');
create type permission_subject as enum ('user', 'group');
create type participant_role as enum ('owner', 'participant');

-- ---------------------------------------------------------------------------
-- Kullanıcılar ve gruplar
-- ---------------------------------------------------------------------------
create table users (
  id              uuid primary key default gen_random_uuid(),
  username        text not null,
  email           text not null,
  first_name      text not null default '',
  last_name       text not null default '',
  phone           text,
  organization    text,
  position        text,
  timezone        text not null default 'Europe/Istanbul',
  language        text not null default 'tr',
  role            user_role not null default 'user',
  is_active       boolean not null default true,
  password_hash   text not null,              -- argon2id
  legacy_hash     text,                       -- eski sha1(parola+salt)
  legacy_salt     text,
  must_change_pw  boolean not null default false,
  last_login_at   timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index users_username_uq on users (lower(username));
create unique index users_email_uq on users (lower(email)) where email <> '';

create table groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

create table user_groups (
  user_id  uuid not null references users(id) on delete cascade,
  group_id uuid not null references groups(id) on delete cascade,
  primary key (user_id, group_id)
);

-- Auth.js veritabanı oturumları (JWT yerine sunucu tarafı oturum)
create table sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  ip         inet,
  user_agent text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions (user_id);
create index sessions_expires_idx on sessions (expires_at);

-- ---------------------------------------------------------------------------
-- Zamanlamalar ve salonlar
-- ---------------------------------------------------------------------------
create table schedules (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  timezone    text not null default 'Europe/Istanbul',
  open_time   time not null default '08:00',
  close_time  time not null default '18:00',
  -- bit maskesi: 1=Pzt ... 64=Paz (varsayılan hafta içi + cmt)
  days_mask   smallint not null default 31,
  slot_min    smallint not null default 30,
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

create table resources (
  id                uuid primary key default gen_random_uuid(),
  schedule_id       uuid not null references schedules(id) on delete restrict,
  name              text not null,
  location          text,
  description       text,
  capacity          smallint,
  image_path        text,
  features          jsonb not null default '[]'::jsonb,
  is_active         boolean not null default true,
  requires_approval boolean not null default false,
  min_duration_min  smallint not null default 30,
  max_duration_min  smallint,                  -- null = sınırsız
  max_days_ahead    smallint,                  -- null = sınırsız
  sort_order        smallint not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index resources_schedule_idx on resources (schedule_id) where is_active;

-- Kullanıcı/grup bazlı salon izinleri (MVP'de boş = herkes görebilir)
create table resource_permissions (
  id           bigserial primary key,
  subject_type permission_subject not null,
  subject_id   uuid not null,
  resource_id  uuid not null references resources(id) on delete cascade,
  can_view     boolean not null default true,
  can_book     boolean not null default true,
  unique (subject_type, subject_id, resource_id)
);

-- ---------------------------------------------------------------------------
-- Rezervasyonlar
-- ---------------------------------------------------------------------------
create table recurrence_rules (
  id         uuid primary key default gen_random_uuid(),
  freq       text not null check (freq in ('daily', 'weekly', 'monthly')),
  interval_n smallint not null default 1 check (interval_n > 0),
  weekdays   smallint[],             -- 1=Pzt ... 7=Paz
  until_date date,
  max_count  smallint,
  created_at timestamptz not null default now()
);

create table reservations (
  id            uuid primary key default gen_random_uuid(),
  resource_id   uuid not null references resources(id) on delete restrict,
  user_id       uuid not null references users(id) on delete restrict,
  title         text not null default '',
  description   text,
  starts_at     timestamptz not null,
  ends_at       timestamptz not null,
  status        reservation_status not null default 'approved',
  attendees     smallint,
  reference_no  text,
  recurrence_id uuid references recurrence_rules(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  cancelled_at  timestamptz,
  cancelled_by  uuid references users(id),

  constraint reservations_time_valid check (ends_at > starts_at),
  constraint reservations_max_len check (ends_at - starts_at <= interval '24 hours'),

  -- Aynı salonda çakışan iki aktif rezervasyon veritabanı seviyesinde imkânsız.
  constraint reservations_no_overlap exclude using gist (
    resource_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'approved'))
);

create index reservations_resource_time_idx
  on reservations (resource_id, starts_at)
  where status <> 'cancelled';
create index reservations_user_time_idx
  on reservations (user_id, starts_at)
  where status <> 'cancelled';
create index reservations_status_idx on reservations (status);
create unique index reservations_ref_uq on reservations (reference_no) where reference_no is not null;
create index reservations_recurrence_idx on reservations (recurrence_id) where recurrence_id is not null;

create table reservation_participants (
  reservation_id uuid not null references reservations(id) on delete cascade,
  user_id        uuid not null references users(id) on delete cascade,
  role           participant_role not null default 'participant',
  primary key (reservation_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Kapatmalar, duyurular, ekler
-- ---------------------------------------------------------------------------
create table blackouts (
  id          uuid primary key default gen_random_uuid(),
  schedule_id uuid references schedules(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade, -- null = tüm salonlar
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text not null default '',
  created_by  uuid references users(id),
  created_at  timestamptz not null default now(),
  constraint blackouts_time_valid check (ends_at > starts_at),
  constraint blackouts_scope check (schedule_id is not null or resource_id is not null)
);
create index blackouts_time_idx on blackouts (starts_at, ends_at);

create table announcements (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text not null,
  starts_at  timestamptz not null default now(),
  ends_at    timestamptz,
  is_active  boolean not null default true,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);

create table reservation_attachments (
  id             uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references reservations(id) on delete cascade,
  file_name      text not null,
  file_path      text not null,
  mime_type      text,
  size_bytes     bigint,
  uploaded_by    uuid references users(id),
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Denetim ve ayarlar
-- ---------------------------------------------------------------------------
create table audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references users(id) on delete set null,
  action     text not null,               -- reservation.create, resource.update ...
  entity     text not null,
  entity_id  text,
  before     jsonb,
  after      jsonb,
  ip         inet,
  created_at timestamptz not null default now()
);
create index audit_log_entity_idx on audit_log (entity, entity_id);
create index audit_log_created_idx on audit_log (created_at desc);

create table settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at otomatiği
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated before update on users
  for each row execute function set_updated_at();
create trigger resources_updated before update on resources
  for each row execute function set_updated_at();
create trigger reservations_updated before update on reservations
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Başlangıç verisi (örnek)
-- ---------------------------------------------------------------------------
insert into schedules (name, is_default) values ('BATIÇİM', true);

insert into resources (schedule_id, name, location, capacity, requires_approval, sort_order)
select id, 'İdari Bina 2 Mavi Salon', 'İdari Bina 2', 20, false, 1 from schedules where is_default;
