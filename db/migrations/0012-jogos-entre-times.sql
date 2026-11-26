BEGIN;

CREATE TABLE club_opponent_crest (
  opponent_id uuid PRIMARY KEY REFERENCES club_opponent(id),
  image_type text NOT NULL CHECK (image_type IN ('image/png', 'image/jpeg')),
  image_data bytea NOT NULL CHECK (octet_length(image_data) BETWEEN 8 AND 524288)
);

CREATE TABLE club_neutral_match (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES club_opponent(id),
  away_id uuid NOT NULL REFERENCES club_opponent(id),
  starts_at timestamptz NOT NULL,
  venue text,
  home_score integer CHECK (home_score >= 0),
  away_score integer CHECK (away_score >= 0),
  home_shots integer CHECK (home_shots >= 0),
  away_shots integer CHECK (away_shots >= 0),
  home_saves integer CHECK (home_saves >= 0),
  away_saves integer CHECK (away_saves >= 0),
  home_fouls integer CHECK (home_fouls >= 0),
  away_fouls integer CHECK (away_fouls >= 0),
  version integer NOT NULL DEFAULT 1,
  UNIQUE (home_id, away_id, starts_at),
  CHECK (home_id <> away_id),
  CHECK ((home_score IS NULL) = (away_score IS NULL))
);

CREATE TABLE club_neutral_goal (
  id uuid PRIMARY KEY,
  match_id uuid NOT NULL REFERENCES club_neutral_match(id),
  side text NOT NULL CHECK (side IN ('home', 'away')),
  scorer text,
  minute integer CHECK (minute >= 0),
  removed_at timestamptz
);
CREATE INDEX club_neutral_goal_match ON club_neutral_goal(match_id);

CREATE TABLE club_neutral_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  match_id uuid NOT NULL REFERENCES club_neutral_match(id),
  actor_id text NOT NULL REFERENCES "user"(id),
  action text NOT NULL,
  reason text,
  before_state jsonb,
  after_state jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
