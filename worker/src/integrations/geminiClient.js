import { normalizeApiVersion, normalizeModelId } from "../services/geminiDiagnostics.js";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com";
const DEFAULT_TIMEOUT_MS = 20_000;

export function getGeminiConfig(env) {
  return {
    apiKey: env?.GEMINI_API_KEY ?? "",
    model: normalizeModelId(env?.GEMINI_MODEL),
    apiVersion: normalizeApiVersion(env?.GEMINI_API_VERSION),
  };
}

/**
 * Call Gemini generateContent endpoint with server-side API key and bounded timeout.
 */
export async function generateGeminiContent({ apiKey, model, apiVersion, body, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const url = `${GEMINI_BASE_URL}/${apiVersion}/models/${encodeURIComponent(model)}:generateContent`;
  return fetchImpl(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
}

/**
 * Query models available to the configured Gemini API project.
 */
export async function listGeminiModels({ apiKey, apiVersion, fetchImpl = fetch, timeoutMs = 12_000 }) {
  const url = `${GEMINI_BASE_URL}/${apiVersion}/models?pageSize=200`;
  return fetchImpl(url, {
    method: "GET",
    headers: { "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(timeoutMs),
  });
}
