const c = require('crypto');
const hm = (s, m) => c.createHmac('sha256', s).update(m).digest('hex');
const eq = (a, b) => c.timingSafeEqual(c.createHash('sha256').update(String(a)).digest(), c.createHash('sha256').update(String(b)).digest());

module.exports = (req, res) => {
  const { ADMIN_USER: U, ADMIN_PASS: W, ADMIN_SECRET: S } = process.env;
  res.setHeader('Cache-Control', 'no-store');
  if (!U || !W || !S) return res.status(500).json({ e: 'Sunucu ayarı eksik.' });

  // Token doğrulama: /api/admin?v=<token>
  if (req.method === 'GET') {
    const [e, g] = String((req.query && req.query.v) || '').split('.');
    return res.status(200).json({ ok: !!g && Number(e) > Date.now() && eq(g, hm(S, 't' + e)) });
  }
  if (req.method !== 'POST') return res.status(405).end();

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  const ok = eq(String(b.u || '').trim().toLowerCase(), U.trim().toLowerCase()) & eq(String(b.p || ''), W);
  if (!ok) return setTimeout(() => res.status(401).json({ e: 'Kullanıcı adı veya şifre yanlış.' }), 800);

  const e = Date.now() + 12 * 3600 * 1000;
  res.status(200).json({ tok: e + '.' + hm(S, 't' + e), lock: 'bs-adm-' + hm(S, 'lock').slice(0, 24) });
};
