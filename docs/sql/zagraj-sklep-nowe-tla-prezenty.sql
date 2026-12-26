-- Nowe ilustrowane tła i prezenty-naklejki. Baza: ggxfccvrswbnxfuavnht. Rysunki w components/cover-scene.tsx i gift-art.tsx.
update public.zagraj_shop_items set name='Neonowy napis', price=150, sort_order=10 where id='cover-neon';
update public.zagraj_shop_items set name='Ocean', price=150, sort_order=20 where id='cover-ocean';
update public.zagraj_shop_items set name='Wakacje', price=250, sort_order=30 where id='cover-sunset';
update public.zagraj_shop_items set name='Retro 80s', price=300, sort_order=40 where id='cover-retro';
update public.zagraj_shop_items set name='Nocne miasto', price=400, sort_order=50 where id='cover-night';
update public.zagraj_shop_items set name='Legenda', price=800, sort_order=90 where id='cover-legend';
insert into public.zagraj_shop_items(id, category, name, price, sort_order, active, unlock_level) values
  ('cover-aurora', 'cover', 'Zorza polarna', 350, 45, true, null),
  ('cover-wheel', 'cover', 'Zakręcone koło', 400, 55, true, null),
  ('cover-cosmos', 'cover', 'Kosmos Grasia', 450, 60, true, null),
  ('gift-wheel', 'gift', 'Koło szczęścia', 50, 35, true, null),
  ('gift-magnifier', 'gift', 'Lupa detektywa', 60, 55, true, null),
  ('gift-briefcase', 'gift', 'Walizka miliona', 80, 75, true, null)
on conflict (id) do update set name=excluded.name, price=excluded.price, sort_order=excluded.sort_order, active=true;
update public.zagraj_shop_items set name='Kubek Grasia' where id='gift-coffee';
update public.zagraj_shop_items set name='Pizza na wieczór' where id='gift-pizza';
update public.zagraj_shop_items set name='Neonowa róża' where id='gift-rose';
update public.zagraj_shop_items set name='Tort z żetonem' where id='gift-cake';
update public.zagraj_shop_items set name='Diament zaGRAj' where id='gift-diamond';
