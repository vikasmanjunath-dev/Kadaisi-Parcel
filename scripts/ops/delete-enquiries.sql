-- Someone asked for their messages to be removed. Check the request comes from that number first.
delete from enquiries where phone = :'phone' returning 'deleted';
