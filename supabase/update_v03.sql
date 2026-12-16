-- Seulement si la base V02 existe déjà
alter table items drop constraint if exists items_kind_check;
alter table items add constraint items_kind_check check (kind in ('settings','prompt','category','platform','resource','product','video','social'));
insert into items values ('s1','social',true,$j${"id":"s1","name":"Facebook","url":"","order":1}$j$) on conflict (id) do nothing;
insert into items values ('s2','social',true,$j${"id":"s2","name":"YouTube","url":"","order":2}$j$) on conflict (id) do nothing;
insert into items values ('s3','social',true,$j${"id":"s3","name":"Instagram","url":"","order":3}$j$) on conflict (id) do nothing;
insert into items values ('s4','social',true,$j${"id":"s4","name":"TikTok","url":"","order":4}$j$) on conflict (id) do nothing;
insert into items values ('s5','social',true,$j${"id":"s5","name":"WhatsApp","url":"","order":5}$j$) on conflict (id) do nothing;
