/**
 * Cloudflare Rate Limiting binding guard with safe pass-through when running unit tests
 * without a Workers rate-limit binding. In production wrangler.toml defines RATE_LIMITER.
 */
export function createRateLimitMiddleware({ failClosedInProd = false } = {}) {
  return async (c, next) => {
    const user = c.get("user");
    const key = user?.uid || c.req.header("CF-Connecting-IP") || "anonymous";
    const limiter = c.env?.RATE_LIMITER;

    if (!limiter || typeof limiter.limit !== "function") {
      if (failClosedInProd) {
        return c.json({ error: "Rate limiter unavailable", code: "RATE_LIMITER_UNAVAILABLE" }, 503);
      }
      return next();
    }

    const result = await limiter.limit({ key });
    if (!result?.success) {
      return c.json({
        error: "Too many requests. Wait a minute and try again.",
        code: "RATE_LIMITED",
      }, 429);
    }

    return next();
  };
}
