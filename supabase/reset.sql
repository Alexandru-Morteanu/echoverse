-- RESET (only for a fresh SoundBridge project). Deletes the SoundBridge tables and ALL their data.
-- Use it when 0001_schema.sql fails with errors like: column "date" does not exist
-- (it means a table with the same name already existed with other columns, so CREATE TABLE IF NOT EXISTS skipped it).
-- Order: run this file, then 0001_schema.sql, then 0002_rls.sql, then `npm run seed`.

drop table if exists ai_cache cascade;
drop table if exists artist_voice cascade;
drop table if exists messages cascade;
drop table if exists threads cascade;
drop table if exists applications cascade;
drop table if exists campaigns cascade;
drop table if exists events cascade;
drop table if exists organizers cascade;
drop table if exists label_roster cascade;
drop table if exists labels cascade;
drop table if exists appearances cascade;
drop table if exists artist_stats cascade;
drop table if exists songs cascade;
drop table if exists artists cascade;
drop table if exists profiles cascade;
