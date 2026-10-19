const ALLOWED_ORIGINS = new Set(["https://aeronic.overly.cc", "http://localhost:3000", "https://aeronic.mossyearth256.chatgpt.site", "http://localhost:5173", "http://localhost:4173", "http://terminal.local:4173"]);
const PUBLISHABLE_KEY = "sb_publishable_4ksAZPQdA0yd_j4CrE6Wng_0iIuvlzl";
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
async function sha256(value: string) { return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))); }
async function fingerprint(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
function adminKey(): string {
  try { const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); if (keys.default) return keys.default; } catch {}
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}
export async function handler(req: Request): Promise<Response> {
  const origin = req.headers.get("origin");
  const cors: Record<string, string> = {
    "Vary":"Origin", "Cache-Control":"no-store", "Content-Type":"application/json",
    "Access-Control-Allow-Headers":"apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods":"POST, OPTIONS", "Access-Control-Max-Age":"3600",
    "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer"
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) cors["Access-Control-Allow-Origin"] = origin;
  const reply = (status: number, body: Record<string, unknown>, extra: Record<string,string> = {}) => new Response(JSON.stringify(body), {status,headers:{...cors,...extra}});
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply(403,{ok:false,message:"This origin is not allowed."});
  if (req.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
  if (req.method !== "POST") return reply(405,{ok:false,message:"Use the waitlist form to submit your email."},{Allow:"POST, OPTIONS"});
  // API-key validation replaces gateway JWT validation: publishable keys are not JWTs.
  // This public endpoint accepts only its own project key, never caller-supplied admin credentials.
  if (req.headers.get("apikey") !== PUBLISHABLE_KEY) return reply(401,{ok:false,message:"The waitlist could not authenticate this request."});
  if (!req.headers.get("content-type")?.includes("application/json")) return reply(415,{ok:false,message:"Please submit the waitlist form."});
  if (Number(req.headers.get("content-length") || "0") > 4096) return reply(413,{ok:false,message:"The request is too large."});
  try {
    const reader = req.body?.getReader();
    if (!reader) return reply(400,{ok:false,message:"The request is empty."});
    const chunks: Uint8Array[] = []; let total = 0;
    while (true) {
      const {done,value} = await reader.read(); if(done) break;
      total += value.byteLength;
      if(total > 4096) { await reader.cancel(); return reply(413,{ok:false,message:"The request is too large."}); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total); let offset = 0;
    for(const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.length; }
    let data: Record<string, unknown>;
    try { data = JSON.parse(new TextDecoder().decode(bytes)); } catch { return reply(400,{ok:false,message:"The request is not valid JSON."}); }
    if(!data || typeof data !== "object" || Array.isArray(data)) return reply(400,{ok:false,message:"Invalid request."});
    const action = data.action;
    if(action !== "join" && action !== "remove") return reply(400,{ok:false,message:"Invalid waitlist action."});
    let email = ""; let token = "";
    if(action === "join") {
      if(typeof data.website !== "string" || data.website !== "") return reply(400,{ok:false,message:"We couldn’t accept this submission. Please try again."});
      if(typeof data.elapsedMs !== "number" || !Number.isFinite(data.elapsedMs) || data.elapsedMs < 800) return reply(400,{ok:false,message:"Please take a moment to check your details, then try again."});
      if(data.consent !== true) return reply(400,{ok:false,message:"Please agree to receive Aeronic development and launch updates."});
      email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
      if(email.length < 5 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || /[\u0000-\u001f\u007f]/.test(email)) return reply(400,{ok:false,message:"Please enter a valid email address."});
      token = hex(crypto.getRandomValues(new Uint8Array(32)));
    } else {
      token = typeof data.token === "string" ? data.token : "";
      if(!/^[a-f0-9]{64}$/.test(token)) return reply(400,{ok:false,message:"This removal link is invalid."});
    }
    const secret = adminKey(); const url = Deno.env.get("SUPABASE_URL");
    if(!secret || !url) return reply(503,{ok:false,message:"The waitlist is temporarily unavailable. Please try again later."});
    // Best-effort network limiting is backed by an independent global database cap.
    const network = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
    const [tokenHash, networkHash] = await Promise.all([sha256(token), fingerprint("aeronic:" + network, secret)]);
    const headers: Record<string,string> = {"Content-Type":"application/json",apikey:secret};
    if(!secret.startsWith("sb_secret_")) headers.Authorization = "Bearer " + secret;
    const db = await fetch(url + "/rest/v1/rpc/aeronic_waitlist_action", {
      method:"POST", headers, signal: AbortSignal.timeout(10000),
      body:JSON.stringify({p_action:action,p_email:email,p_token_hash:tokenHash,p_fingerprint:networkHash,p_consent:data.consent === true})
    });
    if(!db.ok) { console.error("Aeronic database request failed", db.status); return reply(503,{ok:false,message:"We couldn’t save that just now. Please try again shortly."}); }
    const result = await db.json();
    if(result.status === "rate_limited") return reply(429,{ok:false,message:"There have been a few too many requests. Please try again later."},{"Retry-After":"900"});
    if(result.status !== "ok") return reply(400,{ok:false,message:"Please check your details and try again."});
    if(action === "remove") return reply(200,{ok:true});
    // Duplicate signups preserve the original private removal token.
    return reply(200,{ok:true,...(result.created ? {removalToken:token} : {})});
  } catch {
    console.error("Aeronic waitlist request failed");
    return reply(503,{ok:false,message:"The waitlist is temporarily unavailable. Please try again shortly."});
  }
}
Deno.serve(handler);

