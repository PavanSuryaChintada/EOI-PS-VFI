-- Reference data. Västerås only in the demo (Q-07).
insert into public.municipalities (id, name) values ('vasteras', 'Västerås')
on conflict (id) do update set name = excluded.name;

update public.app_settings set value = '90' where key = 'stale_after_days';
update public.app_settings set value = '24' where key = 'reminder_lead_hours';
