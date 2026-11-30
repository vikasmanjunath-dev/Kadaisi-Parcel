-- Website contact and "register interest" form. Nobody can read this through the API;
-- the owner reads it in the database dashboard.
create table enquiries (
  id bigint generated always as identity primary key,
  topic text not null check (char_length(topic) between 2 and 80),
  name text not null check (char_length(name) between 2 and 60),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email text not null default '' check (char_length(email) <= 120),
  message text not null default '' check (char_length(message) <= 1000),
  created_at timestamptz not null default now()
);
create index enquiries_phone on enquiries (phone, created_at);
alter table enquiries enable row level security;
revoke all on enquiries from anon, authenticated;

create function submit_enquiry(topic text, name text, phone text, email text default '', message text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('enquiries'));
  if (select count(*) from enquiries e where e.phone = submit_enquiry.phone and e.created_at > now() - interval '1 hour') >= 3
     or (select count(*) from enquiries e where e.created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Too many messages. Please try again later';
  end if;
  insert into enquiries (topic, name, phone, email, message) values (trim(topic), trim(name), phone, trim(email), trim(message));
end $$;
revoke execute on function submit_enquiry from public, anon, authenticated;
grant execute on function submit_enquiry to anon, authenticated;
