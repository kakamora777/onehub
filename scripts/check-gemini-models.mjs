#!/usr/bin/env node
/**
 * Safe local diagnostic CLI for verifying Gemini API model availability.
 *
 * Usage (run in your own terminal — NEVER paste your API key in chat):
 *   GEMINI_API_KEY="your-key" node scripts/check-gemini-models.mjs
 *   GEMINI_API_KEY="your-key" GEMINI_MODEL="gemini-3.5-flash-lite" node scripts/check-gemini-models.mjs --probe
 *
 * Optional env vars:
 *   GEMINI_API_VERSION (default: "v1beta")
 *   GEMINI_MODEL       (default: "gemini-2.5-flash")
 */

const apiKey = process.env.GEMINI_API_KEY?.trim();
const apiVersion = (process.env.GEMINI_API_VERSION?.trim() || "v1beta").replace(/[^a-z0-9]/gi, "");
const rawModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
const configuredModel = rawModel.replace(/^models\//i, "");
const shouldProbe = process.argv.includes("--probe");

if (!apiKey) {
  console.error("ERROR: GEMINI_API_KEY environment variable is not set.");
  console.error('Example: GEMINI_API_KEY="your-key" node scripts/check-gemini-models.mjs');
  process.exit(1);
}

function redact(text) {
  return String(text || "")
    .replaceAll(apiKey, "[REDACTED_API_KEY]")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_GOOGLE_KEY]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[REDACTED]")
    .slice(0, 400);
}

async function listModels() {
  const url = `https://generativelanguage.googleapis.com/${apiVersion}/models?pageSize=200`;
  const response = await fetch(url, {
    headers: { "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    let bodyText = "";
    try {
      const json = await response.json();
      bodyText = `${json?.error?.status || ""} ${json?.error?.message || ""}`.trim();
    } catch {
      bodyText = await response.text().catch(() => "");
    }
    console.error(`models.list failed (HTTP ${response.status}): ${redact(bodyText)}`);
    process.exit(2);
  }

  const data = await response.json();
  const models = Array.isArray(data?.models) ? data.models : [];
  const generative = models
    .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map((m) => ({
      name: m.name,
      id: String(m.name || "").replace(/^models\//, ""),
      displayName: m.displayName || "",
    }));

  console.log(`API version: ${apiVersion}`);
  console.log(`Configured GEMINI_MODEL: ${configuredModel}`);
  console.log(`Models advertising generateContent (${generative.length}):`);
  for (const model of generative) {
    const marker = model.id === configuredModel ? "  <-- CONFIGURED" : "";
    console.log(`  - ${model.id}${model.displayName ? ` (${model.displayName})` : ""}${marker}`);
  }

  const isListed = generative.some((m) => m.id === configuredModel);
  console.log(`\nConfigured model listed in models.list: ${isListed ? "YES" : "NO"}`);
  if (!isListed) {
    console.log("Hint: Update GEMINI_MODEL in Cloudflare Worker vars/wrangler.toml to one of the listed models above.");
  } else {
    console.log("Note: Legacy models (such as 2.5 Flash on new API keys) can appear in models.list yet still return HTTP 404 on generateContent. Run with --probe to test real generation.");
  }
}

async function probeModel() {
  const url = `https://generativelanguage.googleapis.com/${apiVersion}/models/${encodeURIComponent(configuredModel)}:generateContent`;
  console.log(`\nProbing generateContent on ${configuredModel} (${apiVersion})...`);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: "Reply with OK only." }] }],
      generationConfig: { maxOutputTokens: 16, temperature: 0 },
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    let detail = "";
    try {
      const json = await response.json();
      detail = `${json?.error?.status || ""} | ${json?.error?.message || ""}`.trim();
    } catch {
      detail = await response.text().catch(() => "");
    }
    console.error(`Probe FAILED (HTTP ${response.status}): ${redact(detail)}`);
    process.exit(3);
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "(empty)";
  console.log(`Probe SUCCEEDED (HTTP ${response.status}). Model reply: ${redact(reply)}`);
}

await listModels();
if (shouldProbe) {
  await probeModel();
}
