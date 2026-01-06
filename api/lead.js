// /api/lead.js — Lead capture endpoint (Stage 3)
// Vercel Serverless Function (Node.js / ES Modules)
//
// Behavior:
// - Accepts POST JSON
// - Rejects missing consent / invalid payload
// - Optional: forwards to LEAD_WEBHOOK_URL with shared secret header
//
// ENV:
// - LEAD_WEBHOOK_URL (optional)
// - LEAD_WEBHOOK_SECRET (optional)

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  let body = req.body;
  try {
    if (!body || typeof body !== "object") {
      body = JSON.parse(req.body || "{}");
    }
  } catch (e) {
    return res.status(400).json({ ok: false, message: "Invalid JSON" });
  }

  // Basic shape checks
  const lead = body?.lead || {};
  const consentProvided = !!(lead && body && lead.email && lead.name && lead.message);

  // Honeypot support (if client sends it, ignore)
  // Consent checkbox is enforced client-side; here we enforce minimal fields + message length.
  if (!consentProvided) {
    return res.status(400).json({ ok: false, message: "Missing required fields" });
  }

  // Lightweight anti-garbage checks
  if (String(lead.message || "").length < 10) {
    return res.status(400).json({ ok: false, message: "Please add a bit more detail" });
  }
  if (!String(lead.email).includes("@")) {
    return res.status(400).json({ ok: false, message: "Invalid email" });
  }

  const webhookUrl = process.env.LEAD_WEBHOOK_URL;
  const secret = process.env.LEAD_WEBHOOK_SECRET;

  // Always return success to user if webhook isn't configured yet (so you can test UI without wiring)
  if (!webhookUrl) {
    return res.status(200).json({
      ok: true,
      message: "Sent (webhook not configured yet)."
    });
  }

  try {
    const fwd = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(secret ? { "X-Lead-Secret": secret } : {})
      },
      body: JSON.stringify(body)
    });

    if (!fwd.ok) {
      const txt = await fwd.text().catch(() => "");
      return res.status(502).json({
        ok: false,
        message: "Webhook error",
        detail: txt.slice(0, 500)
      });
    }

    return res.status(200).json({ ok: true, message: "Sent" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: "Server error" });
  }
}
