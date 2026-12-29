// Masuk dengan Google (OpenID Connect). Server meminta ID token bertanda tangan Google lalu memeriksanya
// sendiri, jadi tidak butuh client secret dan tidak memuat skrip Google di halaman.
import { createHash, createPublicKey, verify } from 'node:crypto';

const CERTS = 'https://www.googleapis.com/oauth2/v3/certs', AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const load = async () => { const r = await fetch(CERTS, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('kunci Google ' + r.status); return (await r.json()).keys; };
const part = s => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

export function google({ id = '', email = '', certs = load, url = AUTH, now = Date.now } = {}) {
  id = id.trim(); email = email.trim().toLowerCase();
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id) || !/^[^\s@]+@[^\s@]+$/.test(email)) return null;
  let keys = [], at = 0;
  async function pub(kid) {
    const age = now() - at; // Google mengganti kuncinya berkala.
    if (age > 6 * 36e5 || (!keys.some(k => k.kid === kid) && age > 60000)) { keys = await certs(); at = now(); }
    return keys.find(k => k.kid === kid && k.kty === 'RSA');
  }
  return {
    link: (back, state, nonce) => `${url}?${new URLSearchParams({ client_id: id, redirect_uri: back, response_type: 'id_token', response_mode: 'form_post', scope: 'openid email profile', prompt: 'select_account', state, nonce })}`,
    // Mengembalikan siapa yang masuk, atau null kalau buktinya tidak sah.
    async check(token, nonce) {
      const p = String(token || '').split('.'); if (p.length !== 3 || token.length > 8000) return null;
      let h, c; try { h = part(p[0]); c = part(p[1]); } catch { return null; }
      if (h?.alg !== 'RS256' || typeof h.kid !== 'string' || !c) return null;
      const k = await pub(h.kid); if (!k || !verify('RSA-SHA256', Buffer.from(p[0] + '.' + p[1]), createPublicKey({ key: k, format: 'jwk' }), Buffer.from(p[2], 'base64url'))) return null;
      if (!['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) || c.aud !== id || c.nonce !== nonce || !(c.exp * 1000 > now() - 60000) || typeof c.sub !== 'string' || !c.sub) return null;
      // Google cuma menjamin kepemilikan alamat Gmail dan Workspace (yang punya hd).
      const mail = String(c.email || '').toLowerCase();
      const owner = c.email_verified === true && mail === email && (mail.endsWith('@gmail.com') || !!c.hd);
      return { owner, uid: owner ? '' : createHash('sha256').update('rk.' + c.sub).digest('base64url').slice(0, 16), email: mail.slice(0, 120), name: String(c.name || '').slice(0, 40) };
    },
  };
}
