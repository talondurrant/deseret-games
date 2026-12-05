// Grant (or with --revoke, remove) admin on an existing account.
//   pnpm make-admin you@example.com
//   pnpm make-admin you@example.com --revoke
// Uses DATABASE_URL from the environment (`node --env-file=.env.local`).
import { neon } from "@neondatabase/serverless";

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error("Usage: pnpm make-admin <email> [--revoke]");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const role = flag === "--revoke" ? null : "admin";
const rows = await sql`
  update neon_auth.user set role = ${role}, "updatedAt" = now()
  where lower(email) = lower(${email})
  returning email, role`;

if (!rows.length) {
  console.error(`No account for ${email}. Sign up in the app first.`);
  process.exit(1);
}
console.log(`${rows[0].email}: ${rows[0].role ?? "reader"}`);
