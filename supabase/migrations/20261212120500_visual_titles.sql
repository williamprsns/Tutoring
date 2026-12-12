-- Visual titles without fixed numbers, now that every visual takes its numbers from the question on screen.
create table if not exists backup.visuals_202612121205 as table public.visuals;
update public.visuals set title = 'Area model (split to multiply)' where id = '0d5a0017-0c9b-5f3c-a203-469c2780a5c8';
update public.visuals set title = 'Rectangle: area and perimeter' where id = '402ff7e5-177e-5f63-a5c0-3c9929fa1fa0';
update public.visuals set title = 'Ratio bar' where id = '31b8985c-fc1a-51f7-a6ef-29bd39261b3f';
update public.visuals set title = 'Factor tree' where id = '551c1095-c114-543f-8017-b3b74b9c24e2';
update public.visuals set title = 'Bar model: working backwards' where id = 'b9db3a27-89da-54a8-adb9-cc8998b10584';
update public.visuals set title = 'Mean: level the bars out' where id = '4755115d-6b9b-5922-b347-6478195681ec';
update public.visuals set title = 'Hundred square' where id = 'b837710a-3406-5a4e-9d61-fb5d1bd1e02b';
