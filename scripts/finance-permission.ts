import { database, transaction } from "../src/lib/db";

async function main() {
  const [email, permission, mode] = process.argv.slice(2);
  if (!email || !["treasury","approver"].includes(permission) || !["grant","revoke"].includes(mode)) {
    throw new Error("Use e-mail, treasury ou approver, e grant ou revoke.");
  }
  try {
    await transaction(async (client) => {
      const { rows: [user] } = await client.query<{ id: string }>(
        'SELECT id FROM "user" WHERE email = $1 AND club_status = \'active\' FOR UPDATE', [email.toLowerCase()]);
      if (!user) throw new Error("Conta ativa não encontrada.");
      if (mode === "grant") {
        await client.query("INSERT INTO finance_permission (user_id,permission) VALUES ($1,$2) ON CONFLICT DO NOTHING",
          [user.id,permission]);
      } else {
        await client.query("DELETE FROM finance_permission WHERE user_id = $1 AND permission = $2", [user.id,permission]);
      }
      await client.query('DELETE FROM session WHERE "userId" = $1', [user.id]);
      await client.query("INSERT INTO identity_audit (action,target_id) VALUES ($1,$2)",
        [`finance_${mode}_${permission}`,user.id]);
    });
    process.stdout.write("Permissão atualizada. A conta precisa entrar novamente.\n");
  } finally {
    await database().end();
  }
}

void main();
