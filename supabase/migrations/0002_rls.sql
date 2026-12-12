-- Row Level Security (PLAN.md §6.2)

alter table profiles enable row level security;
alter table artists enable row level security;
alter table songs enable row level security;
alter table artist_stats enable row level security;
alter table appearances enable row level security;
alter table labels enable row level security;
alter table label_roster enable row level security;
alter table organizers enable row level security;
alter table events enable row level security;
alter table campaigns enable row level security;
alter table applications enable row level security;
alter table threads enable row level security;
alter table messages enable row level security;
alter table artist_voice enable row level security;
alter table ai_cache enable row level security; -- no policies: service role only

-- Public read
create policy "public read" on artists for select using (true);
create policy "public read" on songs for select using (true);
create policy "public read" on artist_stats for select using (true);
create policy "public read" on appearances for select using (true);
create policy "public read" on labels for select using (true);
create policy "public read" on label_roster for select using (true);
create policy "public read" on organizers for select using (true);
create policy "public read" on events for select using (true);
create policy "public read" on campaigns for select using (true);

-- Profiles: own row
create policy "own profile read" on profiles for select using (id = auth.uid());
create policy "own profile insert" on profiles for insert with check (id = auth.uid());
-- Participants need each other's display names in the inbox
create policy "thread participant names" on profiles for select using (
  exists (
    select 1 from threads t join artists a on a.id = t.artist_id
    where (t.counterpart_profile_id = profiles.id and a.profile_id = auth.uid())
       or (a.profile_id = profiles.id and t.counterpart_profile_id = auth.uid())
  )
);

-- Owner writes
create policy "owner insert" on artists for insert with check (profile_id = auth.uid());
create policy "owner update" on artists for update using (profile_id = auth.uid());
create policy "owner insert" on labels for insert with check (profile_id = auth.uid());
create policy "owner update" on labels for update using (profile_id = auth.uid());
create policy "owner insert" on organizers for insert with check (profile_id = auth.uid());
create policy "owner update" on organizers for update using (profile_id = auth.uid());

create policy "organizer writes events" on events for insert
  with check (exists (select 1 from organizers o where o.id = organizer_id and o.profile_id = auth.uid()));
create policy "organizer updates events" on events for update
  using (exists (select 1 from organizers o where o.id = organizer_id and o.profile_id = auth.uid()));

create policy "label writes campaigns" on campaigns for insert
  with check (exists (select 1 from labels l where l.id = label_id and l.profile_id = auth.uid()));
create policy "label updates campaigns" on campaigns for update
  using (exists (select 1 from labels l where l.id = label_id and l.profile_id = auth.uid()));

create policy "artist writes songs" on songs for all
  using (exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid()));
create policy "artist writes stats" on artist_stats for all
  using (exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid()));
create policy "artist voice" on artist_voice for all
  using (exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid()));

-- Applications
create policy "artist applies" on applications for insert
  with check (exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid()));
create policy "artist or owner reads" on applications for select using (
  exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid())
  or exists (select 1 from events e join organizers o on o.id = e.organizer_id where e.id = event_id and o.profile_id = auth.uid())
  or exists (select 1 from campaigns c join labels l on l.id = c.label_id where c.id = campaign_id and l.profile_id = auth.uid())
);
create policy "artist or owner updates" on applications for update using (
  exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid())
  or exists (select 1 from events e join organizers o on o.id = e.organizer_id where e.id = event_id and o.profile_id = auth.uid())
  or exists (select 1 from campaigns c join labels l on l.id = c.label_id where c.id = campaign_id and l.profile_id = auth.uid())
);

-- Threads & messages: participants only
create policy "participants read threads" on threads for select using (
  counterpart_profile_id = auth.uid()
  or exists (select 1 from artists a where a.id = artist_id and a.profile_id = auth.uid())
);
create policy "counterpart starts threads" on threads for insert with check (counterpart_profile_id = auth.uid());

create policy "participants read messages" on messages for select using (
  exists (
    select 1 from threads t left join artists a on a.id = t.artist_id
    where t.id = thread_id and (t.counterpart_profile_id = auth.uid() or a.profile_id = auth.uid())
  )
);
create policy "participants send messages" on messages for insert with check (
  sender_profile_id = auth.uid() and exists (
    select 1 from threads t left join artists a on a.id = t.artist_id
    where t.id = thread_id and (t.counterpart_profile_id = auth.uid() or a.profile_id = auth.uid())
  )
);
