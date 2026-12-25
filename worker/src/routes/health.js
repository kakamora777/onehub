import { Hono } from "hono";

export function createHealthRoutes() {
  const router = new Hono();

  const handler = (c) => {
    const aiProvider = String(c.env?.AI_PROVIDER ?? "gemini").trim().toLowerCase() === "mock" ? "mock" : "gemini";
    return c.json({
      status: "ok",
      service: "onehub-worker",
      assistant: "AION",
      version: "2.0.0",
      authConfigured: Boolean(c.env?.FIREBASE_PROJECT_ID),
      aiProvider,
      aiConfigured: aiProvider === "mock" || Boolean(c.env?.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  };

  router.get("/health", handler);
  router.get("/api/v1/health", handler);

  return router;
}
