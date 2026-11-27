// Vercel serverless function: receives a survey response and forwards it to your Google Sheet.
// Set the SHEET_WEBHOOK_URL environment variable in Vercel to your Apps Script web app URL.

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  const url = process.env.SHEET_WEBHOOK_URL;
  if (!url) return res.status(500).json({ ok: false, error: "SHEET_WEBHOOK_URL is not set" });

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false }); }
  }

  // Honeypot: bots fill hidden fields, humans don't.
  if (body.website) return res.status(200).json({ ok: true });

  const answers = body.answers;
  if (!answers || typeof answers !== "object") return res.status(400).json({ ok: false });

  // Keep only expected-looking keys and cap lengths.
  const clean = {};
  for (const [k, v] of Object.entries(answers).slice(0, 100)) {
    if (/^q\d{2}_[a-z0-9_]{1,40}$/.test(k)) clean[k] = String(v ?? "").slice(0, 1000);
  }

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ answers: clean }),
      redirect: "follow"
    });
    const text = await r.text();
    let data = null;
    try { data = JSON.parse(text); } catch {}
    if (!r.ok || !data || !data.ok) return res.status(502).json({ ok: false });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ ok: false });
  }
};
