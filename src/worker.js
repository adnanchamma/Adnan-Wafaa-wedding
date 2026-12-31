// Last day to answer, e.g. "2027-05-01T23:59:59+02:00". null = no deadline.
const DEADLINE = null;

const SHEET_TAB = "Guests";
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{12,64}$/;
const MAX_MESSAGE = 500;

// two-letter country codes where your guests are, including yourself
const ALLOWED_COUNTRIES = ["LB", "FR"];
//const ALLOWED_COUNTRIES = ["LB", "FR", "CA", "AE", "DE"];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const country = request.cf?.country;
    if (country && !ALLOWED_COUNTRIES.includes(country)) {
      return new Response("Not available in your country", { status: 403 });
    }
    try {
      if (url.pathname === "/api/health" && request.method === "GET") {
        return json({ ok: true });
      }
      if (url.pathname === "/api/invite" && request.method === "GET") {
        return await getInvite(url, env);
      }
      if (url.pathname === "/api/rsvp" && request.method === "POST") {
        return await postRsvp(request, env, ctx);
      }
      if (url.pathname.startsWith("/api/"))
        return json({ error: "not_found" }, 404);
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error(err.message); // visible in the Worker logs only
      return json({ error: "server_error" }, 500);
    }
  },
};

// GET /api/invite?i=TOKEN
async function getInvite(url, env) {
  const guest = await findGuest(url.searchParams.get("i"), env);
  if (!guest) return json({ error: "invalid_link" }, 404);

  return json({
    name: guest.name,
    maxGuests: guest.maxGuests,
    response: guest.response,
    closed: isClosed(),
  });
}

// POST /api/rsvp  { token, attending, guests, message }
async function postRsvp(request, env, ctx) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ error: "bad_request" }, 415);
  }
  const raw = await request.text();
  if (raw.length > 5000) return json({ error: "too_large" }, 413);

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const { token, attending, guests, message = "" } = body ?? {};

  if (typeof attending !== "boolean" || typeof message !== "string") {
    return json({ error: "bad_request" }, 400);
  }
  const text = message.trim();
  if (text.length > MAX_MESSAGE)
    return json({ error: "message_too_long" }, 400);
  if (isClosed()) return json({ error: "closed" }, 403);

  const guest = await findGuest(token, env);
  if (!guest) return json({ error: "invalid_link" }, 404);

  const count = attending ? guests : 0;
  if (
    attending &&
    (!Number.isInteger(count) || count < 1 || count > guest.maxGuests)
  ) {
    return json({ error: "invalid_guest_count" }, 400);
  }

  // RAW: a message starting with "=" stays plain text, never a formula.
  const range = `${SHEET_TAB}!D${guest.row}:G${guest.row}`;
  await sheets(env, `${range}?valueInputOption=RAW`, {
    method: "PUT",
    body: JSON.stringify({
      values: [[attending, count, text, new Date().toISOString()]],
    }),
  });

  // sent in the background: an email failure never blocks the reply
  ctx.waitUntil(
    notify(env, { name: guest.name, attending, guests: count, message: text }),
  );

  return json({ ok: true });
}

// Calls the Apps Script web app that emails the couple.
async function notify(env, reply) {
  if (!env.NOTIFY_URL) return;
  try {
    const res = await fetch(env.NOTIFY_URL, {
      method: "POST",
      body: JSON.stringify({ secret: env.NOTIFY_SECRET, ...reply }),
    });
    const result = await res.text();
    if (result !== "ok") {
      console.error(`notify failed: ${res.status} ${result.slice(0, 200)}`);
    }
  } catch (err) {
    console.error("notify failed:", err.message);
  }
}

async function findGuest(token, env) {
  if (typeof token !== "string" || !TOKEN_FORMAT.test(token)) return null;

  const data = await sheets(
    env,
    `${SHEET_TAB}!A2:G?valueRenderOption=UNFORMATTED_VALUE`,
  );
  const rows = data.values ?? [];
  const index = rows.findIndex((r) => String(r[0] ?? "").trim() === token);
  if (index === -1) return null;

  const [, name, maxGuests, attending, guests, message, respondedAt] =
    rows[index];
  const answered = attending !== undefined && attending !== "";

  return {
    row: index + 2, // row 1 holds the headers
    name: String(name ?? ""),
    maxGuests: Number(maxGuests) || 1,
    response: answered
      ? {
          attending: String(attending).toUpperCase() === "TRUE",
          guests: Number(guests) || 0,
          message: String(message ?? ""),
          respondedAt: String(respondedAt ?? ""),
        }
      : null,
  };
}

async function sheets(env, path, init = {}) {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${env.SHEET_ID}/values/${path}`,
    {
      ...init,
      headers: {
        authorization: `Bearer ${await getAccessToken(env)}`,
        "content-type": "application/json",
      },
    },
  );
  if (!res.ok) throw new Error(`Sheets ${res.status}: ${await res.text()}`);
  return res.json();
}

// Service account login: sign a JWT, exchange it for a 1-hour access token.
let cached = { token: null, expires: 0 };

async function getAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && now < cached.expires - 60) return cached.token;

  const encode = (obj) =>
    base64url(new TextEncoder().encode(JSON.stringify(obj)));
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;

  const pem = env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n")
    .replace(/-----[A-Z ]+-----/g, "")
    .replace(/[\s"]/g, "");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64url(new Uint8Array(signature))}`,
    }),
  });
  if (!res.ok)
    throw new Error(`Google auth ${res.status}: ${await res.text()}`);

  const data = await res.json();
  cached = { token: data.access_token, expires: now + data.expires_in };
  return cached.token;
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function isClosed() {
  return DEADLINE !== null && Date.now() > Date.parse(DEADLINE);
}

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}
