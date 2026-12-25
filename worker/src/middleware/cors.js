/**
 * Strict allowlisted CORS middleware for OneHub Worker.
 * Non-browser health checks (no Origin header) are allowed on /health and /api/v1/health only.
 */
export function parseAllowedOrigins(raw) {
  return String(raw ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

export function buildCorsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function isPublicHealthPath(pathname) {
  return pathname === "/health" || pathname === "/api/v1/health";
}

export function createCorsMiddleware() {
  return async (c, next) => {
    const origin = c.req.header("Origin") ?? "";
    const pathname = new URL(c.req.url).pathname;
    const allowedOrigins = parseAllowedOrigins(c.env?.ALLOWED_ORIGINS);

    if (!origin) {
      if (isPublicHealthPath(pathname) && (c.req.method === "GET" || c.req.method === "HEAD")) {
        return next();
      }
      return c.text("Origin not allowed", 403);
    }

    if (!allowedOrigins.includes(origin)) {
      return c.text("Origin not allowed", 403);
    }

    const headers = buildCorsHeaders(origin);
    for (const [key, value] of Object.entries(headers)) {
      c.header(key, value);
    }

    if (c.req.method === "OPTIONS") {
      return c.body(null, 204);
    }

    return next();
  };
}
