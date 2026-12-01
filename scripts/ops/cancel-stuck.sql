-- The rider cannot finish (gone, breakdown). Recover the parcel in person; the customer books again.
begin;
with gone as (update shipments set status = 'cancelled' where awb = :'awb' and status in ('accepted','picked_up','in_transit') returning id),
     ended as (update pickup_requests set status = 'cancelled' where status = 'accepted' and shipment_id in (select id from gone))
insert into shipment_events (shipment_id, status) select id, 'cancelled' from gone returning 'cancelled';
commit;
