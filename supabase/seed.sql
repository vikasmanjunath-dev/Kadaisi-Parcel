-- LOCAL DEVELOPMENT ONLY. Never run against a production project.
-- 30 fake riders across Chennai plus one demo customer. All use the test password below.
do $$
declare
  areas text[] := array['T. Nagar','Adyar','Anna Nagar','Velachery','Mylapore','Guindy','Porur','Tambaram','Perambur','Egmore'];
  lats  float8[] := array[13.0418,13.0012,13.0850,12.9815,13.0339,13.0067,13.0382,12.9249,13.1143,13.0732];
  lngs  float8[] := array[80.2341,80.2565,80.2101,80.2180,80.2619,80.2206,80.1565,80.1275,80.2329,80.2609];
  names text[] := array['Arun','Bala','Charan','Deepa','Elango','Farhan','Gayathri','Hari','Indu','Jagan','Kavin','Lakshmi','Mani','Nithya','Omar','Priya','Rahul','Saravanan','Tamil','Uma','Vignesh','Yamini','Ashwin','Bhavani','Dinesh','Ezhil','Gokul','Harini','Imran','Janani'];
  last  text[] := array['Kumar','Raj','Selvam','Devi','Prakash'];
  vehicles text[] := array['bike','auto','van','truck'];
  tagpool text[] := array['Fragile care','Documents','Food safe','Night shift','Heavy loads'];
  i int; a int; uid uuid; mail text; meta jsonb;
begin
  for i in 0..30 loop
    uid := ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid;
    a := (i % 10) + 1;
    if i = 0 then
      mail := 'customer@demo.test';
      meta := jsonb_build_object('role','customer','full_name','Demo Customer','phone','9800000000','area','Adyar');
    else
      mail := 'rider' || i || '@demo.test';
      meta := jsonb_build_object('role','rider','full_name', names[i] || ' ' || last[(i % 5) + 1], 'phone', (9800000000 + i)::text,
        'area', areas[a], 'vehicle_type', vehicles[(i % 4) + 1], 'vehicle_reg', 'TN' || lpad(a::text,2,'0') || 'AB' || lpad((1000 + i)::text,4,'0'));
    end if;
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail, extensions.crypt('Parcel@123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', meta, now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', mail), 'email', now(), now(), now());
    if i > 0 then
      update profiles set consented_at = now(), tags = array[tagpool[(i % 5) + 1], tagpool[((i + 2) % 5) + 1]],
        bio = 'Delivering around ' || areas[a] || '.' where id = uid;
      insert into presence (user_id, lat, lng) values (uid,
        round((lats[a] + ((i * 7) % 11 - 5) * 0.0021)::numeric, 4), round((lngs[a] + ((i * 3) % 11 - 5) * 0.0019)::numeric, 4));
    end if;
  end loop;
end $$;
