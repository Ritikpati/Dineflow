alter table restaurant_tables add column area text not null default 'Main Hall' check (area in ('Main Hall','Terrace','Bar Lounge'));
update restaurant_tables set area = case when table_number between 11 and 15 then 'Terrace' when table_number > 15 then 'Bar Lounge' else 'Main Hall' end;
