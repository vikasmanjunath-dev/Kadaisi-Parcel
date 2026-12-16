-- The old read rule on parcels asked a function about every row in the table, so each dashboard poll read
-- the whole table (seconds at 100,000 parcels). The same people see the same parcels, found through indexes.
create function my_pending_shipments() returns setof uuid language sql stable security definer set search_path = public as
$$ select shipment_id from pickup_requests where rider_id = auth.uid() and status = 'pending' $$;
revoke execute on function my_pending_shipments() from public, anon;
grant execute on function my_pending_shipments() to authenticated;

drop policy read on shipments;
create policy read on shipments for select to authenticated
  using (customer_id = (select auth.uid()) or rider_id = (select auth.uid()) or id = any (array(select my_pending_shipments())));
