export interface RateLimitPolicy {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  public check(key: string, policy: RateLimitPolicy, nowMs = Date.now()): RateLimitResult {
    const windowStart = nowMs - policy.windowMs;
    const prev = this.buckets.get(key) ?? [];
    const active = prev.filter((ts) => ts > windowStart);

    if (active.length >= policy.maxRequests) {
      const oldest = active[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + policy.windowMs - nowMs) / 1000));
      this.buckets.set(key, active);
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    active.push(nowMs);
    this.buckets.set(key, active);
    return {
      allowed: true,
      remaining: Math.max(0, policy.maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }
}

export const AUTH_RATE_LIMIT: RateLimitPolicy = {
  windowMs: 60_000,
  maxRequests: 20,
};
