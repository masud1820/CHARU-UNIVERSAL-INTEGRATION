import crypto from "node:crypto";
import express from "express";
import { pathToFileURL } from "node:url";

const app = express();
const port = Number(process.env.PORT || 3000);
const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
const appSecret = process.env.META_APP_SECRET;

app.disable("x-powered-by");

// Serve the public privacy policy at /privacy-policy.
app.use(express.static("public", { index: "index.html", extensions: ["html"] }));

// Keep the raw body for Meta's X-Hub-Signature-256 verification.
app.use(express.json({
  limit: "1mb",
  verify(req, _res, buffer) {
    req.rawBody = Buffer.from(buffer);
  }
}));

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true, service: "charu-universal-integration" });
});

app.get("/webhooks/whatsapp", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && verifyToken && token === verifyToken && typeof challenge === "string") {
    return res.status(200).type("text/plain").send(challenge);
  }
  return res.sendStatus(403);
});

function validMetaSignature(req) {
  if (!appSecret || !req.rawBody) return false;
  const supplied = req.get("x-hub-signature-256") || "";
  if (!/^sha256=[a-f0-9]{64}$/i.test(supplied)) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(req.rawBody).digest("hex");
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post("/webhooks/whatsapp", (req, res) => {
  if (!validMetaSignature(req)) return res.sendStatus(401);

  // Acknowledge quickly; downstream processing should be queued and idempotent.
  const body = req.body;
  if (body?.object !== "whatsapp_business_account") {
    return res.status(400).json({ error: "Unsupported webhook object" });
  }

  // Intentionally do not log message bodies, phone numbers, or access tokens.
  const entryCount = Array.isArray(body.entry) ? body.entry.length : 0;
  console.info(JSON.stringify({
    event: "whatsapp_webhook_received",
    entryCount,
    receivedAt: new Date().toISOString()
  }));

  return res.sendStatus(200);
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(port, "0.0.0.0", () => {
    console.info(`CHARU Universal Integration listening on ${port}`);
  });
}

export { app, validMetaSignature };
