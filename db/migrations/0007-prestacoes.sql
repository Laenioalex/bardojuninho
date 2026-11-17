BEGIN;
CREATE TABLE finance_statement (
  id uuid PRIMARY KEY,
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK (ends_on >= starts_on),
  version integer NOT NULL CHECK (version > 0),
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_by text REFERENCES "user"(id),
  approved_at timestamptz,
  published_at timestamptz,
  previous_id uuid REFERENCES finance_statement(id),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 500),
  snapshot jsonb NOT NULL,
  checksum text NOT NULL,
  source_checksum text NOT NULL,
  UNIQUE (starts_on, ends_on, version),
  CHECK ((approved_by IS NULL) = (approved_at IS NULL)),
  CHECK (approved_by IS NULL OR approved_by <> created_by),
  CHECK (published_at IS NULL OR approved_by IS NOT NULL)
);
CREATE TABLE finance_statement_reader (
  statement_id uuid NOT NULL REFERENCES finance_statement(id),
  user_id text NOT NULL REFERENCES "user"(id),
  PRIMARY KEY (statement_id,user_id)
);
CREATE TABLE finance_statement_audit (
  id uuid PRIMARY KEY,
  statement_id uuid NOT NULL REFERENCES finance_statement(id),
  actor_id text NOT NULL REFERENCES "user"(id),
  operation text NOT NULL CHECK (operation IN ('create','approve','publish')),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER immutable_statement_reader BEFORE UPDATE OR DELETE ON finance_statement_reader FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_statement_audit BEFORE UPDATE OR DELETE ON finance_statement_audit FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE FUNCTION finance_statement_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Prestação preservada';
  END IF;
  IF OLD.published_at IS NOT NULL OR
     (to_jsonb(NEW) - ARRAY['approved_by','approved_at','published_at']) IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['approved_by','approved_at','published_at']) THEN
    RAISE EXCEPTION 'Prestação preservada';
  END IF;
  IF OLD.approved_by IS NOT NULL AND (NEW.approved_by IS DISTINCT FROM OLD.approved_by OR NEW.approved_at IS DISTINCT FROM OLD.approved_at) THEN
    RAISE EXCEPTION 'Aprovação preservada';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER preserved_statement BEFORE UPDATE OR DELETE ON finance_statement FOR EACH ROW EXECUTE FUNCTION finance_statement_guard();
COMMIT;
