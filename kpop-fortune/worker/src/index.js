/**
 * K-STAR 사주 — Cloudflare Worker API (Phase 6)
 *
 * 엔드포인트
 *   POST /admin/login          {pin}                  → {token, exp}        (ADMIN_PIN_HASH, 5회 잠금, 2시간 토큰)
 *   PUT  /admin/overrides      (Bearer) overrides JSON → {ok}               (KV: overrides)
 *   GET  /config                                      → {overrides, config} (KV 공개값)
 *   POST /score                {groupId, score, date} → {ok}                (일일 집계, KV 쓰기 절약)
 *   GET  /ranking?date=YYYY-MM-DD                     → [{groupId, avg, count}]
 *   POST /redeem               {code}                 → {token, plan, exp}  (서포터 코드 → HMAC 서명 토큰)
 *   GET  /premium/report       (Bearer)                → {report}            (토큰 확인 후 고가치 콘텐츠)
 *   POST /license/bind         {key, deviceId}         → {ok, bound}        (KV: lic:<sha256(key)> = deviceId — 키 1개 = 기기 1대)
 *   GET  /license/check?key=…                          → {ok, bound, deviceId} (바인딩 상태 확인)
 *   POST /webhook/payment      (X-Signature)           → {ok}                (결제 알림 검증 → 코드 발급)
 *
 * 비밀값은 모두 환경변수(secret)로만 받습니다. 소스에는 어떤 키도 넣지 않습니다.
 *   ADMIN_PIN_HASH          PIN의 SHA-256 hex (64자)
 *   AUTH_SECRET             관리자 토큰 HMAC 키
 *   TOKEN_SECRET            권한 토큰 HMAC 키
 *   PAYMENT_WEBHOOK_SECRET  결제 웹훅 서명 키
 *   KV                      바인딩 (wrangler.toml)
 *
 * 보안 메모: 이 저장소는 공개이므로 Worker 소스도 공개됩니다. 토큰 게이팅은 'API 접근 통제'이지
 * 문장 자체의 비밀 유지가 아닙니다. 유료 문장은 KV(비공개)에 두고 /premium/report 로만 내려보내세요.
 */

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };
const TOKEN_TTL = 2 * 3600;            // 관리자 토큰 2시간
const PREMIUM_TTL = 30 * 86400;        // 권한 토큰 30일
const LOGIN_MAX = 5;
const LOGIN_LOCK = 15 * 60;            // 15분 잠금

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();
    const cors = corsHeaders(request, env);

    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    try {
      if (path === '/admin/login' && method === 'POST') return await adminLogin(request, env, cors);
      if (path === '/admin/overrides' && method === 'PUT') return await putOverrides(request, env, cors);
      if (path === '/config' && method === 'GET') return await getConfig(request, env, cors);
      if (path === '/score' && method === 'POST') return await postScore(request, env, ctx, cors);
      if (path === '/ranking' && method === 'GET') return await getRanking(request, env, cors);
      if (path === '/redeem' && method === 'POST') return await redeem(request, env, cors);
      if (path === '/license/bind' && method === 'POST') return await bindLicense(request, env, cors);
      if (path === '/license/check' && method === 'GET') return await checkLicense(request, env, cors);
      if (path === '/premium/report' && method === 'GET') return await premiumReport(request, env, cors);
      if (path === '/webhook/payment' && method === 'POST') return await paymentWebhook(request, env, cors);
      if (path === '/health') return json({ ok: true, ts: Date.now() }, 200, cors);
      return json({ ok: false, error: 'not_found' }, 404, cors);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message ? e.message : e) }, 500, cors);
    }
  }
};

/* ---------------- 공통 ---------------- */
function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || 'https://tehygh-hue.github.io,http://127.0.0.1:8811,http://localhost:8811')
    .split(',').map(s => s.trim()).filter(Boolean);
  const ok = allowed.indexOf(origin) >= 0 || allowed.indexOf('*') >= 0;
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0],
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Signature',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status, cors) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({}, JSON_HEADERS, cors) });
}

async function readJson(request) {
  try { return await request.json(); } catch (e) { return null; }
}

function b64url(bytes) {
  let s = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s + '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function te() { return new TextEncoder(); }

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', te().encode(String(str)));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', te().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, te().encode(data));
  return b64url(sig);
}
function safeEqual(a, b) {
  const x = String(a || ''), y = String(b || '');
  if (x.length !== y.length) return false;
  let out = 0;
  for (let i = 0; i < x.length; i++) out |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return out === 0;
}

/* 서명 토큰: base64url(payload).hmac */
async function signToken(secret, payload) {
  const body = b64url(te().encode(JSON.stringify(payload)));
  const sig = await hmac(secret, body);
  return body + '.' + sig;
}
async function verifyToken(secret, token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const sig = await hmac(secret, parts[0]);
  if (!safeEqual(sig, parts[1])) return null;
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0]))); } catch (e) { return null; }
  if (!payload || (payload.exp && payload.exp < Math.floor(Date.now() / 1000))) return null;
  return payload;
}
function bearer(request) {
  const h = request.headers.get('Authorization') || '';
  return h.indexOf('Bearer ') === 0 ? h.slice(7).trim() : '';
}

/* ---------------- 관리자 ---------------- */
async function adminLogin(request, env, cors) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const lockKey = 'login:lock:' + ip;
  const failKey = 'login:fail:' + ip;
  const lock = await env.KV.get(lockKey);
  if (lock) return json({ ok: false, error: 'locked', retryAfter: 900 }, 429, cors);

  const body = await readJson(request);
  const pin = body && body.pin;
  if (!pin) return json({ ok: false, error: 'pin_required' }, 400, cors);
  if (!env.ADMIN_PIN_HASH) return json({ ok: false, error: 'not_configured' }, 503, cors);

  const hash = await sha256Hex(pin);
  if (!safeEqual(hash, String(env.ADMIN_PIN_HASH).toLowerCase())) {
    const fails = Number((await env.KV.get(failKey)) || 0) + 1;
    if (fails >= LOGIN_MAX) {
      await env.KV.put(lockKey, '1', { expirationTtl: LOGIN_LOCK });
      await env.KV.delete(failKey);
      return json({ ok: false, error: 'locked', retryAfter: LOGIN_LOCK }, 429, cors);
    }
    await env.KV.put(failKey, String(fails), { expirationTtl: LOGIN_LOCK });
    return json({ ok: false, error: 'mismatch', attemptsLeft: LOGIN_MAX - fails }, 401, cors);
  }
  await env.KV.delete(failKey);
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL;
  const token = await signToken(env.AUTH_SECRET || 'dev-auth-secret', { role: 'admin', exp });
  return json({ ok: true, token, exp, ttl: TOKEN_TTL }, 200, cors);
}

async function requireAdmin(request, env) {
  return verifyToken(env.AUTH_SECRET || 'dev-auth-secret', bearer(request));
}

async function putOverrides(request, env, cors) {
  const admin = await requireAdmin(request, env);
  if (!admin) return json({ ok: false, error: 'unauthorized' }, 401, cors);
  const body = await readJson(request);
  if (!body || typeof body !== 'object') return json({ ok: false, error: 'invalid_body' }, 400, cors);
  const payload = Object.assign({}, body, { updated: new Date().toISOString().slice(0, 10) });
  await env.KV.put('overrides', JSON.stringify(payload));
  return json({ ok: true, updated: payload.updated }, 200, cors);
}

async function getConfig(request, env, cors) {
  const raw = await env.KV.get('overrides');
  let overrides = null;
  try { overrides = raw ? JSON.parse(raw) : null; } catch (e) { overrides = null; }
  const cfgRaw = await env.KV.get('config');
  let config = null;
  try { config = cfgRaw ? JSON.parse(cfgRaw) : null; } catch (e) { }
  return json({ ok: true, overrides, config, updated: overrides ? overrides.updated : null }, 200, cors);
}

/* ---------------- 점수 · 랭킹 ----------------
 * KV 쓰기 1,000회/일 제한을 고려해 메모리에 모았다가 30초마다 한 번씩 읽고-더하고-씁니다.
 * (같은 isolate 안의 요청은 즉시 합산, isolate가 바뀌면 다음 flush에서 다시 읽습니다.)
 */
const SCORE_BUFFER = new Map();  /* key: date|groupId → {sum, count} */
let flushTimer = null;

function scheduleFlush(env, ctx) {
  if (flushTimer) return;
  flushTimer = setTimeout(() => { flushTimer = null; flushScores(env); }, 30000);
  if (ctx && ctx.waitUntil) ctx.waitUntil(Promise.resolve());
}

async function flushScores(env) {
  const entries = [...SCORE_BUFFER.entries()];
  SCORE_BUFFER.clear();
  for (const [key, delta] of entries) {
    const kvKey = 'score:' + key;
    let cur = { sum: 0, count: 0 };
    try { cur = JSON.parse((await env.KV.get(kvKey)) || '{"sum":0,"count":0}'); } catch (e) { }
    cur.sum += delta.sum;
    cur.count += delta.count;
    await env.KV.put(kvKey, JSON.stringify(cur), { expirationTtl: 40 * 86400 });
  }
}

async function postScore(request, env, ctx, cors) {
  const body = await readJson(request);
  const groupId = String((body && body.groupId) || '').slice(0, 40).replace(/[^a-zA-Z0-9_-]/g, '');
  const score = Number(body && body.score);
  const date = String((body && body.date) || new Date().toISOString().slice(0, 10)).slice(0, 10);
  if (!groupId || !isFinite(score) || score < 0 || score > 100) return json({ ok: false, error: 'invalid' }, 400, cors);
  const key = date + '|' + groupId;
  const cur = SCORE_BUFFER.get(key) || { sum: 0, count: 0 };
  cur.sum += score; cur.count += 1;
  SCORE_BUFFER.set(key, cur);
  scheduleFlush(env, ctx);
  return json({ ok: true, buffered: true, count: cur.count }, 202, cors);
}

async function getRanking(request, env, cors) {
  const url = new URL(request.url);
  const date = (url.searchParams.get('date') || new Date().toISOString().slice(0, 10)).slice(0, 10);
  /* 방금 들어온 점수도 바로 조회되도록 버퍼를 먼저 반영합니다. */
  if (SCORE_BUFFER.size) { try { await flushScores(env); } catch (e) { } }
  const list = await env.KV.list({ prefix: 'score:' + date + '|', limit: 1000 });
  const out = [];
  for (const k of list.keys) {
    const v = await env.KV.get(k.name);
    if (!v) continue;
    try {
      const agg = JSON.parse(v);
      const groupId = k.name.split('|')[1];
      out.push({ groupId, avg: agg.count ? Math.round(agg.sum / agg.count) : 0, count: agg.count });
    } catch (e) { }
  }
  out.sort((a, b) => b.avg - a.avg);
  return json({ ok: true, date, ranking: out }, 200, cors);
}

/* ---------------- 후원 코드 · 권한 토큰 ---------------- */
/* ---------------- 라이선스 기기 바인딩 ----------------
 * 검로드 키는 사람마다 다른 임의 문자열이지만, 한 키를 여러 기기에서 쓰는 것은 막아야 합니다.
 * KV 에 lic:<sha256(key)> = deviceId 를 저장해 한 키를 한 기기에만 묶습니다.
 * (KV 바인딩이 없으면 gumroad.js 가 검로드 uses 카운트 검사만으로 동작합니다.)
 */
async function bindLicense(request, env, cors) {
  const body = await readJson(request);
  const key = String((body && body.key) || '').trim().toUpperCase();
  const device = String((body && body.deviceId) || '').trim();
  if (key.length < 8 || device.length < 8) return json({ ok: false, error: 'bad_request' }, 400, cors);
  if (!env.KV) return json({ ok: false, error: 'no_kv' }, 503, cors);
  const kvKey = 'lic:' + await sha256Hex(key);
  const cur = await env.KV.get(kvKey);
  if (cur && cur !== device) return json({ ok: false, error: 'used' }, 409, cors);
  if (!cur) await env.KV.put(kvKey, device);
  return json({ ok: true, bound: true }, 200, cors);
}

async function checkLicense(request, env, cors) {
  const url = new URL(request.url);
  const key = String(url.searchParams.get('key') || '').trim().toUpperCase();
  if (key.length < 8) return json({ ok: false, error: 'bad_request' }, 400, cors);
  if (!env.KV) return json({ ok: false, error: 'no_kv' }, 503, cors);
  const device = await env.KV.get('lic:' + await sha256Hex(key));
  return json({ ok: true, bound: !!device, deviceId: device || null }, 200, cors);
}

async function redeem(request, env, cors) {
  const body = await readJson(request);
  const code = String((body && body.code) || '').trim().toUpperCase();
  if (!code) return json({ ok: false, error: 'code_required' }, 400, cors);
  const raw = await env.KV.get('code:' + code);
  if (!raw) return json({ ok: false, error: 'invalid_code' }, 404, cors);
  let rec = { plan: 'premium', uses: 1 };
  try { rec = Object.assign(rec, JSON.parse(raw)); } catch (e) { }
  if (rec.uses !== null && rec.uses !== undefined && rec.used >= rec.uses) {
    return json({ ok: false, error: 'code_used' }, 409, cors);
  }
  rec.used = (rec.used || 0) + 1;
  await env.KV.put('code:' + code, JSON.stringify(rec), { expirationTtl: rec.expiresIn || 365 * 86400 });
  const exp = Math.floor(Date.now() / 1000) + (rec.ttl || PREMIUM_TTL);
  const token = await signToken(env.TOKEN_SECRET || 'dev-token-secret', { plan: rec.plan || 'premium', exp, code });
  return json({ ok: true, token, plan: rec.plan || 'premium', exp }, 200, cors);
}

async function premiumReport(request, env, cors) {
  const payload = await verifyToken(env.TOKEN_SECRET || 'dev-token-secret', bearer(request));
  if (!payload) return json({ ok: false, error: 'unauthorized' }, 401, cors);
  const raw = await env.KV.get('premium:report:' + (payload.plan || 'premium'));
  if (!raw) return json({ ok: true, plan: payload.plan, report: null, note: 'KV에 premium:report:<plan> 문장을 넣으면 여기서 내려갑니다.' }, 200, cors);
  return json({ ok: true, plan: payload.plan, report: raw }, 200, cors);
}

/* ---------------- 결제 웹훅 ---------------- */
async function paymentWebhook(request, env, cors) {
  const raw = await request.text();
  const sig = request.headers.get('X-Signature') || '';
  const secret = env.PAYMENT_WEBHOOK_SECRET || '';
  if (!secret) return json({ ok: false, error: 'not_configured' }, 503, cors);
  const expected = await hmac(secret, raw);
  if (!safeEqual(expected, sig)) return json({ ok: false, error: 'bad_signature' }, 401, cors);

  let body = null;
  try { body = JSON.parse(raw); } catch (e) { return json({ ok: false, error: 'invalid_json' }, 400, cors); }

  const orderId = String(body.orderId || body.order_id || '').slice(0, 64);
  const code = String(body.code || ('KPF-' + Math.random().toString(36).slice(2, 8).toUpperCase())).toUpperCase();
  const plan = String(body.plan || 'premium').slice(0, 32);
  const amount = Number(body.amount || 0);
  if (!orderId) return json({ ok: false, error: 'order_required' }, 400, cors);

  const seen = await env.KV.get('order:' + orderId);
  if (seen) return json({ ok: true, idempotent: true, code: seen }, 200, cors); /* 같은 결제 알림 재전송 대비 */

  await env.KV.put('code:' + code, JSON.stringify({ plan, uses: 1, used: 0, orderId, amount, at: Date.now() }));
  await env.KV.put('order:' + orderId, code, { expirationTtl: 400 * 86400 });
  return json({ ok: true, code, plan }, 200, cors);
}
