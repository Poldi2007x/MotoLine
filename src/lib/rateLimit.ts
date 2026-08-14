// Best-effort, in-memory rate limiting. A single Vercel serverless function
// instance can stay warm across several requests, so this does throttle a
// sustained flood hitting the same instance - but it is NOT a real distributed
// limiter (each instance has its own memory, and cold starts reset it). For
// the actual production defense, enable rate limiting in the Vercel Firewall
// (Project -> Firewall -> Rate Limiting) - that runs at the edge, in front of
// every instance, before this code even runs. Treat this as defense in depth,
// not the primary control.

interface Bucket {
  count: number;
  windowStart: number;
}

const buckets = new Map<string, Bucket>();

// Cheap ceiling so a flood of spoofed IPs can't grow this map without bound
// for the lifetime of a warm instance.
const MAX_TRACKED_KEYS = 5000;

export function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart > windowMs) {
    if (buckets.size > MAX_TRACKED_KEYS) buckets.clear();
    buckets.set(key, { count: 1, windowStart: now });
    return false;
  }

  bucket.count += 1;
  return bucket.count > maxRequests;
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
