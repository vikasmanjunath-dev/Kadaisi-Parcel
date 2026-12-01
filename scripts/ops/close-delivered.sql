-- The parcel arrived but could not be closed. Confirm with customer AND receiver first.
begin;
with done as (update shipments set status = 'delivered' where awb = :'awb' and status in ('picked_up','in_transit') returning id),
     ended as (update pickup_requests set status = 'completed' where status = 'accepted' and shipment_id in (select id from done))
insert into shipment_events (shipment_id, status) select id, 'delivered' from done returning 'delivered';
commit;
