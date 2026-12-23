import { isIP } from "node:net";
import rateLimit, { ipKeyGenerator, MemoryStore } from "express-rate-limit";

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

// Everything on Render passes through Cloudflare, which always sets this header to the
// visitor's address. The number of proxies behind it is not documented, so counting
// X-Forwarded-For entries could put all visitors in one bucket.
const visitorIp = (req) => {
  const cloudflare = process.env.RENDER ? req.get("cf-connecting-ip") : undefined;
  return ipKeyGenerator(isIP(cloudflare ?? "") ? cloudflare : req.ip);
};
const ipAndEmail = (req) => `${visitorIp(req)}|${String(req.body?.email).toLowerCase()}`;
const userKey = (req) => req.user.id ?? req.user.role;

// Only wrong passwords count, so normal logins are never blocked.
export const loginLimit = limit({
  minutes: 15, max: 10, key: ipAndEmail, skipSuccessfulRequests: true,
  message: "Too many wrong passwords. Please try again in 15 minutes.",
});

// Without this, one person could make many accounts to get around the per-user limits.
export const registerLimit = limit({
  minutes: 60, max: 10, key: visitorIp, skipFailedRequests: true,
  message: "Too many new accounts from your network. Please try again in an hour.",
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
