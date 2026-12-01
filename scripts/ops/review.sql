-- Daily review: parcels needing help, reports, new enquiries.
select 'stuck' as kind, s.awb, s.status, s.created_at, coalesce(x.attempts, 0) as wrong_codes
  from shipments s left join shipment_secrets x on x.shipment_id = s.id
 where s.status in ('accepted','picked_up','in_transit') and (s.created_at < now() - interval '6 hours' or x.attempts >= 5);
select 'report' as kind, created_at, reason, details, reporter_id, reported_id from reports where created_at > now() - interval '7 days' order by created_at desc;
select 'enquiry' as kind, created_at, topic, name, phone, message from enquiries where created_at > now() - interval '1 day' order by created_at desc;
