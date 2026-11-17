BEGIN;

CREATE TABLE club_person (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id text UNIQUE REFERENCES "user"(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120)
);

CREATE TABLE club_athlete (
  person_id uuid PRIMARY KEY REFERENCES club_person(id),
  sporting_name text CHECK (char_length(btrim(sporting_name)) BETWEEN 1 AND 120),
  position text CHECK (char_length(btrim(position)) BETWEEN 1 AND 80),
  shirt_number integer CHECK (shirt_number >= 0)
);

CREATE TABLE club_membership_type (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 80)
);
CREATE UNIQUE INDEX club_membership_type_label ON club_membership_type (lower(label));

CREATE TABLE club_membership (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES club_person(id),
  type_id uuid NOT NULL REFERENCES club_membership_type(id),
  starts_on date NOT NULL,
  ends_on date CHECK (ends_on > starts_on),
  UNIQUE (person_id, type_id, starts_on)
);
CREATE UNIQUE INDEX club_membership_open ON club_membership (person_id, type_id) WHERE ends_on IS NULL;

CREATE TABLE club_season (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 100),
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK (ends_on >= starts_on),
  archived boolean NOT NULL DEFAULT false
);

CREATE TABLE club_opponent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  city text CHECK (char_length(btrim(city)) BETWEEN 1 AND 100),
  neighborhood text CHECK (char_length(btrim(neighborhood)) BETWEEN 1 AND 100),
  archived boolean NOT NULL DEFAULT false
);

CREATE TABLE club_registry_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id text NOT NULL REFERENCES "user"(id),
  operation text NOT NULL,
  target_id uuid NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
