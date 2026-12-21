// Vercel serverless function: /api/admin-login
const crypto = require("node:crypto");

function safeEqual(a, b) {
  const left = Buffer.from(String(a), "utf8");
  const right = Buffer.from(String(b), "utf8");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;

  if (!expectedUser || !expectedPass) {
    return res.status(500).json({ ok: false, error: "Admin environment variables are not set" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const username = String(body?.username ?? "");
  const password = String(body?.password ?? "");

  if (safeEqual(username, expectedUser) && safeEqual(password, expectedPass)) {
    return res.status(200).json({ ok: true });
  }

  return res.status(401).json({ ok: false });
};
