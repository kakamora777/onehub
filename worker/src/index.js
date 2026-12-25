import { Hono } from "hono";
import { createCorsMiddleware } from "./middleware/cors.js";
import { createAiRoutes } from "./routes/ai.js";
import { createHealthRoutes } from "./routes/health.js";
import { createProfileRoutes } from "./routes/profile.js";

export function createApp(options = {}) {
  const app = new Hono();

  app.use("*", createCorsMiddleware());

  // Security headers on API responses.
  app.use("*", async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  });

  app.route("/", createHealthRoutes());
  app.route("/", createProfileRoutes(options));
  app.route("/", createAiRoutes(options));

  app.notFound((c) => c.json({ error: "Endpoint not found", code: "NOT_FOUND" }, 404));

  app.onError((err, c) => {
    console.error(JSON.stringify({ event: "worker_unhandled_error", message: err?.message ?? "unknown" }));
    return c.json({ error: "Internal server error", code: "INTERNAL_ERROR" }, 500);
  });

  return app;
}

const defaultApp = createApp();

export default {
  fetch(request, env, ctx) {
    return defaultApp.fetch(request, env, ctx);
  },
};
