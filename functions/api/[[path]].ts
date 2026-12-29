interface Env {
  DB: D1Database;
  SESSION_SECRET: string;
}

interface UserRow {
  id: string;
  username: string;
  display_name: string;
  password_hash: string;
  password_salt: string;
}

const encoder = new TextEncoder();
const COOKIE = "fittrack_session";
const SESSION_SECONDS = 60 * 60 * 24 * 14;

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

function base64url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => binary += String.fromCharCode(b));
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decodeBase64url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function hmac(secret: string, value: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

async function createToken(userId: string, secret: string): Promise<string> {
  const payload = base64url(encoder.encode(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
  return payload + "." + base64url(await hmac(secret, payload));
}

async function readUser(request: Request, env: Env): Promise<{id:string; username:string; displayName:string} | null> {
  const cookie = request.headers.get("Cookie") || "";
  const token = cookie.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token || !env.SESSION_SECRET) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  try {
    const expected = await hmac(env.SESSION_SECRET, payload);
    const supplied = decodeBase64url(signature);
    if (expected.length !== supplied.length || !expected.every((v, i) => v === supplied[i])) return null;
    const data = JSON.parse(new TextDecoder().decode(decodeBase64url(payload))) as {sub:string; exp:number};
    if (!data.sub || data.exp < Math.floor(Date.now() / 1000)) return null;
    const user = await env.DB.prepare("SELECT id, username, display_name FROM users WHERE id = ?").bind(data.sub).first<{id:string; username:string; display_name:string}>();
    return user ? { id:user.id, username:user.username, displayName:user.display_name } : null;
  } catch {
    return null;
  }
}

async function derivePassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name:"PBKDF2", salt:decodeBase64url(salt), iterations:100000, hash:"SHA-256" }, key, 256);
  return base64url(new Uint8Array(bits));
}

function cookieHeader(token: string, request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_SECONDS}${secure}`;
}

function clearCookie(request: Request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

function isString(value: unknown, max = 160): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const method = request.method;

  try {
    if (path === "health" && method === "GET") { const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM users").first<{count:number}>(); return json({ ok:true, service:"fittrack-api", database:"connected", userCount:row?.count ?? 0 }); }

    if (path === "auth/login" && method === "POST") {
      const body = await request.json() as {username?:unknown; password?:unknown};
      if (!isString(body.username, 40) || !isString(body.password, 200)) return json({error:"Enter your username and password."}, 400);
      const user = await env.DB.prepare("SELECT id, username, display_name, password_hash, password_salt FROM users WHERE username = ? COLLATE NOCASE").bind(body.username.trim()).first<UserRow>();
      if (!user) return json({error:"Incorrect username or password."}, 401);
      const candidate = await derivePassword(body.password, user.password_salt);
      if (candidate !== user.password_hash) return json({error:"Incorrect username or password."}, 401);
      const token = await createToken(user.id, env.SESSION_SECRET);
      return json({user:{id:user.id, username:user.username, displayName:user.display_name}}, 200, { "set-cookie":cookieHeader(token, request) });
    }

    if (path === "auth/logout" && method === "POST") return json({ok:true}, 200, {"set-cookie":clearCookie(request)});

    const user = await readUser(request, env);
    if (path === "auth/me" && method === "GET") return user ? json({user}) : json({user:null}, 401);
    if (!user) return json({error:"Please sign in to continue."}, 401);

    if (path === "workouts" && method === "GET") {
      const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
      const rows = await env.DB.prepare(
        "SELECT id, title, session_type, started_at, completed_at, duration_seconds, muscle_groups_json, soreness, energy, notes, status FROM workout_sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT ?"
      ).bind(user.id, limit).all();
      return json({workouts:rows.results});
    }

    if (path === "workouts" && method === "POST") {
      const body = await request.json() as {
        id?:string; title?:string; sessionType?:string; startedAt?:string; completedAt?:string;
        durationSeconds?:number; muscleGroups?:string[]; soreness?:number|null; energy?:number|null; notes?:string;
        status?:string; exercises?:Array<{key:string; name:string; muscleGroup:string; sets:Array<{reps:number; weightKg:number; durationSeconds?:number}>}>
      };
      if (!isString(body.title, 100) || !Array.isArray(body.exercises) || body.exercises.length > 30) return json({error:"Workout details are incomplete."}, 400);
      const id = crypto.randomUUID();
      const startedAt = isString(body.startedAt, 40) ? body.startedAt : new Date().toISOString();
      const muscleGroups = Array.isArray(body.muscleGroups) ? body.muscleGroups.filter(v => typeof v === "string").slice(0, 20) : [];
      const status = body.status === "in_progress" ? "in_progress" : "completed";
      const batch = [
        env.DB.prepare("INSERT INTO workout_sessions (id,user_id,title,session_type,started_at,completed_at,duration_seconds,muscle_groups_json,soreness,energy,notes,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
          .bind(id,user.id,body.title,body.sessionType || "strength",startedAt,body.completedAt || new Date().toISOString(),Math.max(0,Math.min(86400,Number(body.durationSeconds)||0)),JSON.stringify(muscleGroups),body.soreness ?? null,body.energy ?? null,(body.notes || "").slice(0,1000),status)
      ];
      for (const [index, exercise] of body.exercises.entries()) {
        if (!isString(exercise.name, 100) || !Array.isArray(exercise.sets)) continue;
        const exerciseId = crypto.randomUUID();
        batch.push(env.DB.prepare("INSERT INTO workout_exercises (id,session_id,exercise_key,exercise_name,muscle_group,sort_order) VALUES (?,?,?,?,?,?)")
          .bind(exerciseId,id,String(exercise.key || "custom").slice(0,80),exercise.name,String(exercise.muscleGroup || "Full Body").slice(0,40),index));
        for (const [setIndex, set] of exercise.sets.slice(0, 20).entries()) {
          batch.push(env.DB.prepare("INSERT INTO exercise_sets (id,workout_exercise_id,set_number,reps,weight_kg,duration_seconds,completed) VALUES (?,?,?,?,?,?,1)")
            .bind(crypto.randomUUID(),exerciseId,setIndex+1,Math.max(0,Math.min(1000,Number(set.reps)||0)),Math.max(0,Math.min(1000,Number(set.weightKg)||0)),set.durationSeconds ?? null));
        }
      }
      await env.DB.batch(batch);
      return json({ok:true,id}, 201);
    }

    if (path === "profile" && method === "GET") {
      const profile = await env.DB.prepare("SELECT age,height_cm,weight_kg,experience,goal,workout_days,session_minutes,location_type,equipment_json FROM profiles WHERE user_id = ?").bind(user.id).first();
      return json({profile});
    }

    return json({error:"Endpoint not found."}, 404);
  } catch (error) {
    return json({error:"Something went wrong. Please try again.", detail: error instanceof Error ? error.message : "Unknown error"}, 500);
  }
};
