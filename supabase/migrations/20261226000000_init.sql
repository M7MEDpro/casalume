-- Casalume. The page may ask for anything; whether a home can be seen, and when, is decided here.
create type deal as enum ('rent', 'sale');
create type home_status as enum ('open', 'reserved', 'taken');
create type viewing_status as enum ('booked', 'cancelled');

create table agents (id text primary key, name text not null, user_id uuid unique references auth.users on delete set null);
create table homes (
  id text primary key, street text not null, area text not null, deal deal not null, kind text not null check (kind in ('Apartment', 'Studio', 'House')),
  price int not null check (price > 0), charges int not null check (charges >= 0), beds int not null check (beds >= 0), baths int not null check (baths > 0), m2 int not null check (m2 > 0),
  floor int, year int not null, energy text not null, features text[] not null, photos text[] not null, about text not null,
  lng float8 not null, lat float8 not null, agent text not null references agents, status home_status not null default 'open', listed date not null
);
create table viewings (
  id uuid primary key, home_id text not null references homes on delete cascade, agent text not null references agents, day date not null, at time not null,
  name text not null check (name <> ''), email text not null check (email ~ '^\S+@\S+\.\S{2,}$'), phone text not null check (length(regexp_replace(phone, '\D', '', 'g')) >= 9),
  status viewing_status not null default 'booked', because text check (because in ('you', 'taken'))
);
-- The two promises. An agent is never in two places at once, and neither is the person they are meeting.
create unique index one_place_at_a_time on viewings (agent, day, at) where status = 'booked';
create unique index one_viewing_at_a_time on viewings (email, day, at) where status = 'booked';
create index on viewings (home_id, day);

alter table agents enable row level security;
alter table homes enable row level security;
alter table viewings enable row level security;
create policy "anyone looks" on homes for select using (true);
revoke all on agents, homes, viewings from anon, authenticated;
grant select on homes to anon, authenticated;

create function refuse(p_why jsonb) returns void language plpgsql as
  $$ begin raise exception 'refused' using errcode = 'P0001', hint = p_why::text; end $$;
create function is_agent() returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from agents where user_id = auth.uid()) $$;
create function agents_only() returns void language plpgsql stable set search_path = public as
  $$ begin if not is_agent() then raise exception 'agents only' using errcode = '42501'; end if; end $$;
create function lisbon_now() returns timestamp language sql stable as $$ select now() at time zone 'Europe/Lisbon' $$;

create function is_open_hour(p_day date, p_at time) returns boolean language sql immutable as $$
  select case extract(dow from p_day) when 0 then false when 6 then p_at in ('10:00', '11:00', '12:00') else p_at in ('10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00') end
$$;
create function viewing_json(v viewings) returns jsonb language sql stable as $$
  select jsonb_build_object('id', v.id, 'homeId', v.home_id, 'agent', v.agent, 'day', v.day, 'at', to_char(v.at, 'HH24:MI'), 'name', v.name, 'email', v.email, 'phone', v.phone, 'status', v.status, 'because', v.because)
$$;

create function all_homes() returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(h) - 'lng' - 'lat' || jsonb_build_object('at', jsonb_build_array(h.lng, h.lat)) order by h.listed desc), '[]') from homes h
$$;
-- Only that the hour is gone. Not who took it, or for which home.
create function busy_hours() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(agent || ' ' || day || ' ' || to_char(at, 'HH24:MI')), '[]') from viewings where status = 'booked' and day between lisbon_now()::date and lisbon_now()::date + 21
$$;

create function book_viewing(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v viewings; h homes; v_id uuid := (p ->> 'id')::uuid; v_day date := (p ->> 'day')::date; v_at time := (p ->> 'at')::time; v_email text := lower(trim(p ->> 'email')); v_which text;
begin
  -- Locking the home means nobody can mark it let between the check and the booking.
  select * into h from homes where id = p ->> 'homeId' for share;
  if not found then perform refuse('{"why":"details"}'); end if;
  select * into v from viewings where id = v_id;
  if found then
    if v.email is distinct from v_email then perform refuse('{"why":"details"}'); end if;
    return viewing_json(v);
  end if;
  if h.status <> 'open' then perform refuse(jsonb_build_object('why', 'closed', 'status', h.status)); end if;
  if v_day is null or v_at is null or not is_open_hour(v_day, v_at) or v_day + v_at < lisbon_now() + interval '2 hours' or v_day > lisbon_now()::date + 21 then perform refuse('{"why":"slot"}'); end if;
  select * into v from viewings where home_id = h.id and email = v_email and status = 'booked' and day + at > lisbon_now() limit 1;
  if found then perform refuse(jsonb_build_object('why', 'already', 'day', v.day, 'at', to_char(v.at, 'HH24:MI'))); end if;
  begin
    insert into viewings (id, home_id, agent, day, at, name, email, phone) values (v_id, h.id, h.agent, v_day, v_at, trim(p ->> 'name'), v_email, trim(p ->> 'phone')) returning * into v;
  exception
    when unique_violation then
      get stacked diagnostics v_which = constraint_name;
      -- The same press arriving twice at the same moment is one viewing.
      if v_which = 'viewings_pkey' then select * into v from viewings where id = v_id and email = v_email; if found then return viewing_json(v); end if; end if;
      perform refuse(case v_which when 'one_viewing_at_a_time' then '{"why":"clash"}' else '{"why":"slot"}' end::jsonb);
    when check_violation or not_null_violation then perform refuse('{"why":"details"}');
  end;
  return viewing_json(v);
end $$;

-- The id is the key. It is random, made on the visitor's page, and never listed anywhere.
create function my_viewings(p_ids uuid[]) returns jsonb language sql stable security definer set search_path = public as
  $$ select coalesce(jsonb_agg(viewing_json(v) order by v.day, v.at), '[]') from viewings v where v.id = any (p_ids[1:50]) $$;
create function cancel_viewing(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare v viewings;
begin
  update viewings set status = 'cancelled', because = 'you' where id = p_id and status = 'booked' and day + at > lisbon_now();
  select * into v from viewings where id = p_id;
  if not found then raise exception 'no such viewing'; end if;
  return viewing_json(v);
end $$;

create function diary(p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform agents_only();
  return (select coalesce(jsonb_agg(viewing_json(v) order by v.day, v.at), '[]') from viewings v where v.day between p_from and least(p_to, p_from + 31));
end $$;
-- Letting a home calls off every viewing still to come, in the same step. Returns how many people to ring.
create function set_status(p_home text, p_status home_status) returns int language plpgsql security definer set search_path = public as $$
declare n int := 0;
begin
  perform agents_only();
  update homes set status = p_status where id = p_home;
  if not found then raise exception 'no such home'; end if;
  if p_status = 'taken' then
    update viewings set status = 'cancelled', because = 'taken' where home_id = p_home and status = 'booked' and day + at > lisbon_now();
    get diagnostics n = row_count;
  end if;
  return n;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function all_homes(), busy_hours(), book_viewing(jsonb), my_viewings(uuid[]), cancel_viewing(uuid) to anon, authenticated;
grant execute on function diary(date, date), set_status(text, home_status) to authenticated;
