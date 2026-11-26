BEGIN;

ALTER TABLE club_match
  ADD COLUMN club_shots integer CHECK (club_shots >= 0),
  ADD COLUMN club_saves integer CHECK (club_saves >= 0),
  ADD COLUMN club_fouls integer CHECK (club_fouls >= 0);

COMMIT;
