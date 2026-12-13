// Shared helpers for the api/* handlers.
// Files starting with "_" are not exposed as routes by Vercel; server.js (Electron) requires the handlers directly.

const MIDAS_BASE = {
  gen:   'https://moa-engineers.midasit.com:443/gen',
  civil: 'https://moa-engineers.midasit.com:443/civil'
};

// The server forwards the user's MAPI-Key to baseUrl, so only MIDAS hosts are allowed
// (otherwise the public deployment would work as an open proxy / SSRF relay).
const ALLOWED_HOST = /(^|\.)midasit\.com$/i;

// Returns { base } or { error, code }.
function resolveBase(product, baseUrl) {
  const raw = String(baseUrl || '').trim().replace(/\/+$/, '') || MIDAS_BASE[product] || '';
  if (!raw) return { error: 'Missing product or baseUrl', code: 'missing' };
  let u;
  try { u = new URL(raw); } catch (_) { return { error: `Invalid Base URL: ${raw}`, code: 'baseurl' }; }
  if (u.protocol !== 'https:' || u.username || u.password || !ALLOWED_HOST.test(u.hostname)) {
    return { error: `Base URL not allowed: ${raw} (https://*.midasit.com only)`, code: 'baseurl' };
  }
  return { base: raw };
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// Calls {base}{path}. Returns the parsed JSON body.
// Non-JSON bodies (e.g. a 502 HTML page) throw with the HTTP status instead of a JSON parse error.
// A non-2xx JSON body without an `error` field gets one, so callers can keep checking `res?.error`.
async function midasFetch(base, key, method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'MAPI-Key': key, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; }
  catch (_) { throw new Error(`${method} ${path}: HTTP ${res.status} (non-JSON response)`); }
  if (!res.ok && data && typeof data === 'object' && !data.error) {
    data.error = { message: `HTTP ${res.status}` };
  }
  return data;
}

module.exports = { MIDAS_BASE, resolveBase, setCors, midasFetch };
