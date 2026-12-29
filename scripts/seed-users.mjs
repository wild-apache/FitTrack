import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

function readDevVar(name) {
  if (!existsSync(".dev.vars")) return undefined;
  const line = readFileSync(".dev.vars", "utf8").split(/\\r?\\n/).find((entry) => entry.startsWith(name + "="));
  if (!line) return undefined;
  let value = line.slice(name.length + 1).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
  return value;
}

const raw = process.env.FITTRACK_USERS_JSON || readDevVar("FITTRACK_USERS_JSON");
if (!raw) {
  console.error("Set FITTRACK_USERS_JSON in .dev.vars before running npm run seed:users.");
  process.exit(1);
}

let users;
try { users = JSON.parse(raw); } catch { throw new Error("FITTRACK_USERS_JSON must be valid JSON."); }
if (!Array.isArray(users) || users.length < 1 || users.length > 5) throw new Error("Provide between one and five users.");
const seen = new Set();
const values = users.map((user) => {
  const username = String(user.username || "").trim().toLowerCase();
  const password = String(user.password || "");
  const displayName = String(user.displayName || username).trim();
  if (!/^[a-z0-9_-]{3,40}$/.test(username)) throw new Error("Invalid username: " + username);
  if (password.length < 1 || password.length > 200) throw new Error("Invalid password for " + username);
  if (seen.has(username)) throw new Error("Duplicate username: " + username);
  seen.add(username);
  const saltBytes = randomBytes(16);
  const salt = saltBytes.toString("base64url");
  const hash = pbkdf2Sync(password, saltBytes, 210000, 32, "sha256").toString("base64url");
  return { id:randomUUID(), username, displayName, hash, salt };
});

const esc = (value) => "'" + String(value).replace(/'/g, "''") + "'";
const statements = values.map(u =>
  "INSERT INTO users (id,username,display_name,password_hash,password_salt) VALUES (" +
  [u.id,u.username,u.displayName,u.hash,u.salt].map(esc).join(",") +
  ") ON CONFLICT(username) DO UPDATE SET display_name=excluded.display_name,password_hash=excluded.password_hash,password_salt=excluded.password_salt;"
).join("\n");

const remote = process.argv.includes("--remote");
const args = ["wrangler","d1","execute","fittrack-db", ...(remote ? ["--remote"] : ["--local"]), "--command", statements];
execFileSync("npx", args, { stdio:"inherit" });
console.log("Seeded " + values.length + " FitTrack accounts in " + (remote ? "remote" : "local") + " D1.");
