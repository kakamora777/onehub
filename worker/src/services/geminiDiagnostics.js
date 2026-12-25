const DEFAULT_API_VERSION = "v1beta";
const DEFAULT_MODEL = "gemini-2.5-flash";

/**
 * Strip accidental leading `models/` prefix and whitespace from configured model names.
 */
export function normalizeModelId(rawModel) {
  const trimmed = typeof rawModel === "string" ? rawModel.trim() : "";
  const candidate = trimmed || DEFAULT_MODEL;
  return candidate.replace(/^models\//i, "");
}

/**
 * Restrict API version to safe alphanumeric path segments.
 */
export function normalizeApiVersion(rawVersion) {
  const cleaned = typeof rawVersion === "string" ? rawVersion.trim() : "";
  if (/^v[0-9]+(alpha|beta)?$/i.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  return DEFAULT_API_VERSION;
}

/**
 * Redact potential API keys, bearer tokens, or query-string secrets from upstream text.
 */
export function sanitizeUpstreamText(input, secretValue = "") {
  let text = String(input ?? "").replace(/\s+/g, " ").trim();
  if (secretValue) {
    text = text.replaceAll(secretValue, "[REDACTED]");
  }
  text = text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[REDACTED]");
  return text.slice(0, 320);
}

/**
 * Parse a failed Gemini API response into safe, non-sensitive diagnostic fields.
 */
export async function parseGeminiError(response, { model, apiVersion, apiKey }) {
  const httpStatus = response.status;
  let upstreamStatus = "";
  let upstreamMessage = "";

  try {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const payload = await response.json();
      if (payload && typeof payload === "object" && payload.error && typeof payload.error === "object") {
        upstreamStatus = sanitizeUpstreamText(payload.error.status ?? "", apiKey);
        upstreamMessage = sanitizeUpstreamText(payload.error.message ?? "", apiKey);
      }
    } else {
      const rawText = await response.text();
      upstreamMessage = sanitizeUpstreamText(rawText, apiKey);
    }
  } catch {
    upstreamMessage = "Upstream error body could not be parsed.";
  }

  let code = "GEMINI_UPSTREAM_ERROR";
  let hint = "Check Cloudflare Worker logs and verify your Gemini API configuration.";

  if (httpStatus === 404) {
    code = "GEMINI_MODEL_NOT_FOUND";
    hint = `Model "${model}" returned HTTP 404 on ${apiVersion}. It may be deprecated, restricted for newer API keys, or mistyped. Run scripts/check-gemini-models.mjs --probe locally or query GET /api/ai/models as an admin to verify an eligible model.`;
  } else if (httpStatus === 401 || httpStatus === 403) {
    code = "GEMINI_AUTH_ERROR";
    hint = "Verify GEMINI_API_KEY in Cloudflare Secrets and confirm the Generative Language API is enabled and unrestricted for this project.";
  } else if (httpStatus === 429) {
    code = "GEMINI_RATE_LIMITED";
    hint = "The Gemini API quota or rate limit was reached. Wait briefly or review limits in Google AI Studio.";
  } else if (httpStatus >= 500) {
    code = "GEMINI_SERVICE_UNAVAILABLE";
    hint = "The upstream Gemini service is temporarily unavailable. Retry in a moment.";
  }

  return {
    error: `Gemini request failed (HTTP ${httpStatus})`,
    code,
    geminiStatus: httpStatus,
    upstreamStatus: upstreamStatus || undefined,
    upstreamMessage: upstreamMessage || undefined,
    model,
    apiVersion,
    hint,
  };
}
