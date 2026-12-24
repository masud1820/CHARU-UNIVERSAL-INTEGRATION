import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

process.env.META_APP_SECRET = "test-meta-app-secret";
process.env.WHATSAPP_VERIFY_TOKEN = "test-verify-token";

const { validMetaSignature } = await import("../src/server.js?test=webhook-signature");

function requestFor(body, signature) {
  const rawBody = Buffer.from(body);
  return {
    rawBody,
    get(name) {
      return name.toLowerCase() === "x-hub-signature-256" ? signature : undefined;
    }
  };
}

test("accepts a valid Meta HMAC SHA-256 signature", () => {
  const rawBody = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
  const digest = crypto.createHmac("sha256", process.env.META_APP_SECRET).update(rawBody).digest("hex");
  assert.equal(validMetaSignature(requestFor(rawBody, `sha256=${digest}`)), true);
});

test("rejects a signature for a different payload", () => {
  const rawBody = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
  const digest = crypto.createHmac("sha256", process.env.META_APP_SECRET).update("different payload").digest("hex");
  assert.equal(validMetaSignature(requestFor(rawBody, `sha256=${digest}`)), false);
});

test("rejects malformed or missing signatures", () => {
  const rawBody = "{}";
  assert.equal(validMetaSignature(requestFor(rawBody, "not-a-signature")), false);
  assert.equal(validMetaSignature(requestFor(rawBody, "")), false);
});

test("rejects requests without a captured raw body", () => {
  assert.equal(validMetaSignature({ get: () => "sha256=" + "a".repeat(64) }), false);
});
