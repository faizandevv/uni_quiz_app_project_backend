const { rateLimit } = require("express-rate-limit");

const createLimiter = ({ windowMs, max, message }) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message },
  });
};

// Strict limiter for login & signup to prevent brute-force attacks
const authLimiter = createLimiter({
  windowMs: 3 * 60 * 1000, // 4 minutes
  max: 10,
  message:
    "Too many authentication attempts from this IP. Please try again after 15 minutes.",
});

// General limiter across all API endpoints
const apiLimiter = createLimiter({
  windowMs: 4 * 60 * 1000, // 15 minutes
  max: 100,
  message: "Too many requests from this IP. Please try again later.",
});

module.exports = { authLimiter, apiLimiter };
