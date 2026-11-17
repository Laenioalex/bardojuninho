BEGIN;
CREATE TABLE finance_permission (
  user_id text NOT NULL REFERENCES "user"(id),
  permission text NOT NULL CHECK (permission IN ('treasury', 'approver')),
  PRIMARY KEY (user_id, permission)
);
CREATE TABLE finance_account (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  kind text NOT NULL CHECK (kind IN ('cash', 'bank'))
);
CREATE TABLE finance_category (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  kind text NOT NULL CHECK (kind IN ('receivable', 'payable'))
);
CREATE TABLE finance_title (
  id uuid PRIMARY KEY,
  category_id uuid NOT NULL REFERENCES finance_category(id),
  kind text NOT NULL CHECK (kind IN ('receivable', 'payable')),
  counterparty text NOT NULL CHECK (char_length(btrim(counterparty)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 200),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  issued_on date NOT NULL,
  due_on date NOT NULL,
  created_by text NOT NULL REFERENCES "user"(id),
  approved_by text REFERENCES "user"(id),
  CHECK (approved_by IS NULL OR (kind = 'payable' AND approved_by <> created_by))
);
CREATE TABLE finance_operation (
  id uuid PRIMARY KEY,
  actor_id text NOT NULL REFERENCES "user"(id),
  kind text NOT NULL CHECK (kind IN ('account', 'category', 'title', 'approve', 'settle', 'reverse', 'transfer')),
  payload jsonb NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE finance_settlement (
  id uuid PRIMARY KEY REFERENCES finance_operation(id),
  title_id uuid NOT NULL REFERENCES finance_title(id),
  account_id uuid NOT NULL REFERENCES finance_account(id),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  paid_on date NOT NULL,
  method text NOT NULL CHECK (char_length(btrim(method)) BETWEEN 1 AND 80)
);
CREATE TABLE finance_reversal (
  id uuid PRIMARY KEY REFERENCES finance_operation(id),
  settlement_id uuid UNIQUE NOT NULL REFERENCES finance_settlement(id),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 500)
);
CREATE TABLE finance_entry (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  operation_id uuid NOT NULL REFERENCES finance_operation(id),
  account_id uuid NOT NULL REFERENCES finance_account(id),
  amount_cents bigint NOT NULL CHECK (amount_cents <> 0),
  occurred_on date NOT NULL,
  UNIQUE (operation_id, account_id)
);
CREATE FUNCTION finance_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Registro financeiro imutável';
END;
$$;
CREATE TRIGGER immutable_operation BEFORE UPDATE OR DELETE ON finance_operation FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_entry BEFORE UPDATE OR DELETE ON finance_entry FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_settlement BEFORE UPDATE OR DELETE ON finance_settlement FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_reversal BEFORE UPDATE OR DELETE ON finance_reversal FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE FUNCTION finance_title_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Título financeiro preservado';
  END IF;
  IF (to_jsonb(NEW) - 'approved_by') IS DISTINCT FROM (to_jsonb(OLD) - 'approved_by')
     OR OLD.approved_by IS NOT NULL OR NEW.approved_by IS NULL THEN
    RAISE EXCEPTION 'Título financeiro preservado';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER preserved_title BEFORE UPDATE OR DELETE ON finance_title FOR EACH ROW EXECUTE FUNCTION finance_title_guard();
COMMIT;
