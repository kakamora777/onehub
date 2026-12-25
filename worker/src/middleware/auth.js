const GOOGLE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const CLOCK_SKEW_SECONDS = 60;
const VALID_ROLES = new Set(["member", "provider", "professional", "admin"]);

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export async function getGoogleKeys(fetchImpl = fetch) {
  const hasCache = typeof caches !== "undefined" && caches?.default;
  if (hasCache) {
    const cached = await caches.default.match(GOOGLE_JWKS_URL);
    if (cached) return cached.json();
  }
  const response = await fetchImpl(GOOGLE_JWKS_URL, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error("Could not retrieve Firebase signing keys");
  const keys = await response.json();
  if (hasCache) {
    await caches.default.put(
      GOOGLE_JWKS_URL,
      new Response(JSON.stringify(keys), { headers: { "Cache-Control": "public, max-age=3600" } }),
    );
  }
  return keys;
}

export function extractRoleFromClaims(claims) {
  if (!claims || typeof claims !== "object") return "member";
  if (claims.admin === true || claims.role === "admin") return "admin";
  if (typeof claims.role === "string" && VALID_ROLES.has(claims.role)) return claims.role;
  return "member";
}

export async function verifyFirebaseToken(token, projectId, options = {}) {
  const getKeysFn = options.getKeysFn ?? getGoogleKeys;
  const nowSeconds = options.nowSeconds ?? Date.now() / 1000;
  const parts = String(token ?? "").split(".");
  if (parts.length !== 3) return null;

  let header;
  let claims;
  try {
    header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
  } catch {
    return null;
  }

  if (
    header.alg !== "RS256"
    || typeof header.kid !== "string"
    || claims.aud !== projectId
    || claims.iss !== `https://securetoken.google.com/${projectId}`
    || typeof claims.sub !== "string"
    || !claims.sub
    || typeof claims.exp !== "number"
    || claims.exp <= nowSeconds - CLOCK_SKEW_SECONDS
    || typeof claims.iat !== "number"
    || claims.iat > nowSeconds + CLOCK_SKEW_SECONDS
  ) {
    return null;
  }

  const keySet = await getKeysFn();
  const jwk = keySet?.keys?.find((key) => key.kid === header.kid && key.kty === "RSA");
  if (!jwk) return null;

  const publicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const verified = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    publicKey,
    decodeBase64Url(parts[2]),
    signedData,
  );
  return verified ? claims : null;
}

export function createAuthMiddleware(options = {}) {
  const verifyFn = options.verifyFn ?? verifyFirebaseToken;
  return async (c, next) => {
    const projectId = c.env?.FIREBASE_PROJECT_ID;
    if (!projectId) {
      return c.json({ error: "Firebase authentication is not configured on this Worker", code: "AUTH_NOT_CONFIGURED" }, 503);
    }

    const authorization = c.req.header("Authorization") ?? "";
    const token = authorization.match(/^Bearer (.+)$/i)?.[1]?.trim();
    if (!token) {
      return c.json({ error: "A Firebase sign-in is required", code: "AUTH_REQUIRED" }, 401);
    }

    let claims;
    try {
      claims = await verifyFn(token, projectId);
    } catch {
      return c.json({ error: "Firebase authentication could not be verified", code: "AUTH_VERIFICATION_ERROR" }, 503);
    }

    if (!claims) {
      return c.json({ error: "Firebase sign-in is invalid or expired", code: "AUTH_INVALID_TOKEN" }, 401);
    }

    const user = {
      uid: claims.sub,
      email: typeof claims.email === "string" ? claims.email : "",
      emailVerified: claims.email_verified === true,
      role: extractRoleFromClaims(claims),
      claims,
    };
    c.set("user", user);
    return next();
  };
}

/**
 * Backend-enforced RBAC guard. Never trusts frontend-supplied role headers or payload fields.
 */
export function requireRole(allowedRoles) {
  const roleSet = new Set(allowedRoles);
  return async (c, next) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Authentication required", code: "AUTH_REQUIRED" }, 401);
    }
    if (!roleSet.has(user.role)) {
      return c.json({
        error: "You do not have permission to access this endpoint.",
        code: "FORBIDDEN_ROLE",
      }, 403);
    }
    return next();
  };
}
