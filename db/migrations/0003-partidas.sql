BEGIN;

CREATE TABLE club_match (
  id uuid PRIMARY KEY,
  season_id uuid NOT NULL REFERENCES club_season(id),
  opponent_id uuid NOT NULL REFERENCES club_opponent(id),
  starts_at timestamptz NOT NULL,
  venue text NOT NULL CHECK (char_length(btrim(venue)) BETWEEN 1 AND 140),
  club_is_home boolean NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'postponed', 'cancelled', 'finalized')),
  published_at timestamptz,
  home_score integer CHECK (home_score >= 0),
  away_score integer CHECK (away_score >= 0),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  CHECK (
    (status = 'finalized' AND home_score IS NOT NULL AND away_score IS NOT NULL)
    OR (status <> 'finalized' AND home_score IS NULL AND away_score IS NULL)
  ),
  CHECK (status <> 'scheduled' OR published_at IS NULL)
);
CREATE INDEX club_match_season_starts ON club_match (season_id, starts_at);
CREATE INDEX club_match_public_starts ON club_match (starts_at) WHERE published_at IS NOT NULL;

CREATE TABLE club_match_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES club_match(id),
  kind text NOT NULL CHECK (kind IN ('goal', 'yellow', 'red')),
  athlete_id uuid NOT NULL REFERENCES club_athlete(person_id),
  assistant_id uuid REFERENCES club_athlete(person_id),
  minute integer CHECK (minute >= 0),
  removed_at timestamptz,
  CHECK (assistant_id IS NULL OR (kind = 'goal' AND assistant_id <> athlete_id))
);
CREATE INDEX club_match_event_match ON club_match_event (match_id);

CREATE TABLE club_match_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  match_id uuid NOT NULL REFERENCES club_match(id),
  actor_id text NOT NULL REFERENCES "user"(id),
  operation text NOT NULL,
  reason text,
  before_state jsonb,
  after_state jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX club_match_audit_match ON club_match_audit (match_id, id);

COMMIT;
