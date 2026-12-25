import { Hono } from "hono";
import { getGeminiConfig } from "../integrations/geminiClient.js";
import { createAuthMiddleware, requireRole } from "../middleware/auth.js";
import { createRateLimitMiddleware } from "../middleware/rateLimit.js";
import { handleAiChat, handleListModels } from "../services/aiService.js";
import { aiChatRequestSchema, MAX_BODY_BYTES } from "../validators/aiSchemas.js";

async function readLimitedJson(request) {
  const contentLength = Number(request.headers.get("Content-Length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return { error: "Request is too large", code: "PAYLOAD_TOO_LARGE", status: 413 };
  }
  if (!request.body) {
    return { error: "Request must contain valid JSON", code: "INVALID_JSON", status: 400 };
  }
  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      return { error: "Request is too large", code: "PAYLOAD_TOO_LARGE", status: 413 };
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { data: JSON.parse(new TextDecoder().decode(combined)) };
  } catch {
    return { error: "Request must contain valid JSON", code: "INVALID_JSON", status: 400 };
  }
}

export function createAiRoutes(options = {}) {
  const router = new Hono();
  const authMiddleware = createAuthMiddleware(options);
  const rateLimitMiddleware = createRateLimitMiddleware(options.rateLimit);
  const fetchImpl = options.fetchImpl ?? fetch;

  const chatHandler = async (c) => {
    const parsedBody = await readLimitedJson(c.req.raw);
    if (parsedBody.error) {
      return c.json({ error: parsedBody.error, code: parsedBody.code }, parsedBody.status);
    }

    const validation = aiChatRequestSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0]?.message ?? "Provide a valid question and supported domain.";
      return c.json({ error: firstIssue, code: "VALIDATION_ERROR" }, 400);
    }

    const result = await handleAiChat({
      env: c.env,
      question: validation.data.question,
      domain: validation.data.domain,
      language: validation.data.language,
      fetchImpl,
    });
    return c.json(result.body, result.status);
  };

  // Backward-compatible legacy root endpoint + new versioned/structured endpoint.
  router.post("/", authMiddleware, rateLimitMiddleware, chatHandler);
  router.post("/api/ai/chat", authMiddleware, rateLimitMiddleware, chatHandler);

  // Authenticated status check (non-secret configuration metadata only).
  router.get("/api/ai/status", authMiddleware, (c) => {
    const config = getGeminiConfig(c.env);
    const user = c.get("user");
    const provider = String(c.env?.AI_PROVIDER ?? "gemini").trim().toLowerCase() === "mock" ? "mock" : "gemini";
    return c.json({
      assistant: "AION",
      provider,
      configured: provider === "mock" || Boolean(config.apiKey),
      model: provider === "mock" ? "mock-aion-dev" : config.model,
      apiVersion: provider === "mock" ? "local-mock" : config.apiVersion,
      authVerified: true,
      role: user.role,
    });
  });

  // Backend-enforced admin diagnostic endpoint to inspect available models for this project.
  router.get("/api/ai/models", authMiddleware, requireRole(["admin"]), rateLimitMiddleware, async (c) => {
    const result = await handleListModels({ env: c.env, fetchImpl });
    return c.json(result.body, result.status);
  });

  return router;
}
