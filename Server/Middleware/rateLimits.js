import rateLimit, { MemoryStore } from "express-rate-limit";

const limit = ({ minutes, max, key, message, ...options }) => rateLimit({
  windowMs: minutes * 60 * 1000,
  limit: max,
  keyGenerator: key,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  store: new MemoryStore(),
  handler: (req, res) => res.status(429).json({ success: false, message }),
  ...options,
});

const ipAndEmail = (req) => `${req.ip}|${String(req.body?.email).toLowerCase()}`;
const userKey = (req) => req.user.id ?? req.user.role;

// Only wrong passwords count, so normal logins are never blocked.
export const loginLimit = limit({
  minutes: 15, max: 10, key: ipAndEmail, skipSuccessfulRequests: true,
  message: "Too many wrong passwords. Please try again in 15 minutes.",
});

// These two call Gemini, which costs money or quota.
export const aiWriteLimit = limit({
  minutes: 60, max: 20, key: userKey, message: "You have reached the AI writing limit. Please try again in an hour.",
});
export const commentLimit = limit({
  minutes: 10, max: 20, key: userKey, message: "You are commenting too fast. Please try again in a few minutes.",
});

// This one sends an email to whatever address was typed in.
export const newsletterLimit = limit({
  minutes: 60, max: 5, key: ipAndEmail, message: "Too many attempts. Please try again in an hour.",
});
