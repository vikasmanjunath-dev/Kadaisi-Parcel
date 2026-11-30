-- The delivery code comes from a cryptographic source, whatever the inserting function supplies.
create function set_delivery_code() returns trigger language plpgsql set search_path = public as $$
begin
  new.otp := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 10000)::text, 4, '0');
  return new;
end $$;
revoke execute on function set_delivery_code from public, anon, authenticated;
create trigger shipment_secrets_code before insert on shipment_secrets for each row execute function set_delivery_code();
