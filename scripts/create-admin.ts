import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";

async function main() {
  const [username, password] = process.argv.slice(2);
  if (!username || !password || password.length < 12) {
    console.error("Usage: create-admin.ts <username> <password of 12+ characters>");
    process.exit(1);
  }
  const sql = neon(process.env.DATABASE_URL!);
  const hash = await bcrypt.hash(password, 12);
  await sql`
    INSERT INTO admin_users (username, password_hash)
    VALUES (${username}, ${hash})
    ON CONFLICT (username)
    DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = true`;
  console.log(`Admin "${username}" is ready.`);
}
main();