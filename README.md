# CHARU Universal Integration

A modular integration gateway for CHARU services. The initial milestone provides a verified WhatsApp Cloud API webhook endpoint without modifying any other CHARU application.

## Runtime

- Node.js 20+
- Express
- Render Web Service

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `META_APP_SECRET` and a strong, private `WHATSAPP_VERIFY_TOKEN`.
4. Run `npm start`.

## Endpoints

- `GET /healthz` — health check.
- `GET /webhooks/whatsapp` — Meta webhook subscription verification.
- `POST /webhooks/whatsapp` — verifies `X-Hub-Signature-256` against the raw request body before acknowledging supported WhatsApp Business Account events.

## Meta configuration

Use the deployed HTTPS origin plus `/webhooks/whatsapp` as the Callback URL. Enter the exact same `WHATSAPP_VERIFY_TOKEN` value in Meta's Verify Token field. The Verify Token is not an access token.

Set secrets in Render's Environment page. Do not commit secrets or paste them into source control. Subscribe the WhatsApp Business Account webhook to the required message fields in Meta.

## Security and current scope

- Rejects webhook POST requests without a valid HMAC SHA-256 signature.
- Uses constant-time signature comparison.
- Does not log message bodies, phone numbers, or credentials.
- Request body is capped at 1 MB.
- This first milestone only verifies and acknowledges webhook delivery. Durable event queues, idempotent processing, tenant isolation, creator-controlled feature access, encrypted credential vault, audit trails, and additional platform adapters remain future milestones.
