BEGIN;
CREATE TABLE finance_fee_rule (
  id uuid PRIMARY KEY,
  membership_type_id uuid NOT NULL REFERENCES club_membership_type(id),
  category_id uuid NOT NULL REFERENCES finance_category(id),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  effective_month date NOT NULL CHECK (extract(day FROM effective_month) = 1),
  due_day integer NOT NULL CHECK (due_day BETWEEN 1 AND 28),
  partial_policy text NOT NULL CHECK (partial_policy IN ('full', 'skip')),
  actor_id text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (membership_type_id, effective_month)
);
CREATE TABLE finance_fee_charge (
  title_id uuid PRIMARY KEY REFERENCES finance_title(id),
  membership_id uuid NOT NULL REFERENCES club_membership(id),
  person_id uuid NOT NULL REFERENCES club_person(id),
  rule_id uuid NOT NULL REFERENCES finance_fee_rule(id),
  month date NOT NULL CHECK (extract(day FROM month) = 1),
  UNIQUE (membership_id, month)
);
CREATE TABLE finance_reconciliation (
  id uuid PRIMARY KEY,
  actor_id text NOT NULL REFERENCES "user"(id),
  account_id uuid NOT NULL REFERENCES finance_account(id),
  through_on date NOT NULL,
  expected_cents numeric(30,0) NOT NULL,
  observed_cents bigint NOT NULL,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE finance_period_action (
  id uuid PRIMARY KEY,
  actor_id text NOT NULL REFERENCES "user"(id),
  kind text NOT NULL CHECK (kind IN ('rule','generate','reconcile')),
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER immutable_fee_rule BEFORE UPDATE OR DELETE ON finance_fee_rule FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_fee_charge BEFORE UPDATE OR DELETE ON finance_fee_charge FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_reconciliation BEFORE UPDATE OR DELETE ON finance_reconciliation FOR EACH ROW EXECUTE FUNCTION finance_immutable();
CREATE TRIGGER immutable_period_action BEFORE UPDATE OR DELETE ON finance_period_action FOR EACH ROW EXECUTE FUNCTION finance_immutable();
COMMIT;
