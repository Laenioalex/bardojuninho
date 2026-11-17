BEGIN;

CREATE TABLE club_invitation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES club_match(id),
  athlete_id uuid NOT NULL REFERENCES club_athlete(person_id),
  response text NOT NULL DEFAULT 'pending' CHECK (response IN ('pending', 'confirmed', 'declined')),
  invited_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  UNIQUE (match_id, athlete_id),
  CHECK ((response = 'pending') = (responded_at IS NULL))
);
CREATE INDEX club_invitation_athlete ON club_invitation (athlete_id);

CREATE TABLE club_invitation_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  invitation_id uuid NOT NULL REFERENCES club_invitation(id),
  actor_id text NOT NULL REFERENCES "user"(id),
  operation text NOT NULL CHECK (operation IN ('invite', 'respond')),
  previous_response text,
  new_response text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
