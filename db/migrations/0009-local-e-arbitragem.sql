BEGIN;

ALTER TABLE club_match
  ADD COLUMN venue_state text CHECK (venue_state ~ '^[A-Z]{2}$'),
  ADD COLUMN venue_city text CHECK (char_length(btrim(venue_city)) BETWEEN 1 AND 100),
  ADD COLUMN venue_neighborhood text CHECK (char_length(btrim(venue_neighborhood)) BETWEEN 1 AND 100),
  ADD COLUMN referee text CHECK (char_length(btrim(referee)) BETWEEN 1 AND 120);

COMMIT;
