// Vercel serverless function: receives a survey response and forwards it to your Google Sheet.
// Set the SHEET_WEBHOOK_URL environment variable in Vercel to your Apps Script web app URL.

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  const url = (process.env.SHEET_WEBHOOK_URL || "").trim();
  if (!url) {
    console.error("SUBMIT FAIL: SHEET_WEBHOOK_URL is not set in Vercel");
    return res.status(500).json({ ok: false, reason: "env-missing" });
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)) {
    console.error("SUBMIT FAIL: SHEET_WEBHOOK_URL does not look like an Apps Script /exec URL:", url.slice(0, 60) + "...");
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false }); }
  }

  // Honeypot: bots fill hidden fields, humans don't.
  if (body.website) return res.status(200).json({ ok: true });

  const answers = body.answers;
  if (!answers || typeof answers !== "object") return res.status(400).json({ ok: false });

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

    if (data && data.ok) {
      console.log("SUBMIT OK");
      return res.status(200).json({ ok: true });
    }

    // Explain what went wrong in the Vercel log.
    let why = "unknown";
    if (data && data.error) why = "Apps Script error: " + data.error;
    else if (/accounts\.google\.com|ServiceLogin|sign in/i.test(text)) why = "Google asked for sign-in: set 'Who has access' to 'Anyone' and deploy a new version";
    else if (/doPost/i.test(text)) why = "Script has no doPost: the code wasn't saved before deploying, or this URL is an old deployment";
    else if (r.status === 404) why = "URL not found: re-copy the /exec URL from Deploy > Manage deployments";
    console.error(`SUBMIT FAIL: HTTP ${r.status} | ${why} | response starts: ${text.slice(0, 200).replace(/\s+/g, " ")}`);
    return res.status(502).json({ ok: false, reason: why });
  } catch (e) {
    console.error("SUBMIT FAIL: could not reach Apps Script:", String(e));
    return res.status(502).json({ ok: false, reason: "fetch-failed" });
  }
};
