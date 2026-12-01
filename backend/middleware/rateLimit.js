// Minimal in-memory rate limiter (per IP). Enough to stop a public link being
// hammered; swap for a shared store if you run more than one server instance.
const rateLimit = ({ windowMs = 60_000, max = 30 } = {}) => {
    const hits = new Map();

    // drop old entries so the map cannot grow forever
    setInterval(() => {
        const now = Date.now();
        for (const [key, rec] of hits) if (rec.reset < now) hits.delete(key);
    }, windowMs).unref();

    return (req, res, next) => {
        const key = req.ip || req.headers["x-forwarded-for"] || "unknown";
        const now = Date.now();
        const rec = hits.get(key);

        if (!rec || rec.reset < now) {
            hits.set(key, { count: 1, reset: now + windowMs });
            return next();
        }
        if (rec.count >= max) {
            res.set("Retry-After", String(Math.ceil((rec.reset - now) / 1000)));
            return res.status(429).json({ success: false, message: "Too many requests. Please try again shortly." });
        }
        rec.count += 1;
        next();
    };
};

export default rateLimit;
