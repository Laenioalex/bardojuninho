import { issueInvitation } from "../src/lib/invitations";
import { database } from "../src/lib/db";

async function main() {
  try {
    const email = process.argv[2] ?? "";
    const code = await issueInvitation(email, null);
    if (code) {
      process.stdout.write(`Código de uso único para /convite (24 h): ${code}\n`);
    } else {
      process.stderr.write("Não foi possível emitir o convite. Verifique o e-mail e os convites administrativos existentes.\n");
      process.exitCode = 1;
    }
  } finally {
    await database().end();
  }
}

void main();
