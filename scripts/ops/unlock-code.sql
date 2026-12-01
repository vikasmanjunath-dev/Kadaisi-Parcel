-- A delivery code locked after 5 wrong tries. Confirm with the customer first.
update shipment_secrets set attempts = 0 where shipment_id = (select id from shipments where awb = :'awb' and status = 'in_transit') returning 'unlocked';
