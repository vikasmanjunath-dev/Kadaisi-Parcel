-- F-08 / B-029: tracking numbers came from random(), which is predictable. Same function, secure source.
create or replace function create_shipment(
  pickup_area text, pickup_address text, pickup_lat double precision, pickup_lng double precision,
  drop_area text, drop_address text, drop_lat double precision, drop_lng double precision,
  receiver_name text, receiver_phone text, weight_kg numeric, service text, request_key uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare sid uuid; me uuid := auth.uid(); code text;
begin
  if my_role() is distinct from 'customer' then raise exception 'Only customers can book'; end if;
  if not in_area(pickup_lat, pickup_lng) or not in_area(drop_lat, drop_lng) then raise exception 'Outside the service area'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  select s.id into sid from shipments s where s.customer_id = me and s.request_key = create_shipment.request_key;
  if found then return sid; end if;
  if (select count(*) from shipments s where s.customer_id = me and s.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Booking limit reached. Try again later';
  end if;
  loop
    code := 'KP' || lpad((('x' || encode(extensions.gen_random_bytes(7), 'hex'))::bit(56)::bigint % 10000000000)::text, 10, '0');
    exit when not exists (select 1 from shipments s where s.awb = code);
  end loop;
  insert into shipments (awb, customer_id, pickup_area, pickup_lat, pickup_lng, drop_area, drop_lat, drop_lng, weight_kg, service, price_paise, request_key)
  values (code, me, create_shipment.pickup_area, create_shipment.pickup_lat, create_shipment.pickup_lng, create_shipment.drop_area,
          create_shipment.drop_lat, create_shipment.drop_lng, create_shipment.weight_kg, create_shipment.service,
          quote_paise(create_shipment.pickup_lat, create_shipment.pickup_lng, create_shipment.drop_lat, create_shipment.drop_lng, create_shipment.weight_kg, create_shipment.service),
          create_shipment.request_key)
  returning id into sid;
  insert into shipment_contacts values (sid, pickup_address, drop_address, receiver_name, receiver_phone);
  insert into shipment_secrets (shipment_id, otp) values (sid, lpad(floor(random() * 10000)::int::text, 4, '0'));
  insert into shipment_events (shipment_id, status) values (sid, 'booked');
  return sid;
end $$;
