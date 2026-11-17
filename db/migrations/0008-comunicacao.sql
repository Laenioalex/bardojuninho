BEGIN;
CREATE TABLE communication_preference (
  user_id text PRIMARY KEY REFERENCES "user"(id),
  whatsapp_allowed boolean NOT NULL DEFAULT false,
  phone text CHECK (phone ~ '^[1-9][0-9]{7,14}$'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT whatsapp_allowed OR phone IS NOT NULL)
);
CREATE TABLE communication_template (
  id uuid PRIMARY KEY,
  created_by text NOT NULL REFERENCES "user"(id),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE communication_notice (
  id uuid PRIMARY KEY,
  created_by text NOT NULL REFERENCES "user"(id),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 150),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE communication_recipient (
  notice_id uuid NOT NULL REFERENCES communication_notice(id),
  user_id text NOT NULL REFERENCES "user"(id),
  PRIMARY KEY (notice_id,user_id)
);
CREATE TABLE communication_attempt (
  id uuid PRIMARY KEY,
  notice_id uuid NOT NULL,
  user_id text NOT NULL,
  prepared_by text NOT NULL REFERENCES "user"(id),
  prepared_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (notice_id,user_id) REFERENCES communication_recipient(notice_id,user_id)
);
CREATE TABLE communication_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id text NOT NULL REFERENCES "user"(id),
  operation text NOT NULL CHECK (operation IN ('consent','template','notice','prepared','opened')),
  resource_id text NOT NULL,
  detail text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION communication_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Histórico de comunicação preservado';
END;
$$;
CREATE TRIGGER immutable_notice BEFORE UPDATE OR DELETE ON communication_notice FOR EACH ROW EXECUTE FUNCTION communication_immutable();
CREATE TRIGGER immutable_recipient BEFORE UPDATE OR DELETE ON communication_recipient FOR EACH ROW EXECUTE FUNCTION communication_immutable();
CREATE TRIGGER immutable_template BEFORE UPDATE OR DELETE ON communication_template FOR EACH ROW EXECUTE FUNCTION communication_immutable();
CREATE TRIGGER immutable_attempt BEFORE UPDATE OR DELETE ON communication_attempt FOR EACH ROW EXECUTE FUNCTION communication_immutable();
CREATE TRIGGER immutable_communication_audit BEFORE UPDATE OR DELETE ON communication_audit FOR EACH ROW EXECUTE FUNCTION communication_immutable();
COMMIT;
