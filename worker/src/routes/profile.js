import { Hono } from "hono";
import { createAuthMiddleware, requireRole } from "../middleware/auth.js";

export function createProfileRoutes(options = {}) {
  const router = new Hono();
  const authMiddleware = createAuthMiddleware(options);

  router.get("/api/me", authMiddleware, (c) => {
    const user = c.get("user");
    return c.json({
      uid: user.uid,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
    });
  });

  router.get("/api/admin/overview", authMiddleware, requireRole(["admin"]), (c) => {
    return c.json({
      status: "ok",
      scope: "admin",
      message: "Backend-verified administrator access granted.",
    });
  });

  router.get("/api/provider/overview", authMiddleware, requireRole(["provider", "admin"]), (c) => {
    return c.json({
      status: "ok",
      scope: "provider",
      message: "Backend-verified provider access granted.",
    });
  });

  return router;
}
