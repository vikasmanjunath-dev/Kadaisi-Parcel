-- Kadaisi Parcel schema. Clients only SELECT (under RLS); every write that
-- matters goes through a SECURITY DEFINER function that enforces the rules.

create table app_config (
  id boolean primary key default true check (id),
  min_lat double precision not null, max_lat double precision not null,
  min_lng double precision not null, max_lng double precision not null
);
-- Service area (Chennai). Change here AND in VITE_AREA_BOUNDS.
insert into app_config (min_lat, max_lat, min_lng, max_lng) values (12.85, 13.23, 80.10, 80.32);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('customer','rider')),
  full_name text not null check (char_length(full_name) between 2 and 60),
  area text not null default '' check (char_length(area) <= 40),
  vehicle_type text check (vehicle_type in ('bike','auto','van','truck')),
  tags text[] not null default '{}' check (cardinality(tags) <= 8),
  bio text not null default '' check (char_length(bio) <= 240),
  photo text check (photo is null or (photo like 'data:image/%' and char_length(photo) <= 60000)),
  consented_at timestamptz,
  created_at timestamptz not null default now()
);

-- Never readable by other users.
create table private_contacts (
  id uuid primary key references profiles on delete cascade,
  email text not null,
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  vehicle_reg text unique check (vehicle_reg ~ '^[A-Z]{2}[0-9]{2}[A-Z]{1,3}[0-9]{4}$'),
  share_phone boolean not null default true,
  share_email boolean not null default false
);

create table presence (
  user_id uuid primary key references profiles on delete cascade,
  lat double precision not null, lng double precision not null,
  ghost boolean not null default false,
  heartbeat_at timestamptz not null default now()
);

create table shipments (
  id uuid primary key default gen_random_uuid(),
  awb text not null unique,
  customer_id uuid not null references profiles on delete cascade,
  rider_id uuid references profiles on delete set null,
  pickup_area text not null, pickup_lat double precision not null, pickup_lng double precision not null,
  drop_area text not null, drop_lat double precision not null, drop_lng double precision not null,
  weight_kg numeric(5,2) not null check (weight_kg > 0 and weight_kg <= 30),
  service text not null check (service in ('standard','express','same_day')),
  price_paise integer not null check (price_paise > 0),
  status text not null default 'booked' check (status in ('booked','accepted','picked_up','in_transit','delivered','cancelled')),
  created_at timestamptz not null default now()
);

-- Exact addresses and receiver details: customer and assigned rider only.
create table shipment_contacts (
  shipment_id uuid primary key references shipments on delete cascade,
  pickup_address text not null check (char_length(pickup_address) between 5 and 200),
  drop_address text not null check (char_length(drop_address) between 5 and 200),
  receiver_name text not null check (char_length(receiver_name) between 2 and 60),
  receiver_phone text not null check (receiver_phone ~ '^[6-9][0-9]{9}$')
);

-- Proof-of-delivery code: customer only.
create table shipment_secrets (
  shipment_id uuid primary key references shipments on delete cascade,
  otp text not null,
  attempts smallint not null default 0
);

create table shipment_events (
  id bigint generated always as identity primary key,
  shipment_id uuid not null references shipments on delete cascade,
  status text not null,
  at timestamptz not null default now()
);

create table pickup_requests (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references shipments on delete cascade,
  customer_id uuid not null references profiles on delete cascade,
  rider_id uuid not null references profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','completed')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (customer_id <> rider_id)
);

create table blocks (
  blocker_id uuid not null references profiles on delete cascade,
  blocked_id uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references profiles on delete cascade,
  reported_id uuid not null references profiles on delete cascade,
  reason text not null check (reason in ('spam','abuse','safety','fraud','other')),
  details text not null default '' check (char_length(details) <= 500),
  created_at timestamptz not null default now()
);

create unique index one_open_request on pickup_requests (shipment_id, rider_id) where status in ('pending','accepted');
create index requests_rider on pickup_requests (rider_id, status);
create index requests_customer on pickup_requests (customer_id, created_at);
create index shipments_customer on shipments (customer_id, created_at desc);
create index shipments_rider on shipments (rider_id) where rider_id is not null;
create index events_shipment on shipment_events (shipment_id, at);
create index presence_heartbeat on presence (heartbeat_at);
create index blocks_blocked on blocks (blocked_id);

------------------------------------------------------------------ helpers
create function is_blocked(other uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (blocker_id = auth.uid() and blocked_id = other) or (blocker_id = other and blocked_id = auth.uid()))
$$;

create function my_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create function related_to_me(other uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from pickup_requests where (customer_id = auth.uid() and rider_id = other) or (rider_id = auth.uid() and customer_id = other))
$$;

create function can_see_shipment(s uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shipments where id = s and (customer_id = auth.uid() or rider_id = auth.uid()))
      or exists (select 1 from pickup_requests where shipment_id = s and rider_id = auth.uid() and status = 'pending')
$$;

create function in_area(lat double precision, lng double precision) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select lat between min_lat and max_lat and lng between min_lng and max_lng from app_config), false)
$$;

create function quote_paise(plat double precision, plng double precision, dlat double precision, dlng double precision, weight numeric, service text)
returns integer language sql immutable as $$
  with d as (
    select 2 * 6371 * asin(sqrt(power(sin(radians(dlat - plat) / 2), 2) + cos(radians(plat)) * cos(radians(dlat)) * power(sin(radians(dlng - plng) / 2), 2))) * 1.3 as km
  )
  select (round((case service when 'standard' then 4900 when 'express' then 9900 else 14900 end
     + km * (case service when 'standard' then 900 when 'express' then 1100 else 1400 end)
     + greatest(ceil(weight) - 1, 0) * 1500) / 100.0) * 100)::integer from d
$$;

------------------------------------------------------------------ sign up
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); r text := coalesce(m->>'role','customer');
begin
  if r = 'rider' and (coalesce(m->>'vehicle_reg','') = '' or coalesce(m->>'vehicle_type','') = '') then
    raise exception 'Riders need a vehicle';
  end if;
  insert into profiles (id, role, full_name, area, vehicle_type)
  values (new.id, r, trim(m->>'full_name'), coalesce(m->>'area',''), case when r = 'rider' then m->>'vehicle_type' end);
  insert into private_contacts (id, email, phone, vehicle_reg)
  values (new.id, new.email, m->>'phone', case when r = 'rider' then upper(m->>'vehicle_reg') end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

------------------------------------------------------------------ shipments
create function create_shipment(
  pickup_area text, pickup_address text, pickup_lat double precision, pickup_lng double precision,
  drop_area text, drop_address text, drop_lat double precision, drop_lng double precision,
  receiver_name text, receiver_phone text, weight_kg numeric, service text)
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid; me uuid := auth.uid(); code text;
begin
  if my_role() is distinct from 'customer' then raise exception 'Only customers can book'; end if;
  if not in_area(pickup_lat, pickup_lng) or not in_area(drop_lat, drop_lng) then raise exception 'Outside the service area'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from shipments s where s.customer_id = me and s.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Booking limit reached. Try again later';
  end if;
  loop
    code := 'KP' || lpad((floor(random() * 1e10))::bigint::text, 10, '0');
    exit when not exists (select 1 from shipments s where s.awb = code);
  end loop;
  insert into shipments (awb, customer_id, pickup_area, pickup_lat, pickup_lng, drop_area, drop_lat, drop_lng, weight_kg, service, price_paise)
  values (code, me, pickup_area, pickup_lat, pickup_lng, drop_area, drop_lat, drop_lng, weight_kg, service,
          quote_paise(pickup_lat, pickup_lng, drop_lat, drop_lng, weight_kg, service))
  returning id into sid;
  insert into shipment_contacts values (sid, pickup_address, drop_address, receiver_name, receiver_phone);
  insert into shipment_secrets (shipment_id, otp) values (sid, lpad(floor(random() * 10000)::int::text, 4, '0'));
  insert into shipment_events (shipment_id, status) values (sid, 'booked');
  return sid;
end $$;

create function cancel_shipment(shipment uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update shipments set status = 'cancelled', rider_id = null where id = shipment and customer_id = auth.uid() and status in ('booked','accepted');
  if not found then raise exception 'This shipment can no longer be cancelled'; end if;
  update pickup_requests set status = 'cancelled', responded_at = now() where shipment_id = shipment and status in ('pending','accepted');
  insert into shipment_events (shipment_id, status) values (shipment, 'cancelled');
end $$;

create function advance_shipment(shipment uuid, next_status text, code text default null)
returns text language plpgsql security definer set search_path = public as $$
declare s shipments; sec shipment_secrets;
begin
  select * into s from shipments where id = shipment and rider_id = auth.uid() for update;
  if not found then raise exception 'Not your job'; end if;
  if not ((s.status = 'accepted' and next_status = 'picked_up') or (s.status = 'picked_up' and next_status = 'in_transit')
       or (s.status = 'in_transit' and next_status = 'delivered')) then
    raise exception 'Illegal status change from % to %', s.status, next_status;
  end if;
  if next_status = 'delivered' then
    select * into sec from shipment_secrets where shipment_id = shipment for update;
    if sec.attempts >= 5 then return 'locked'; end if;
    if code is distinct from sec.otp then
      -- returned, not raised, so the attempt is counted
      update shipment_secrets set attempts = attempts + 1 where shipment_id = shipment;
      return 'wrong_code';
    end if;
  end if;
  update shipments set status = next_status where id = shipment;
  if next_status = 'delivered' then
    -- the connection ends with the job, and so does access to contact details
    update pickup_requests set status = 'completed' where shipment_id = shipment and status = 'accepted';
  end if;
  insert into shipment_events (shipment_id, status) values (shipment, next_status);
  return 'ok';
end $$;

create function track(code text) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('awb', s.awb, 'status', s.status, 'pickup_area', s.pickup_area, 'drop_area', s.drop_area, 'service', s.service,
    'events', (select json_agg(json_build_object('status', e.status, 'at', e.at) order by e.at, e.id) from shipment_events e where e.shipment_id = s.id))
  from shipments s where s.awb = upper(trim(code))
$$;

------------------------------------------------------------------ pickup requests
create function request_pickup(shipment uuid, rider uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); rid uuid;
begin
  if me = rider then raise exception 'You cannot request yourself'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if not exists (select 1 from shipments where id = shipment and customer_id = me and status = 'booked') then
    raise exception 'Shipment is not open for pickup';
  end if;
  if is_blocked(rider) or not exists (select 1 from presence p join profiles pr on pr.id = p.user_id
      where p.user_id = rider and pr.role = 'rider' and not p.ghost and p.heartbeat_at > now() - interval '3 minutes') then
    raise exception 'Rider is not available';
  end if;
  if exists (select 1 from pickup_requests where shipment_id = shipment and rider_id = rider and status in ('pending','accepted')) then
    raise exception 'Already requested';
  end if;
  if exists (select 1 from pickup_requests where customer_id = me and rider_id = rider and status = 'declined' and responded_at > now() - interval '24 hours') then
    raise exception 'This rider declined recently. Try again after 24 hours';
  end if;
  if (select count(*) from pickup_requests where customer_id = me and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Request limit reached. Try again later';
  end if;
  insert into pickup_requests (shipment_id, customer_id, rider_id) values (shipment, me, rider) returning id into rid;
  return rid;
end $$;

create function respond_request(request uuid, accept boolean) returns void language plpgsql security definer set search_path = public as $$
declare r pickup_requests;
begin
  select * into r from pickup_requests where id = request and rider_id = auth.uid() and status = 'pending' for update;
  if not found then raise exception 'Request is no longer pending'; end if;
  if accept then
    update shipments set status = 'accepted', rider_id = r.rider_id where id = r.shipment_id and status = 'booked';
    if not found then raise exception 'Shipment is no longer open'; end if;
    update pickup_requests set status = 'accepted', responded_at = now() where id = request;
    update pickup_requests set status = 'cancelled', responded_at = now() where shipment_id = r.shipment_id and id <> request and status = 'pending';
    insert into shipment_events (shipment_id, status) values (r.shipment_id, 'accepted');
  else
    update pickup_requests set status = 'declined', responded_at = now() where id = request;
  end if;
end $$;

-- Cancels a pending request, or releases an accepted one before pickup.
create function cancel_request(request uuid) returns void language plpgsql security definer set search_path = public as $$
declare r pickup_requests;
begin
  select * into r from pickup_requests where id = request and auth.uid() in (customer_id, rider_id) and status in ('pending','accepted') for update;
  if not found then raise exception 'Nothing to cancel'; end if;
  if r.status = 'pending' and auth.uid() <> r.customer_id then raise exception 'Use decline instead'; end if;
  if r.status = 'accepted' then
    update shipments set status = 'booked', rider_id = null where id = r.shipment_id and status = 'accepted';
    if not found then raise exception 'The parcel is already on its way'; end if;
    insert into shipment_events (shipment_id, status) values (r.shipment_id, 'booked');
  end if;
  update pickup_requests set status = 'cancelled', responded_at = now() where id = request;
end $$;

-- Contact details appear only after acceptance, only the opted-in ones.
create function get_contact(other uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('phone', case when c.share_phone then c.phone end, 'email', case when c.share_email then c.email end)
  from private_contacts c
  where c.id = other and not is_blocked(other)
    and exists (select 1 from pickup_requests r where r.status = 'accepted'
      and ((r.customer_id = auth.uid() and r.rider_id = other) or (r.rider_id = auth.uid() and r.customer_id = other)))
$$;

------------------------------------------------------------------ presence
create function give_consent() returns void language sql security definer set search_path = public as $$
  update profiles set consented_at = coalesce(consented_at, now()) where id = auth.uid()
$$;

create function set_presence(lat double precision, lng double precision, ghost boolean default false)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from profiles where id = me and role = 'rider' and consented_at is not null) then
    raise exception 'Only riders who gave consent can share location';
  end if;
  if not in_area(lat, lng) then delete from presence where user_id = me; return false; end if;
  -- 4 decimals is about 11 m; only the latest position is kept
  insert into presence (user_id, lat, lng, ghost, heartbeat_at)
  values (me, round(lat::numeric, 4), round(lng::numeric, 4), ghost, now())
  on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng, ghost = excluded.ghost, heartbeat_at = excluded.heartbeat_at;
  return true;
end $$;

create function go_off_duty() returns void language sql security definer set search_path = public as $$
  delete from presence where user_id = auth.uid()
$$;

------------------------------------------------------------------ safety
create function block_user(other uuid) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r record;
begin
  insert into blocks (blocker_id, blocked_id) values (me, other) on conflict do nothing;
  for r in select * from pickup_requests where status in ('pending','accepted')
      and ((customer_id = me and rider_id = other) or (rider_id = me and customer_id = other))
      and not exists (select 1 from shipments s where s.id = shipment_id and s.status in ('picked_up','in_transit')) loop
    update shipments set status = 'booked', rider_id = null where id = r.shipment_id and status = 'accepted';
    if found then insert into shipment_events (shipment_id, status) values (r.shipment_id, 'booked'); end if;
    update pickup_requests set status = 'cancelled', responded_at = now() where id = r.id;
  end loop;
end $$;

create function unblock_user(other uuid) returns void language sql security definer set search_path = public as $$
  delete from blocks where blocker_id = auth.uid() and blocked_id = other
$$;

create function my_blocks() returns table (id uuid, full_name text) language sql stable security definer set search_path = public as $$
  select p.id, p.full_name from blocks b join profiles p on p.id = b.blocked_id where b.blocker_id = auth.uid()
$$;

create function report_user(other uuid, reason text, details text default '') returns void language plpgsql security definer set search_path = public as $$
begin
  if other = auth.uid() then raise exception 'You cannot report yourself'; end if;
  if (select count(*) from reports where reporter_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Report limit reached';
  end if;
  insert into reports (reporter_id, reported_id, reason, details) values (auth.uid(), other, reason, details);
end $$;

create function delete_account() returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r record;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from shipments where (customer_id = me or rider_id = me) and status in ('picked_up','in_transit')) then
    raise exception 'A parcel is still on the way. Delete your account after delivery';
  end if;
  for r in select id from shipments where rider_id = me and status = 'accepted' loop
    update shipments set status = 'booked', rider_id = null where id = r.id;
    insert into shipment_events (shipment_id, status) values (r.id, 'booked');
  end loop;
  delete from auth.users where id = me;
end $$;

------------------------------------------------------------------ RLS
alter table app_config enable row level security;
alter table profiles enable row level security;
alter table private_contacts enable row level security;
alter table presence enable row level security;
alter table shipments enable row level security;
alter table shipment_contacts enable row level security;
alter table shipment_secrets enable row level security;
alter table shipment_events enable row level security;
alter table pickup_requests enable row level security;
alter table blocks enable row level security;
alter table reports enable row level security;

create policy read on app_config for select using (true);
create policy read on profiles for select to authenticated
  using (id = auth.uid() or (not is_blocked(id) and (role = 'rider' or related_to_me(id))));
create policy edit_own on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy own on private_contacts for select to authenticated using (id = auth.uid());
create policy edit_own on private_contacts for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy read on presence for select to authenticated
  using (user_id = auth.uid() or (not ghost and heartbeat_at > now() - interval '3 minutes' and not is_blocked(user_id) and my_role() = 'customer'));
create policy read on shipments for select to authenticated
  using (customer_id = auth.uid() or rider_id = auth.uid() or can_see_shipment(id));
create policy read on shipment_contacts for select to authenticated
  using (exists (select 1 from shipments s where s.id = shipment_id and auth.uid() in (s.customer_id, s.rider_id)));
create policy read on shipment_secrets for select to authenticated
  using (exists (select 1 from shipments s where s.id = shipment_id and s.customer_id = auth.uid()));
create policy read on shipment_events for select to authenticated using (can_see_shipment(shipment_id));
create policy read on pickup_requests for select to authenticated
  using (auth.uid() in (customer_id, rider_id) and not is_blocked(case when customer_id = auth.uid() then rider_id else customer_id end));
create policy own on blocks for select to authenticated using (blocker_id = auth.uid());
create policy own on reports for select to authenticated using (reporter_id = auth.uid());

------------------------------------------------------------------ privileges
revoke all on all tables in schema public from anon, authenticated;
grant select on app_config to anon, authenticated;
grant select on profiles, private_contacts, presence, shipments, shipment_contacts, shipment_secrets, shipment_events, pickup_requests, blocks, reports to authenticated;
grant update (full_name, area, vehicle_type, tags, bio, photo) on profiles to authenticated;
grant update (phone, share_phone, share_email) on private_contacts to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function is_blocked, my_role, related_to_me, can_see_shipment, create_shipment, cancel_shipment, advance_shipment,
  request_pickup, respond_request, cancel_request, get_contact, give_consent, set_presence, go_off_duty, block_user, unblock_user,
  my_blocks, report_user, delete_account to authenticated;
grant execute on function track to anon, authenticated;
grant execute on function quote_paise to anon, authenticated;

alter publication supabase_realtime add table shipments, pickup_requests, presence;
