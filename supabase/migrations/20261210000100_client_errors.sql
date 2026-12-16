-- R-018: errors in visitors' browsers become visible to the operator. No user id, no IP, no query string; kept 30 days.
create table client_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  message text not null, path text not null, version text not null
);
create index client_errors_at on client_errors (at); -- every report and the daily purge search by time
alter table client_errors enable row level security; -- no policy: only the operator reads it
revoke all on client_errors from anon, authenticated;

create function log_client_error(message text, path text, version text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  -- best effort: a report that would have to queue is dropped, so a flood cannot hold database connections
  if not pg_try_advisory_xact_lock(hashtext('client_errors')) then return; end if;
  if coalesce(trim(message), '') = '' or (select count(*) from client_errors e where e.at > now() - interval '1 hour') >= 100 then return; end if;
  delete from client_errors e where e.at < now() - interval '30 days';
  insert into client_errors (message, path, version)
  -- emails, tokens, the query part of any link, phone numbers however spaced and long numbers never reach the table
  -- cut before the patterns run, so a huge message costs no more than a long one
  values (left(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(left(log_client_error.message, 4000),
            '[^[:space:]]+@[^[:space:]]+', '#', 'g'),
            'eyJ[A-Za-z0-9_.-]+', '#', 'g'),
            '(https?://[^[:space:]?#]+)[?#][^[:space:]]*', '\1', 'g'),
            '[0-9]([ ().-]{0,2}[0-9]){7,}', '#', 'g'),
            '[0-9]{6,}', '#', 'g'), 300),
          left(regexp_replace(split_part(split_part(left(log_client_error.path, 500), '?', 1), '#', 1), 'KP[0-9]+|[0-9a-f-]{36}', '#', 'gi'), 120),
          left(log_client_error.version, 40));
end $$;
revoke execute on function log_client_error(text, text, text) from public;
grant execute on function log_client_error(text, text, text) to anon, authenticated;

-- the 30 days hold on quiet weeks too: the database itself deletes old reports once a day
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('client-errors-retention', '17 3 * * *', $job$delete from public.client_errors where at < now() - interval '30 days'$job$);
