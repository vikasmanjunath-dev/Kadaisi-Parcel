-- B-027: the area names are shown to anyone who holds a tracking number, but nothing bounded them on the server (the page only offers a list).
-- Bounded here without copying the list into the database: 1 to 40 characters, no control characters. Every stored area passes.
alter table public.shipments add constraint shipments_areas_check check (
  char_length(pickup_area) between 1 and 40 and char_length(drop_area) between 1 and 40
  and pickup_area !~ '[[:cntrl:]]' and drop_area !~ '[[:cntrl:]]');
