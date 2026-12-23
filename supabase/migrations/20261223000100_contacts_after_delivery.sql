-- F-14 / B-030: the site says contact details disappear after delivery, but the assigned rider kept reading
-- the addresses and the receiver's name and phone. The customer keeps access to their own parcel.
drop policy read on shipment_contacts;
create policy read on shipment_contacts for select to authenticated
  using (exists (select 1 from shipments s where s.id = shipment_id
    and (s.customer_id = auth.uid() or (s.rider_id = auth.uid() and s.status not in ('delivered', 'cancelled')))));
