/**
 * A small per-visitor limit (by IP), kept in the server's memory.
 *
 * Best effort: on a serverless host each running copy keeps its own count,
 * so a determined script spread over many copies gets further. It's here to
 * stop a loop in a console from flooding the board, not an attack.
 */
export function limiter(limit: number, windowMs: number) {
    const seen = new Map<string, number[]>();
    return (request: Request) => {
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
        const now = Date.now();
        if (seen.size > 10_000) seen.clear(); // never grow without bound
        const recent = (seen.get(ip) ?? []).filter((t) => now - t < windowMs);
        if (recent.length >= limit) return false;
        recent.push(now);
        seen.set(ip, recent);
        return true;
    };
}
